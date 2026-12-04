import { DEFAULT_SETTINGS, SettingsSchema, type Settings } from '@ps/shared';
import { get, set } from 'idb-keyval';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fetchSettings } from '../api/queries.js';
import { useAuth } from '../auth/AuthProvider.js';
import { stateStore } from '../batch/storage.js';
import { useNetwork } from '../offline/network.js';
import { enqueue, readOutbox } from '../offline/outbox.js';
import { scheduleReminder } from '../reminders/reminders.js';
import type { SettingsContextValue } from './SettingsContextValue.js';

const KEY = 'settings';
const SettingsContext = createContext<SettingsContextValue | null>(null);

const REMINDER_MESSAGES: Record<string, string | null> = {
  scheduled: null,
  off: null,
  unsupported: null,
  denied: 'Notifications are blocked for Photo Swiper, so reminders are off. Allow them in Android settings.',
};

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { accessToken } = useAuth();
  const { usable } = useNetwork();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);

  useEffect(() => {
    void get<unknown>(KEY, stateStore).then((stored) => {
      const parsed = SettingsSchema.safeParse(stored);
      if (parsed.success) setSettings(parsed.data);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (accessToken === null || !usable || !loaded) return;
    let cancelled = false;
    void (async () => {
      if ((await readOutbox()).some((entry) => entry.kind === 'settings')) return;
      const remote = await fetchSettings(accessToken).catch(() => null);
      if (remote === null || cancelled) return;
      setSettings(remote);
      await set(KEY, remote, stateStore);
    })();
    return () => {
      cancelled = true;
    };
  }, [accessToken, usable, loaded]);

  useEffect(() => {
    if (!loaded) return;
    void scheduleReminder(settings)
      .then((status) => setReminderStatus(REMINDER_MESSAGES[status] ?? null))
      .catch(() => setReminderStatus("Reminders couldn't be scheduled on this device."));
  }, [loaded, settings]);

  const save = useCallback(async (next: Settings) => {
    setSettings(next);
    await set(KEY, next, stateStore);
    await enqueue({ kind: 'settings', id: crypto.randomUUID(), settings: next });
  }, []);

  const value = useMemo(() => ({ settings, loaded, save, reminderStatus }), [settings, loaded, save, reminderStatus]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (value === null) throw new Error('useSettings needs a SettingsProvider');
  return value;
}
