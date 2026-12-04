import { isFinal, isRemoval, type BatchResult, type Decision, type Progress } from '@ps/shared';
import { cursorOf } from '@ps/shared';
import type { SourceItem } from '../sources/SourceItem.js';
import type { ActiveBatch } from './ActiveBatch.js';

export function activeIndexes(batch: ActiveBatch): number[] {
  return batch.items.flatMap((item, index) => (isFinal(batch.decisions[item.id]) ? [] : [index]));
}

export function neighbour(batch: ActiveBatch, from: number, step: 1 | -1): number | null {
  const indexes = activeIndexes(batch);
  const candidates = step === 1 ? indexes.filter((i) => i > from) : indexes.filter((i) => i < from).reverse();
  return candidates[0] ?? null;
}

function nextUndecided(batch: ActiveBatch, from: number): number | null {
  const count = batch.items.length;
  for (let offset = 1; offset <= count; offset++) {
    const index = (from + offset) % count;
    const item = batch.items[index];
    if (item !== undefined && batch.decisions[item.id] === undefined) return index;
  }
  return null;
}

export function decide(batch: ActiveBatch, decision: Decision): ActiveBatch {
  const item = batch.items[batch.index];
  if (item === undefined) return batch;
  const decided: ActiveBatch = {
    ...batch,
    decisions: { ...batch.decisions, [item.id]: decision },
    undo: [...batch.undo, { itemId: item.id, previous: batch.decisions[item.id] ?? null, index: batch.index }],
  };
  const next = nextUndecided(decided, batch.index);
  if (next === null) return { ...decided, stage: 'review' };
  return { ...decided, index: next };
}

export function undo(batch: ActiveBatch): ActiveBatch {
  const step = batch.undo.at(-1);
  if (step === undefined) return batch;
  const decisions = { ...batch.decisions };
  if (step.previous === null) delete decisions[step.itemId];
  else decisions[step.itemId] = step.previous;
  return { ...batch, decisions, index: step.index, undo: batch.undo.slice(0, -1), stage: 'swiping' };
}

export function setDecision(batch: ActiveBatch, itemId: string, decision: Decision): ActiveBatch {
  return { ...batch, decisions: { ...batch.decisions, [itemId]: decision } };
}

export function removals(batch: ActiveBatch): SourceItem[] {
  return batch.items.filter((item) => isRemoval(batch.decisions[item.id]));
}

export function decidedCount(batch: ActiveBatch): number {
  return batch.items.filter((item) => batch.decisions[item.id] !== undefined).length;
}

export function progressAfter(batch: ActiveBatch): Progress {
  const last = batch.items.at(-1);
  if (batch.reachesEnd || last === undefined) return { cursor: null, laps: batch.startLaps + 1 };
  return { cursor: cursorOf(last), laps: batch.startLaps };
}

export function resultOf(batch: ActiveBatch, removedIds: readonly string[]): BatchResult {
  const removed = new Set(removedIds);
  return {
    progress: progressAfter(batch),
    reviewed: batch.items.length,
    kept: batch.items.length - removed.size,
    removed: removed.size,
    bytesFreed: batch.items.reduce((sum, item) => sum + (removed.has(item.id) ? (item.bytes ?? 0) : 0), 0),
  };
}
