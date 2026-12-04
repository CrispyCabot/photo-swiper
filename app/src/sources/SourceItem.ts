import type { SwipeItem } from '@ps/shared';

export interface SourceItem extends SwipeItem {
  ref: string;
  session?: string;
}
