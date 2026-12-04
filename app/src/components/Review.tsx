import { formatBytes } from '@ps/shared';
import { useState } from 'react';
import type { ActiveBatch } from '../batch/ActiveBatch.js';
import { removals, setDecision } from '../batch/swiping.js';
import { plural } from '../format.js';
import type { SwipeSource } from '../sources/SwipeSource.js';
import { ReviewItem } from './ReviewItem.js';

export function Review({
  source,
  batch,
  onChange,
  onConfirm,
}: {
  source: SwipeSource;
  batch: ActiveBatch;
  onChange: (batch: ActiveBatch) => void;
  onConfirm: () => Promise<string | undefined>;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const definitely = batch.items.filter((item) => batch.decisions[item.id] === 'definitelyDelete');
  const marked = batch.items.filter((item) => batch.decisions[item.id] === 'delete');
  const doomed = removals(batch);
  const bytes = doomed.reduce((sum, item) => sum + (item.bytes ?? 0), 0);
  const kept = batch.items.length - doomed.length;

  async function confirm() {
    setBusy(true);
    setMessage(null);
    try {
      setMessage((await onConfirm()) ?? null);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Something went wrong. Nothing was deleted.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="review">
      <h1>Batch done</h1>
      <p>
        You're keeping {plural(kept, source.itemNoun)} and deleting {plural(doomed.length, source.itemNoun)}
        {bytes > 0 ? `, about ${formatBytes(bytes)}` : ''}.
      </p>
      {definitely.length > 0 && (
        <>
          <h2>Definitely delete</h2>
          <ul className="review-grid">
            {definitely.map((item) => (
              <ReviewItem
                key={item.id}
                source={source}
                item={item}
                actionLabel="Keep instead"
                onAction={() => onChange(setDecision(batch, item.id, 'keep'))}
              />
            ))}
          </ul>
        </>
      )}
      {marked.length > 0 && (
        <>
          <h2>Marked to delete</h2>
          <ul className="review-grid">
            {marked.map((item) => (
              <ReviewItem
                key={item.id}
                source={source}
                item={item}
                actionLabel="Keep instead"
                onAction={() => onChange(setDecision(batch, item.id, 'keep'))}
              />
            ))}
          </ul>
        </>
      )}
      {message !== null && <p className="notice">{message}</p>}
      <div className="review__actions">
        <button type="button" className="btn" onClick={() => onChange({ ...batch, stage: 'swiping', index: 0 })}>
          Back to swiping
        </button>
        <button type="button" className="btn btn--danger" disabled={busy} onClick={() => void confirm()}>
          {doomed.length === 0 ? 'Finish batch' : `Delete ${plural(doomed.length, source.itemNoun)}`}
        </button>
      </div>
    </section>
  );
}
