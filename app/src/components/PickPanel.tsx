import { compareItems, isAfter, MAX_BATCH_OVERFLOW, planBatch } from '@ps/shared';
import { useCallback, useEffect, useState } from 'react';
import { useBatch } from '../batch/BatchProvider.js';
import { newBatch } from '../batch/buildBatch.js';
import { formatDateTime, plural } from '../format.js';
import { isAndroidApp, openExternal } from '../native.js';
import { useNetwork } from '../offline/network.js';
import { useSettings } from '../settings/SettingsProvider.js';
import type { PickerAccess } from '../sources/PickerAccess.js';
import type { PickerConnection } from '../sources/PickerConnection.js';
import type { PickSession } from '../sources/PickSession.js';
import type { SourceItem } from '../sources/SourceItem.js';
import type { SwipeSource } from '../sources/SwipeSource.js';

function useConnection(picker: PickerAccess, enabled: boolean) {
  const [connection, setConnection] = useState<PickerConnection | 'checking' | 'error'>('checking');
  const check = useCallback(() => {
    picker.connection().then(setConnection, () => setConnection('error'));
  }, [picker]);
  useEffect(() => {
    if (!enabled) return;
    check();
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [check, enabled]);
  return connection;
}

function merge(existing: SourceItem[], added: SourceItem[]): SourceItem[] {
  const byId = new Map(existing.map((item) => [item.id, item]));
  for (const item of added) byId.set(item.id, item);
  return [...byId.values()].sort(compareItems);
}

export function PickPanel({ source, picker }: { source: SwipeSource; picker: PickerAccess }) {
  const { settings } = useSettings();
  const { progress, setBatch } = useBatch();
  const { usable } = useNetwork();
  const connection = useConnection(picker, usable);
  const [session, setSession] = useState<PickSession | null>(null);
  const [picked, setPicked] = useState<SourceItem[]>([]);
  const [reachesEnd, setReachesEnd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session === null) return;
    let stopped = false;
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible' || Date.now() > session.expiresAt) return;
      picker
        .isDone(session)
        .then(async (done) => {
          if (!done || stopped) return;
          stopped = true;
          clearInterval(timer);
          const items = await picker.items(session);
          setPicked((current) => merge(current, items));
          setSession(null);
        })
        .catch(() => setError("Couldn't check on the picker. Check your connection."));
    }, session.pollIntervalMs);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [picker, session]);

  async function openPicker() {
    setError(null);
    setBusy(true);
    const popup = isAndroidApp ? null : window.open('', '_blank');
    try {
      const next = await picker.start(settings.batchSize + MAX_BATCH_OVERFLOW);
      setSession(next);
      if (popup !== null) popup.location.href = `${next.pickerUri}/autoclose`;
      else await openExternal(next.pickerUri);
    } catch {
      popup?.close();
      setError("The Google Photos picker couldn't be opened. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  async function connect() {
    setBusy(true);
    setError(null);
    try {
      await picker.connect();
    } catch {
      setError("Couldn't start connecting to Google Photos. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  if (!usable) return <section className="panel"><h1>Start a batch</h1><p className="notice">Picking a new batch needs a connection.</p></section>;
  if (connection === 'checking') return <p className="notice">Checking your Google Photos connection…</p>;
  if (connection === 'error') return <p className="notice">Couldn't reach Photo Swiper. Check your connection and try again.</p>;
  if (connection === 'notConfigured') return <p className="notice">Google Photos isn't set up for Photo Swiper yet.</p>;
  if (connection === 'disconnected') {
    return (
      <section className="panel">
        <h1>Connect Google Photos</h1>
        <p>
          Photo Swiper only ever sees the photos and videos you pick in Google's own picker. It can't see the rest of your
          library, and it can't delete anything for you.
        </p>
        {error !== null && <p className="error">{error}</p>}
        <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void connect()}>
          Connect Google Photos
        </button>
      </section>
    );
  }

  const cursor = progress.cursor;
  const fresh = picked.filter((item) => isAfter(item, cursor));
  const skipped = picked.length - fresh.length;
  const plan = planBatch(fresh, settings.batchSize, source.groupingGapMs, reachesEnd);
  const leftover = fresh.length - plan.items.length;
  const first = plan.items[0];
  const last = plan.items.at(-1);

  return (
    <section className="panel">
      <h1>Pick your next batch</h1>
      <ol className="steps">
        <li>
          {cursor === null
            ? `Open the picker and scroll to your oldest ${source.itemNoun.many}.`
            : `Open the picker and scroll to ${formatDateTime(cursor.time)}, where you left off.`}
        </li>
        <li>
          Tick about {settings.batchSize} from there, oldest first. A few extra is fine; anything past a 10-minute break
          waits for your next batch.
        </li>
        <li>Tap Done in the picker and come back here.</li>
      </ol>
      <div className="row">
        <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void openPicker()}>
          {picked.length === 0 ? 'Open the picker' : 'Pick more'}
        </button>
        {session !== null && (
          <button type="button" className="btn" onClick={() => setSession(null)}>
            Stop waiting
          </button>
        )}
      </div>
      {session !== null && <p className="muted">Waiting for you to finish picking…</p>}
      {error !== null && <p className="error">{error}</p>}

      {picked.length > 0 && (
        <div className="pick-summary">
          {first === undefined || last === undefined ? (
            <p>Everything you picked is from before where you left off. Pick photos after that point.</p>
          ) : (
            <p>
              This batch has {plural(plan.items.length, source.itemNoun)} from {formatDateTime(first.time)} to{' '}
              {formatDateTime(last.time)}.
            </p>
          )}
          {skipped > 0 && <p className="muted">{plural(skipped, source.itemNoun)} from before where you left off are skipped.</p>}
          {leftover > 0 && <p className="muted">{plural(leftover, source.itemNoun)} after a 10-minute break wait for your next batch.</p>}
          {plan.needsMore && last !== undefined && (
            <p className="notice">
              Your last pick at {formatDateTime(last.time)} may be part of a burst. If you took more within 10 minutes
              after it, pick those too so they're compared together.
            </p>
          )}
          <label className="toggle">
            <input type="checkbox" checked={reachesEnd} onChange={(e) => setReachesEnd(e.target.checked)} />
            <span>This reaches my newest photo. Start again from the oldest after this batch.</span>
          </label>
          <div className="row">
            <button
              type="button"
              className="btn btn--primary"
              disabled={plan.items.length === 0}
              onClick={() => setBatch(newBatch(source.key, plan.items, progress.laps, reachesEnd && leftover === 0))}
            >
              Start this batch
            </button>
            <button type="button" className="btn" onClick={() => setPicked([])}>
              Clear picks
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
