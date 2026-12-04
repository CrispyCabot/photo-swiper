import type { BatchResult, Decision } from '@ps/shared';
import type { SourceItem } from '../sources/SourceItem.js';
import type { BatchStage } from './BatchStage.js';
import type { UndoStep } from './UndoStep.js';

export interface ActiveBatch {
  id: string;
  sourceKey: string;
  items: SourceItem[];
  decisions: Record<string, Decision>;
  index: number;
  undo: UndoStep[];
  startedAt: string;
  startLaps: number;
  reachesEnd: boolean;
  stage: BatchStage;
  result: BatchResult | null;
}
