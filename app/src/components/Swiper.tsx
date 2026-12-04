import type { Decision } from '@ps/shared';
import { useEffect } from 'react';
import type { ActiveBatch } from '../batch/ActiveBatch.js';
import { decide, decidedCount, neighbour, undo } from '../batch/swiping.js';
import { formatDateTime } from '../format.js';
import type { SwipeSource } from '../sources/SwipeSource.js';
import { MediaView } from './MediaView.js';
import { SwipeCard } from './SwipeCard.js';
import { DECISION_FOR, DECISION_LABEL } from './swipeDecisions.js';

const KEYS: Record<string, Decision> = {
  ArrowLeft: 'delete',
  ArrowRight: 'keep',
  ArrowUp: 'definitelyKeep',
  ArrowDown: 'definitelyDelete',
};

export function Swiper({
  source,
  batch,
  onChange,
}: {
  source: SwipeSource;
  batch: ActiveBatch;
  onChange: (batch: ActiveBatch) => void;
}) {
  const item = batch.items[batch.index];
  const previous = neighbour(batch, batch.index, -1);
  const next = neighbour(batch, batch.index, 1);
  const previousItem = previous === null ? undefined : batch.items[previous];
  const nextItem = next === null ? undefined : batch.items[next];
  const current = item === undefined ? undefined : batch.decisions[item.id];

  const apply = (decision: Decision) => onChange(decide(batch, decision));
  const goTo = (index: number | null) => {
    if (index !== null) onChange({ ...batch, index });
  };

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey) return;
      const decision = KEYS[event.key];
      if (decision !== undefined) {
        event.preventDefault();
        onChange(decide(batch, decision));
      } else if (event.key === ',') goTo(previous);
      else if (event.key === '.') goTo(next);
      else if (event.key === 'z' || event.key === 'Backspace') onChange(undo(batch));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (item === undefined) return null;

  return (
    <div className="swiper">
      <div className="swiper__status">
        <span>
          {decidedCount(batch)} of {batch.items.length} sorted
        </span>
        <span className="muted">{formatDateTime(item.time)}</span>
        {current !== undefined && <span className={`badge badge--${current}`}>{DECISION_LABEL[current]}</span>}
      </div>
      <div className="swiper__stage">
        <button
          type="button"
          className="peek peek--previous"
          disabled={previousItem === undefined}
          onClick={() => goTo(previous)}
          aria-label="Previous"
        >
          {previousItem !== undefined && <MediaView source={source} item={previousItem} variant="thumb" />}
        </button>
        <SwipeCard key={item.id} source={source} item={item} onSwipe={(direction) => apply(DECISION_FOR[direction])} />
        <button
          type="button"
          className="peek peek--next"
          disabled={nextItem === undefined}
          onClick={() => goTo(next)}
          aria-label="Next"
        >
          {nextItem !== undefined && <MediaView source={source} item={nextItem} variant="thumb" />}
        </button>
      </div>
      <div className="swiper__actions">
        <button type="button" className="btn btn--danger" onClick={() => apply('delete')}>
          Delete
        </button>
        <button type="button" className="btn" onClick={() => apply('definitelyDelete')}>
          Definitely delete
        </button>
        <button type="button" className="btn" disabled={batch.undo.length === 0} onClick={() => onChange(undo(batch))}>
          Undo
        </button>
        <button type="button" className="btn" onClick={() => apply('definitelyKeep')}>
          Definitely keep
        </button>
        <button type="button" className="btn btn--primary" onClick={() => apply('keep')}>
          Keep
        </button>
      </div>
      <p className="swiper__help muted">
        Swipe left to delete, right to keep, up to definitely keep, down to definitely delete. Tap the side photos to
        compare.
      </p>
    </div>
  );
}
