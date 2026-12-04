import { canUseNetwork } from '../offline/network.js';
import { enqueue } from '../offline/outbox.js';
import type { SwipeSource } from '../sources/SwipeSource.js';
import type { ActiveBatch } from './ActiveBatch.js';
import { finishBatch } from './finishBatch.js';
import { saveBatch } from './storage.js';
import { removals } from './swiping.js';

export async function confirmRemoval(source: SwipeSource, batch: ActiveBatch): Promise<{ batch: ActiveBatch; message?: string }> {
  const items = removals(batch);
  await source.release?.(batch.items).catch(() => undefined);
  if (items.length === 0) return { batch: await finishBatch(batch, []) };
  if (source.remove === undefined) return { batch: await finishBatch(batch, items.map((item) => item.id)) };
  if (source.removalNeedsNetwork && !canUseNetwork()) {
    const pending: ActiveBatch = { ...batch, stage: 'pendingRemoval' };
    await saveBatch(pending);
    await enqueue({ kind: 'removal', id: crypto.randomUUID(), sourceKey: batch.sourceKey, batchId: batch.id, items });
    return { batch: pending };
  }
  const result = await source.remove(items);
  if (result.cancelled) return { batch, message: result.message ?? 'Nothing was deleted.' };
  const done = await finishBatch(batch, result.removedIds);
  return result.message === undefined ? { batch: done } : { batch: done, message: result.message };
}
