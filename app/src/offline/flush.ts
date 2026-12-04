import { ApiError } from '../api/client.js';
import { postBatchResult, putProgress, putSettings } from '../api/queries.js';
import { finishBatch } from '../batch/finishBatch.js';
import { loadBatch } from '../batch/storage.js';
import { findSource } from '../sources/registry.js';
import { canUseNetwork } from './network.js';
import { dropEntry, readOutbox } from './outbox.js';
import type { OutboxEntry } from './OutboxEntry.js';

let running: Promise<void> | null = null;

const isRejected = (err: unknown) => err instanceof ApiError && err.status >= 400 && err.status < 500 && err.status !== 401;

async function send(entry: OutboxEntry, token: string | null): Promise<boolean> {
  if (entry.kind === 'removal') {
    const source = findSource(entry.sourceKey);
    if (source?.remove === undefined) return true;
    const result = await source.remove(entry.items);
    if (result.cancelled) return false;
    const batch = await loadBatch(entry.sourceKey);
    if (batch?.id === entry.batchId) await finishBatch(batch, result.removedIds);
    return true;
  }
  if (token === null) return false;
  if (entry.kind === 'settings') await putSettings(token, entry.settings);
  else if (entry.kind === 'progress') await putProgress(token, entry.sourceKey, entry.progress);
  else await postBatchResult(token, entry.sourceKey, entry.result);
  return true;
}

async function drain(token: string | null): Promise<void> {
  for (;;) {
    const [entry] = await readOutbox();
    if (entry === undefined || !canUseNetwork()) return;
    try {
      if (!(await send(entry, token))) return;
    } catch (err) {
      if (!isRejected(err)) return;
    }
    await dropEntry(entry.id);
  }
}

export function flushOutbox(token: string | null): Promise<void> {
  running ??= drain(token).finally(() => {
    running = null;
  });
  return running;
}
