import { EMPTY_STATS } from '@ps/shared';
import { Link } from 'react-router';
import { PRIVACY_POLICY_URL } from '../config.js';
import { useProgressOverview } from '../api/queries.js';
import { useAuth } from '../auth/AuthProvider.js';
import { useBatch } from '../batch/BatchProvider.js';
import { decidedCount } from '../batch/swiping.js';
import { formatDate, plural } from '../format.js';
import { useOutbox } from '../offline/outbox.js';
import { isBatchDue } from '../reminders/reminders.js';
import { useSettings } from '../settings/SettingsProvider.js';

function Welcome() {
  return (
    <section className="hero">
      <h1>Sort your photos a batch at a time</h1>
      <p>
        Swipe left to delete and right to keep. Photo Swiper works through your library from oldest to newest, keeps
        bursts of similar shots together, and remembers where you stopped.
      </p>
      <div className="row">
        <Link className="btn btn--primary" to="/sign-in?mode=signup">
          Create an account
        </Link>
        <Link className="btn" to="/sign-in">
          Sign in
        </Link>
      </div>
      <p className="muted">
        Photo Swiper reads only the Google Photos you pick, and never stores them on its servers.{' '}
        <a href={PRIVACY_POLICY_URL}>Privacy policy</a>
      </p>
    </section>
  );
}

export function Home() {
  const { status } = useAuth();
  const { source, sources, selectSource, batch, progress } = useBatch();
  const { settings } = useSettings();
  const overview = useProgressOverview();
  const outbox = useOutbox();

  if (status === 'loading') return <p className="notice">Loading…</p>;
  if (status === 'signed-out') return <Welcome />;

  const stats = overview.data?.stats ?? EMPTY_STATS;
  const due = isBatchDue(settings, stats.lastBatchAt);
  const inProgress = batch !== null && batch.stage !== 'done';
  const nextItem = progress.cursor === null ? null : progress.cursor.time;

  return (
    <main className="home">
      {due && !inProgress && <p className="notice notice--accent">A batch is due. A few minutes of swiping keeps things tidy.</p>}
      {source === null ? (
        <section className="panel">
          <h1>Nothing to connect yet</h1>
          <p>Photo Swiper can't reach a photo library on this device yet.</p>
        </section>
      ) : (
        <section className="panel">
          {sources.length > 1 && (
            <label className="field">
              <span>Library</span>
              <select value={source.key} onChange={(e) => selectSource(e.target.value)}>
                {sources.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <h1>{inProgress ? 'Pick up your batch' : 'Ready for a batch'}</h1>
          <p>
            {inProgress
              ? `${decidedCount(batch)} of ${plural(batch.items.length, source.itemNoun)} sorted so far.`
              : nextItem === null
                ? `The next batch starts at your oldest ${source.itemNoun.many}.`
                : `The next batch starts after ${formatDate(nextItem)}.`}
            {progress.laps > 0 && ` You've been through your whole library ${progress.laps === 1 ? 'once' : `${progress.laps} times`}.`}
          </p>
          <Link className="btn btn--primary btn--large" to="/batch">
            {inProgress ? 'Continue batch' : 'Start a batch'}
          </Link>
        </section>
      )}
      <section className="stats">
        <div>
          <strong>{stats.batches}</strong>
          <span className="muted">batches</span>
        </div>
        <div>
          <strong>{stats.removed}</strong>
          <span className="muted">deleted</span>
        </div>
        <div>
          <strong>{stats.kept}</strong>
          <span className="muted">kept</span>
        </div>
      </section>
      {outbox.length > 0 && (
        <p className="muted">
          {plural(outbox.length, { one: 'change is', many: 'changes are' })} waiting to sync.
        </p>
      )}
    </main>
  );
}
