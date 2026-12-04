import { formatBytes } from '@ps/shared';
import { useState } from 'react';
import type { ActiveBatch } from '../batch/ActiveBatch.js';
import { removals, setDecision } from '../batch/swiping.js';
import { formatDate, plural } from '../format.js';
import { openExternal } from '../native.js';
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
  const manual = source.manualRemoval;
  const keep = (itemId: string) => onChange(setDecision(batch, itemId, 'keep'));
  const days = [...new Set(doomed.map((item) => formatDate(item.time)))];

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
      {manual === undefined ? (
        <>
          {definitely.length > 0 && (
            <>
              <h2>Definitely delete</h2>
              <ul className="review-grid">
                {definitely.map((item) => (
                  <ReviewItem key={item.id} source={source} item={item} actionLabel="Keep instead" onAction={() => keep(item.id)} />
                ))}
              </ul>
            </>
          )}
          {marked.length > 0 && (
            <>
              <h2>Marked to delete</h2>
              <ul className="review-grid">
                {marked.map((item) => (
                  <ReviewItem key={item.id} source={source} item={item} actionLabel="Keep instead" onAction={() => keep(item.id)} />
                ))}
              </ul>
            </>
          )}
        </>
      ) : (
        doomed.length > 0 && (
          <>
            <h2>To delete, oldest first</h2>
            <ul className="review-grid">
              {doomed.map((item) => (
                <ReviewItem
                  key={item.id}
                  source={source}
                  item={item}
                  badge={batch.decisions[item.id] === 'definitelyDelete' ? 'Definitely delete' : 'Marked to delete'}
                  actionLabel="Keep instead"
                  onAction={() => keep(item.id)}
                />
              ))}
            </ul>
          </>
        )
      )}
      {manual !== undefined && doomed.length > 0 && (
        <div className="manual-delete">
          <h2>Delete them in {manual.appName}</h2>
          <p>
            {manual.appName} doesn't let other apps delete, so this last step is yours. Open {manual.appName}, go to{' '}
            {days.length === 1 ? days[0] : `${days[0]} to ${days.at(-1)}`}, select the {plural(doomed.length, source.itemNoun)}{' '}
            shown above and delete them in one go. They're in the same order there.
          </p>
          <button type="button" className="btn" onClick={() => void openExternal(manual.url)}>
            Open {manual.appName}
          </button>
        </div>
      )}
      {message !== null && <p className="notice">{message}</p>}
      <div className="review__actions">
        <button type="button" className="btn" onClick={() => onChange({ ...batch, stage: 'swiping', index: 0 })}>
          Back to swiping
        </button>
        <button type="button" className="btn btn--danger" disabled={busy} onClick={() => void confirm()}>
          {doomed.length === 0
            ? 'Finish batch'
            : manual === undefined
              ? `Delete ${plural(doomed.length, source.itemNoun)}`
              : `I've deleted them`}
        </button>
      </div>
    </section>
  );
}
