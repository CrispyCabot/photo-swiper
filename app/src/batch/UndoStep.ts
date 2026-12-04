import type { Decision } from '@ps/shared';

export interface UndoStep {
  itemId: string;
  previous: Decision | null;
  index: number;
}
