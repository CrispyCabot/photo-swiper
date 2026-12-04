import { clear } from 'idb-keyval';
import { clearMediaCache } from '../cache/mediaCache.js';
import { stateStore } from './storage.js';

export async function clearLocalData(): Promise<void> {
  await Promise.all([clear(stateStore), clearMediaCache()]);
  localStorage.removeItem('ps-source');
}
