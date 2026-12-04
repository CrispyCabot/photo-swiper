import type { MediaVariant } from '../sources/MediaVariant.js';
import type { SourceItem } from '../sources/SourceItem.js';
import type { SwipeSource } from '../sources/SwipeSource.js';
import type { DownloadProgress } from './DownloadProgress.js';
import {
  CACHE_SHARE_OF_FREE_SPACE,
  DOWNLOAD_CONCURRENCY,
  ESTIMATED_PHOTO_BYTES,
  ESTIMATED_VIDEO_BYTES,
  MAX_CACHE_BYTES,
  MAX_VIDEO_DOWNLOAD_BYTES,
} from './limits.js';

const CACHE_NAME = 'photo-swiper-media-v1';
const cacheSupported = typeof caches !== 'undefined';

function keyFor(sourceKey: string, itemId: string, variant: MediaVariant): string {
  return `${location.origin}/__media/${encodeURIComponent(sourceKey)}/${encodeURIComponent(itemId)}/${variant}`;
}

export function estimatedBytes(item: Pick<SourceItem, 'kind' | 'bytes'>): number {
  return item.bytes ?? (item.kind === 'video' ? ESTIMATED_VIDEO_BYTES : ESTIMATED_PHOTO_BYTES);
}

export async function downloadBudget(): Promise<number> {
  const estimate = await navigator.storage?.estimate?.();
  if (estimate?.quota === undefined) return MAX_CACHE_BYTES;
  const free = estimate.quota - (estimate.usage ?? 0);
  return Math.max(0, Math.min(MAX_CACHE_BYTES, free * CACHE_SHARE_OF_FREE_SPACE));
}

async function store(source: SwipeSource, item: SourceItem, variant: MediaVariant): Promise<number> {
  const cache = await caches.open(CACHE_NAME);
  const key = keyFor(source.key, item.id, variant);
  const existing = await cache.match(key);
  if (existing !== undefined) return Number(existing.headers.get('Content-Length') ?? 0);
  const blob = await source.fetchMedia(item, variant);
  await cache.put(key, new Response(blob, { headers: { 'Content-Type': blob.type, 'Content-Length': String(blob.size) } }));
  return blob.size;
}

export async function downloadBatch(
  source: SwipeSource,
  items: readonly SourceItem[],
  onProgress: (progress: DownloadProgress) => void,
  signal: AbortSignal,
): Promise<DownloadProgress> {
  const progress: DownloadProgress = { done: 0, total: items.length, bytes: 0, skipped: 0 };
  if (!cacheSupported) return { ...progress, done: items.length, skipped: items.length };
  void navigator.storage?.persist?.();
  let budget = await downloadBudget();
  let next = 0;

  async function worker(): Promise<void> {
    while (!signal.aborted) {
      const item = items[next++];
      if (item === undefined) return;
      progress.bytes += await store(source, item, 'thumb');
      const size = estimatedBytes(item);
      const tooBig = item.kind === 'video' && size > MAX_VIDEO_DOWNLOAD_BYTES;
      if (tooBig || size > budget) {
        progress.skipped++;
      } else {
        budget -= size;
        progress.bytes += await store(source, item, 'full');
      }
      progress.done++;
      onProgress({ ...progress });
    }
  }

  await Promise.all(Array.from({ length: DOWNLOAD_CONCURRENCY }, worker));
  return progress;
}

async function cached(sourceKey: string, itemId: string, variant: MediaVariant): Promise<Blob | null> {
  if (!cacheSupported) return null;
  const hit = await (await caches.open(CACHE_NAME)).match(keyFor(sourceKey, itemId, variant));
  return hit === undefined ? null : hit.blob();
}

export async function readMedia(
  source: SwipeSource,
  item: SourceItem,
  variant: MediaVariant,
  allowNetwork: boolean,
): Promise<Blob | null> {
  const hit = await cached(source.key, item.id, variant);
  if (hit !== null) return hit;
  if (allowNetwork) return source.fetchMedia(item, variant);
  return variant === 'full' ? cached(source.key, item.id, 'thumb') : null;
}

export async function keepOnly(sourceKey: string, itemIds: readonly string[]): Promise<void> {
  if (!cacheSupported) return;
  const cache = await caches.open(CACHE_NAME);
  const prefix = `${location.origin}/__media/${encodeURIComponent(sourceKey)}/`;
  const keep = new Set(itemIds.map((id) => encodeURIComponent(id)));
  for (const request of await cache.keys()) {
    if (!request.url.startsWith(prefix)) continue;
    const id = request.url.slice(prefix.length).split('/')[0] ?? '';
    if (!keep.has(id)) await cache.delete(request);
  }
}

export async function cachedBytes(): Promise<number> {
  if (!cacheSupported) return 0;
  const cache = await caches.open(CACHE_NAME);
  let total = 0;
  for (const request of await cache.keys()) {
    const response = await cache.match(request);
    total += Number(response?.headers.get('Content-Length') ?? 0);
  }
  return total;
}

export async function clearMediaCache(): Promise<void> {
  if (cacheSupported) await caches.delete(CACHE_NAME);
}
