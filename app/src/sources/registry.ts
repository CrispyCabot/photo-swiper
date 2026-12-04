import { createGooglePhotosSource } from './google/googlePhotosSource.js';
import { createSampleSource } from './sample/sampleSource.js';
import type { SwipeSource } from './SwipeSource.js';

const sources: SwipeSource[] = [createGooglePhotosSource(), ...(import.meta.env.DEV ? [createSampleSource()] : [])];

export function listSources(): readonly SwipeSource[] {
  return sources;
}

export function findSource(key: string): SwipeSource | undefined {
  return sources.find((source) => source.key === key);
}
