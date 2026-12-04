import type { BatchResult, Progress, Settings } from '@ps/shared';
import type { SourceItem } from '../sources/SourceItem.js';

export type OutboxEntry =
  | { kind: 'settings'; id: string; settings: Settings }
  | { kind: 'progress'; id: string; sourceKey: string; progress: Progress }
  | { kind: 'batchResult'; id: string; sourceKey: string; result: BatchResult }
  | { kind: 'removal'; id: string; sourceKey: string; batchId: string; items: SourceItem[] };
