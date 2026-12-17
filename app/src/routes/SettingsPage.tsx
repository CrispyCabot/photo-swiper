import { AgentConnectPanel } from '@chrisbridewell/agent-connect';
import { ConsentSettingsButton } from '@chrisbridewell/analytics';
import {
  BATCH_SIZE_PRESETS,
  formatBytes,
  LARGE_BATCH_SIZE,
  MAX_BATCH_SIZE,
  MIN_BATCH_SIZE,
  type ReminderFrequency,
  type Settings,
} from '@ps/shared';
import { useEffect, useState } from 'react';
import { DeleteAccountSection } from '../account/DeleteAccountSection.js';
import { useAuth } from '../auth/AuthProvider.js';
import { useBatch } from '../batch/BatchProvider.js';
import { clearLocalData } from '../batch/clearLocalData.js';
import { cachedBytes, estimatedBytes } from '../cache/mediaCache.js';
import { MAX_CACHE_BYTES } from '../cache/limits.js';
import { isAndroidApp, openExternal } from '../native.js';
import { setOfflineMode, useNetwork } from '../offline/network.js';
import { useSettings } from '../settings/SettingsProvider.js';
import { SourceConnection } from '../components/SourceConnection.js';
import { analyticsBuiltIn } from '../components/Analytics.js';
import { getConfig, PRIVACY_POLICY_URL } from '../config.js';

const FREQUENCIES: { value: ReminderFrequency; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const hourLabel = (hour: number) => new Date(2000, 0, 1, hour).toLocaleTimeString(undefined, { hour: 'numeric' });

export function SettingsPage() {
  const { settings, save, reminderStatus } = useSettings();
  const { signOut } = useAuth();
  const { batch, source, setProgress } = useBatch();
  const { offlineMode } = useNetwork();
  const [draftSize, setDraftSize] = useState(String(settings.batchSize));
  const [stored, setStored] = useState<number | null>(null);
  const [restarted, setRestarted] = useState(false);

  useEffect(() => setDraftSize(String(settings.batchSize)), [settings.batchSize]);
  useEffect(() => void cachedBytes().then(setStored), [batch]);

  const update = (changes: Partial<Settings>) => void save({ ...settings, ...changes });
  const size = Number(draftSize);
  const sizeValid = Number.isInteger(size) && size >= MIN_BATCH_SIZE && size <= MAX_BATCH_SIZE;

  return (
    <main className="settings">
      <h1>Settings</h1>

      <section className="panel">
        <h2>Batch size</h2>
        <div className="chips">
          {BATCH_SIZE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`chip${settings.batchSize === preset ? ' chip--on' : ''}`}
              onClick={() => update({ batchSize: preset })}
            >
              {preset}
            </button>
          ))}
        </div>
        <label className="field field--inline">
          <span>Custom</span>
          <input
            type="number"
            inputMode="numeric"
            min={MIN_BATCH_SIZE}
            max={MAX_BATCH_SIZE}
            value={draftSize}
            onChange={(e) => setDraftSize(e.target.value)}
            onBlur={() => sizeValid && size !== settings.batchSize && update({ batchSize: size })}
          />
        </label>
        {!sizeValid && (
          <p className="error">
            Pick a size from {MIN_BATCH_SIZE} to {MAX_BATCH_SIZE}.
          </p>
        )}
        {settings.batchSize > LARGE_BATCH_SIZE && (
          <p className="notice">
            Each batch is saved on this device so you can swipe offline. {settings.batchSize} photos is roughly{' '}
            {formatBytes(settings.batchSize * estimatedBytes({ kind: 'photo' }))}, and videos take more. Photo Swiper keeps
            only one batch at a time, never uses more than {formatBytes(MAX_CACHE_BYTES)} or half your free space, and
            streams anything past that instead.
          </p>
        )}
      </section>

      <section className="panel">
        <h2>Reminders</h2>
        <div className="chips">
          {FREQUENCIES.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`chip${settings.reminderFrequency === option.value ? ' chip--on' : ''}`}
              onClick={() => update({ reminderFrequency: option.value })}
            >
              {option.label}
            </button>
          ))}
        </div>
        {settings.reminderFrequency !== 'off' && (
          <label className="field field--inline">
            <span>Remind me at</span>
            <select value={settings.reminderHour} onChange={(e) => update({ reminderHour: Number(e.target.value) })}>
              {Array.from({ length: 24 }, (_, hour) => (
                <option key={hour} value={hour}>
                  {hourLabel(hour)}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="muted">
          {isAndroidApp
            ? 'The Android app sends a notification. You can always start a batch yourself.'
            : 'On the web, Photo Swiper shows a banner when a batch is due. The Android app sends a notification.'}
        </p>
        {reminderStatus !== null && <p className="error">{reminderStatus}</p>}
      </section>

      <section className="panel">
        <h2>Offline</h2>
        <label className="toggle">
          <input type="checkbox" checked={offlineMode} onChange={(e) => setOfflineMode(e.target.checked)} />
          <span>Offline mode</span>
        </label>
        <p className="muted">
          Your current batch stays on this device either way. Offline mode stops all syncing until you turn it off, and
          deletes and your place in the library are saved to send later.
        </p>
        <p className="muted">Saved on this device: {stored === null ? '…' : formatBytes(stored)}</p>
      </section>

      {source !== null && (
        <section className="panel">
          <h2>Start over</h2>
          <p className="muted">Go back to your oldest {source.itemNoun.many}. Your current batch isn't affected.</p>
          <button
            type="button"
            className="btn"
            onClick={() => void setProgress({ cursor: null, laps: 0 }).then(() => setRestarted(true))}
          >
            Start from the oldest
          </button>
          {restarted && <p className="muted">The next batch starts from your oldest {source.itemNoun.many}.</p>}
        </section>
      )}

      {source?.picker !== undefined && <SourceConnection picker={source.picker} name={source.name} />}

      <AgentConnectPanel
        appName="Photo Swiper"
        serverUrl={`${getConfig().apiUrl}/mcp`}
        openLink={isAndroidApp ? (url) => void openExternal(url) : undefined}
      />

      <section className="panel">
        <h2>Account</h2>
        <button type="button" className="btn" onClick={() => void clearLocalData().then(signOut)}>
          Sign out
        </button>
        <p>
          <a href={PRIVACY_POLICY_URL}>Privacy policy</a>
        </p>
        {analyticsBuiltIn && (
          <p>
            <ConsentSettingsButton />
          </p>
        )}
      </section>

      <DeleteAccountSection />
    </main>
  );
}
