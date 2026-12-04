import type { Progress } from '@ps/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../auth/AuthProvider.js';
import { keepOnly } from '../cache/mediaCache.js';
import { useNetwork } from '../offline/network.js';
import { enqueue, subscribeOutbox } from '../offline/outbox.js';
import { findSource, listSources } from '../sources/registry.js';
import type { ActiveBatch } from './ActiveBatch.js';
import type { BatchContextValue } from './BatchContextValue.js';
import type { LocalProgress } from './LocalProgress.js';
import { clearBatch, freshProgress, loadBatch, loadProgress, saveBatch, saveProgress } from './storage.js';

const SOURCE_KEY = 'ps-source';
const BatchContext = createContext<BatchContextValue | null>(null);

export function BatchProvider({ children }: { children: ReactNode }) {
  const { accessToken } = useAuth();
  const { usable } = useNetwork();
  const sources = listSources();
  const [sourceKey, setSourceKey] = useState(() => localStorage.getItem(SOURCE_KEY) ?? sources[0]?.key ?? '');
  const source = findSource(sourceKey) ?? sources[0] ?? null;
  const [batch, setBatchState] = useState<ActiveBatch | null>(null);
  const [progress, setProgressState] = useState<LocalProgress>(freshProgress);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (source === null) {
      setLoading(false);
      return;
    }
    const [stored, local] = await Promise.all([loadBatch(source.key), loadProgress(source.key)]);
    setBatchState(stored ?? null);
    setProgressState(local ?? freshProgress());
    setLoading(false);
  }, [source]);

  useEffect(() => {
    setLoading(true);
    void reload();
    return subscribeOutbox(() => void reload());
  }, [reload]);

  useEffect(() => {
    if (source === null || accessToken === null || !usable || loading || batch !== null) return;
    void apiFetch<{ progress: Progress & { updatedAt: string | null } }>(`/progress/${encodeURIComponent(source.key)}`, accessToken)
      .then(async ({ progress: remote }) => {
        const remoteAt = remote.updatedAt ?? new Date(0).toISOString();
        if (remoteAt <= progress.updatedAt) return;
        const next = { cursor: remote.cursor, laps: remote.laps, updatedAt: remoteAt };
        await saveProgress(source.key, next);
        setProgressState(next);
      })
      .catch(() => undefined);
  }, [source, accessToken, usable, loading, batch, progress.updatedAt]);

  const selectSource = useCallback((key: string) => {
    localStorage.setItem(SOURCE_KEY, key);
    setSourceKey(key);
  }, []);

  const setBatch = useCallback(
    (next: ActiveBatch | null) => {
      setBatchState(next);
      if (source === null) return;
      if (next === null) void clearBatch(source.key).then(() => keepOnly(source.key, []));
      else void saveBatch(next);
    },
    [source],
  );

  const setProgress = useCallback(
    async (next: Progress) => {
      if (source === null) return;
      const local = { ...next, updatedAt: new Date().toISOString() };
      setProgressState(local);
      await saveProgress(source.key, local);
      await enqueue({ kind: 'progress', id: crypto.randomUUID(), sourceKey: source.key, progress: next });
    },
    [source],
  );

  const value = useMemo(
    () => ({ sources, source, selectSource, batch, progress, loading, setBatch, setProgress }),
    [sources, source, selectSource, batch, progress, loading, setBatch, setProgress],
  );
  return <BatchContext.Provider value={value}>{children}</BatchContext.Provider>;
}

export function useBatch(): BatchContextValue {
  const value = useContext(BatchContext);
  if (value === null) throw new Error('useBatch needs a BatchProvider');
  return value;
}
