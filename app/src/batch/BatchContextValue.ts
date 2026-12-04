import type { Progress } from '@ps/shared';
import type { SwipeSource } from '../sources/SwipeSource.js';
import type { ActiveBatch } from './ActiveBatch.js';
import type { LocalProgress } from './LocalProgress.js';

export interface BatchContextValue {
  sources: readonly SwipeSource[];
  source: SwipeSource | null;
  selectSource: (key: string) => void;
  batch: ActiveBatch | null;
  progress: LocalProgress;
  loading: boolean;
  setBatch: (batch: ActiveBatch | null) => void;
  setProgress: (progress: Progress) => Promise<void>;
}
