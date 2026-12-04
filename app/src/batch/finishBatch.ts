import { keepOnly } from '../cache/mediaCache.js';
import { enqueue } from '../offline/outbox.js';
import type { ActiveBatch } from './ActiveBatch.js';
import { saveBatch, saveProgress } from './storage.js';
import { resultOf } from './swiping.js';

export async function finishBatch(batch: ActiveBatch, removedIds: readonly string[]): Promise<ActiveBatch> {
  const result = resultOf(batch, removedIds);
  const done: ActiveBatch = { ...batch, stage: 'done', result };
  await saveBatch(done);
  await saveProgress(batch.sourceKey, { ...result.progress, updatedAt: new Date().toISOString() });
  await enqueue({ kind: 'batchResult', id: batch.id, sourceKey: batch.sourceKey, result });
  await keepOnly(batch.sourceKey, []);
  return done;
}
