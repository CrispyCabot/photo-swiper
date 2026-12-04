import type { BatchPlan } from './BatchPlan.js';
import type { SwipeCursor } from './SwipeCursor.js';
import type { SwipeItem } from './SwipeItem.js';

export const DEFAULT_GROUPING_GAP_MS = 10 * 60 * 1000;
/** A batch grows past its size to keep a burst together, but never past this many extra items. */
export const MAX_BATCH_OVERFLOW = 200;

export function compareItems(a: SwipeItem, b: SwipeItem): number {
  return a.time - b.time || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function isAfter(item: SwipeItem, cursor: SwipeCursor | null): boolean {
  if (cursor === null) return true;
  return item.time > cursor.time || (item.time === cursor.time && item.id > cursor.id);
}

export function cursorOf(item: SwipeItem): SwipeCursor {
  return { time: item.time, id: item.id };
}

/**
 * Takes `size` items from `sorted` (oldest first), then keeps adding while the next item is
 * closer than `gapMs` to the previous one, so a burst of similar shots stays in one batch.
 */
export function planBatch<T extends SwipeItem>(
  sorted: readonly T[],
  size: number,
  gapMs: number,
  sourceExhausted: boolean,
): BatchPlan<T> {
  if (sorted.length <= size) return { items: [...sorted], needsMore: !sourceExhausted };
  const limit = size + MAX_BATCH_OVERFLOW;
  let end = size;
  while (end < sorted.length && end < limit) {
    const previous = sorted[end - 1];
    const next = sorted[end];
    if (previous === undefined || next === undefined || next.time - previous.time >= gapMs) break;
    end++;
  }
  const needsMore = end === sorted.length && end < limit && !sourceExhausted;
  return { items: sorted.slice(0, end), needsMore };
}
