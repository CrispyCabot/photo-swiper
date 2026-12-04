import { EMPTY_PROGRESS } from '@ps/shared';
import { createStore, del, get, set } from 'idb-keyval';
import type { ActiveBatch } from './ActiveBatch.js';
import type { LocalProgress } from './LocalProgress.js';

const store = createStore('photo-swiper', 'state');

export const loadBatch = (sourceKey: string) => get<ActiveBatch>(`batch:${sourceKey}`, store);
export const saveBatch = (batch: ActiveBatch) => set(`batch:${batch.sourceKey}`, batch, store);
export const clearBatch = (sourceKey: string) => del(`batch:${sourceKey}`, store);

export async function loadProgress(sourceKey: string): Promise<LocalProgress | undefined> {
  return get<LocalProgress>(`progress:${sourceKey}`, store);
}

export const saveProgress = (sourceKey: string, progress: LocalProgress) => set(`progress:${sourceKey}`, progress, store);

export function freshProgress(): LocalProgress {
  return { ...EMPTY_PROGRESS, updatedAt: new Date(0).toISOString() };
}

export { store as stateStore };
