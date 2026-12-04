import { compareItems, cursorOf, planBatch, type Progress } from '@ps/shared';
import type { SourceItem } from '../sources/SourceItem.js';
import type { SwipeSource } from '../sources/SwipeSource.js';
import type { ActiveBatch } from './ActiveBatch.js';

const PAGE_SIZE = 100;

export function newBatch(sourceKey: string, items: SourceItem[], startLaps: number, reachesEnd: boolean): ActiveBatch {
  return {
    id: crypto.randomUUID(),
    sourceKey,
    items,
    decisions: {},
    index: 0,
    undo: [],
    startedAt: new Date().toISOString(),
    startLaps,
    reachesEnd,
    stage: 'downloading',
    result: null,
  };
}

export async function buildBatch(source: SwipeSource, progress: Progress, batchSize: number): Promise<ActiveBatch | null> {
  const library = source.library;
  if (library === undefined) return null;
  let start = progress;
  for (let attempt = 0; attempt < 2; attempt++) {
    const fetched: SourceItem[] = [];
    let exhausted = false;
    let plan = planBatch(fetched, batchSize, source.groupingGapMs, exhausted);
    do {
      const last = fetched.at(-1);
      const page = await library.listAfter(last === undefined ? start.cursor : cursorOf(last), PAGE_SIZE);
      fetched.push(...page.items);
      fetched.sort(compareItems);
      exhausted = page.exhausted || page.items.length === 0;
      plan = planBatch(fetched, batchSize, source.groupingGapMs, exhausted);
    } while (plan.needsMore);

    if (plan.items.length > 0) {
      return newBatch(source.key, plan.items, start.laps, exhausted && plan.items.length === fetched.length);
    }
    if (start.cursor === null) return null;
    start = { cursor: null, laps: start.laps + 1 };
  }
  return null;
}
