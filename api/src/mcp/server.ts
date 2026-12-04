import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import {
  MAX_BATCH_SIZE,
  MIN_BATCH_SIZE,
  ReminderFrequencySchema,
  formatBytes,
  type Progress,
  type Settings,
  type Stats,
} from '@ps/shared';
import { z } from 'zod';

export type ApiCaller = (path: string, init?: { method?: string; body?: unknown }) => Promise<Response>;

class ToolError extends Error {}

async function call<T>(api: ApiCaller, path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await api(path, init);
  if (res.status === 204) return undefined as T;
  const payload = (await res.json().catch(() => ({}))) as { error?: { code?: string; message?: string } };
  if (!res.ok) {
    if (res.status === 404) throw new ToolError('Not found. get_progress lists the sources.');
    if (payload.error?.code === 'validation_error') throw new ToolError('Photo Swiper rejected those values as invalid.');
    throw new ToolError(payload.error?.message ?? `Request failed with status ${res.status}`);
  }
  return payload as T;
}

function ok(value: unknown): CallToolResult {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}

function fail(err: unknown): CallToolResult {
  const message = err instanceof ToolError ? err.message : 'Something went wrong talking to Photo Swiper.';
  if (!(err instanceof ToolError)) console.error('mcp tool error', err);
  return { isError: true, content: [{ type: 'text', text: message }] };
}

function run(fn: () => Promise<unknown>): Promise<CallToolResult> {
  return fn().then(ok, fail);
}

const describeProgress = (progress: Progress & { updatedAt: string | null }) => ({
  laps: progress.laps,
  nextBatchStartsAfter: progress.cursor === null ? 'the oldest item' : new Date(progress.cursor.time).toISOString(),
  updatedAt: progress.updatedAt,
});

export function createMcpServer(api: ApiCaller): McpServer {
  const server = new McpServer(
    { name: 'photo-swiper', version: '1.0.0' },
    {
      instructions:
        'Photo Swiper sorts a library in batches from oldest to newest: each item is swiped to keep or delete, and ' +
        'deletions are confirmed in the app at the end of a batch. These tools read progress and change settings; ' +
        'swiping and deleting only happen in the app.',
    },
  );

  server.registerTool(
    'get_progress',
    {
      title: 'Get progress',
      description: 'Shows where each source will start its next batch, how many times it has been gone through, and totals kept, deleted and space freed.',
      annotations: { readOnlyHint: true },
    },
    () =>
      run(async () => {
        const { sources, stats } = await call<{ sources: Record<string, Progress & { updatedAt: string | null }>; stats: Stats }>(api, '/progress');
        return {
          sources: Object.fromEntries(Object.entries(sources).map(([key, value]) => [key, describeProgress(value)])),
          totals: { ...stats, spaceFreed: formatBytes(stats.bytesFreed) },
        };
      }),
  );

  server.registerTool(
    'get_settings',
    {
      title: 'Get settings',
      description: 'Shows the batch size and how often the app reminds you to sort a batch.',
      annotations: { readOnlyHint: true },
    },
    () => run(async () => (await call<{ settings: Settings }>(api, '/settings')).settings),
  );

  server.registerTool(
    'update_settings',
    {
      title: 'Update settings',
      description: 'Changes the batch size or the reminder schedule. Leave out what should stay the same. Phones pick up a new reminder schedule the next time the app opens.',
      inputSchema: {
        batchSize: z.number().int().min(MIN_BATCH_SIZE).max(MAX_BATCH_SIZE).optional().describe('Items per batch, before a burst of similar shots is kept together.'),
        reminderFrequency: ReminderFrequencySchema.optional().describe('off, daily, weekly or monthly.'),
        reminderHour: z.number().int().min(0).max(23).optional().describe('Hour of day for the reminder, 0-23, in the phone\'s time zone.'),
      },
    },
    (changes) =>
      run(async () => {
        const { settings } = await call<{ settings: Settings }>(api, '/settings');
        const next = { ...settings, ...Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== undefined)) };
        return (await call<{ settings: Settings }>(api, '/settings', { method: 'PUT', body: next })).settings;
      }),
  );

  server.registerTool(
    'restart_from_oldest',
    {
      title: 'Restart a source from the oldest item',
      description: 'Makes the next batch of one source start again from its oldest item. The source key comes from get_progress.',
      inputSchema: { sourceKey: z.string().describe('Source key from get_progress.') },
    },
    ({ sourceKey }) =>
      run(async () => {
        const { progress } = await call<{ progress: Progress }>(api, `/progress/${encodeURIComponent(sourceKey)}`);
        return (await call<{ progress: Progress }>(api, `/progress/${encodeURIComponent(sourceKey)}`, {
          method: 'PUT',
          body: { cursor: null, laps: progress.laps },
        })).progress;
      }),
  );

  return server;
}
