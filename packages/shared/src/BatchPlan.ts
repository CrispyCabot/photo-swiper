import type { SwipeItem } from './SwipeItem.js';

export interface BatchPlan<T extends SwipeItem = SwipeItem> {
  items: T[];
  /** True when the planner needs more items after the last one to know where the batch ends. */
  needsMore: boolean;
}
