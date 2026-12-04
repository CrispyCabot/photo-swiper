import { formatBytes, LARGE_BATCH_SIZE } from '@ps/shared';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { ActiveBatch } from '../batch/ActiveBatch.js';
import { useBatch } from '../batch/BatchProvider.js';
import { buildBatch } from '../batch/buildBatch.js';
import { confirmRemoval } from '../batch/confirmRemoval.js';
import type { DownloadProgress } from '../cache/DownloadProgress.js';
import { downloadBatch, estimatedBytes } from '../cache/mediaCache.js';
import { PickPanel } from '../components/PickPanel.js';
import { Review } from '../components/Review.js';
import { Swiper } from '../components/Swiper.js';
import { plural } from '../format.js';
import { useNetwork } from '../offline/network.js';
import { useSettings } from '../settings/SettingsProvider.js';
import type { SwipeSource } from '../sources/SwipeSource.js';

function Downloading({ source, batch, onDone }: { source: SwipeSource; batch: ActiveBatch; onDone: () => void }) {
  const { usable } = useNetwork();
  const [progress, setProgress] = useState<DownloadProgress>({ done: 0, total: batch.items.length, bytes: 0, skipped: 0 });
  const [error, setError] = useState<string | null>(null);
  const finish = useRef(onDone);
  finish.current = onDone;

  useEffect(() => {
    if (!usable) return;
    const controller = new AbortController();
    setError(null);
    downloadBatch(source, batch.items, setProgress, controller.signal)
      .then(() => {
        if (!controller.signal.aborted) finish.current();
      })
      .catch(() => setError("Some items didn't download. Check your connection and try again."));
    return () => controller.abort();
  }, [source, batch.items, usable]);

  return (
    <section className="panel">
      <h1>Downloading your batch</h1>
      <progress max={progress.total} value={progress.done} />
      <p className="muted">
        {progress.done} of {progress.total} ready, {formatBytes(progress.bytes)} saved on this device.
      </p>
      {!usable && <p className="notice">You're offline. The download picks up again when you're back online.</p>}
      {error !== null && <p className="error">{error}</p>}
      <button type="button" className="btn" onClick={onDone}>
        Start swiping now
      </button>
    </section>
  );
}

function StartPanel({ source }: { source: SwipeSource }) {
  const { settings } = useSettings();
  const { progress, setBatch } = useBatch();
  const { usable } = useNetwork();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const large = settings.batchSize > LARGE_BATCH_SIZE;

  async function start() {
    setBusy(true);
    setMessage(null);
    try {
      const batch = await buildBatch(source, progress, settings.batchSize);
      if (batch === null) setMessage(`There's nothing in ${source.name} to sort yet.`);
      else setBatch(batch);
    } catch {
      setMessage("The batch couldn't be loaded. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h1>Start a batch</h1>
      <p>
        The next batch has about {plural(settings.batchSize, source.itemNoun)} from {source.name}, picking up where you
        left off. Photos taken within 10 minutes of each other stay in the same batch.
      </p>
      {large && (
        <p className="notice">
          Big batches are saved on this device so you can swipe offline. {settings.batchSize} photos is roughly{' '}
          {formatBytes(settings.batchSize * estimatedBytes({ kind: 'photo' }))}, and videos take more. Photo Swiper never
          uses more than half your free space and skips anything past that.
        </p>
      )}
      {!usable && <p className="notice">You're offline. Starting a new batch needs a connection.</p>}
      {message !== null && <p className="error">{message}</p>}
      <div className="row">
        <button type="button" className="btn btn--primary" disabled={busy || !usable} onClick={() => void start()}>
          {busy ? 'Loading…' : 'Start batch'}
        </button>
        <Link className="btn" to="/settings">
          Change batch size
        </Link>
      </div>
    </section>
  );
}

export function BatchPage() {
  const { source, batch, loading, setBatch } = useBatch();

  if (loading) return <p className="notice">Loading…</p>;
  if (source === null) return <p className="notice">There's nothing to connect on this device yet.</p>;
  if (batch === null) return source.picker === undefined ? <StartPanel source={source} /> : <PickPanel source={source} picker={source.picker} />;

  switch (batch.stage) {
    case 'downloading':
      return <Downloading source={source} batch={batch} onDone={() => setBatch({ ...batch, stage: 'swiping' })} />;
    case 'swiping':
      return <Swiper source={source} batch={batch} onChange={setBatch} />;
    case 'review':
      return (
        <Review
          source={source}
          batch={batch}
          onChange={setBatch}
          onConfirm={async () => {
            const outcome = await confirmRemoval(source, batch);
            setBatch(outcome.batch);
            return outcome.message;
          }}
        />
      );
    case 'pendingRemoval':
      return (
        <section className="panel">
          <h1>Deletes are waiting</h1>
          <p>Your deletes are saved and run as soon as you're back online. Your place in the library is saved too.</p>
        </section>
      );
    case 'done':
      return (
        <section className="panel">
          <h1>All sorted</h1>
          <p>
            You kept {plural(batch.result?.kept ?? 0, source.itemNoun)} and deleted{' '}
            {plural(batch.result?.removed ?? 0, source.itemNoun)}.
          </p>
          {batch.reachesEnd && <p>That was the end of your library, so the next batch starts again from the oldest.</p>}
          <div className="row">
            <button type="button" className="btn btn--primary" onClick={() => setBatch(null)}>
              Next batch
            </button>
            <Link className="btn" to="/">
              Done for now
            </Link>
          </div>
        </section>
      );
  }
}
