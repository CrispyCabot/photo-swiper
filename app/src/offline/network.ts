import { useSyncExternalStore } from 'react';

const OFFLINE_MODE_KEY = 'ps-offline-mode';
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

window.addEventListener('online', notify);
window.addEventListener('offline', notify);

export function isOfflineMode(): boolean {
  return localStorage.getItem(OFFLINE_MODE_KEY) === '1';
}

export function setOfflineMode(on: boolean): void {
  if (on) localStorage.setItem(OFFLINE_MODE_KEY, '1');
  else localStorage.removeItem(OFFLINE_MODE_KEY);
  notify();
}

export function canUseNetwork(): boolean {
  return navigator.onLine && !isOfflineMode();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useNetwork(): { online: boolean; offlineMode: boolean; usable: boolean } {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  const offlineMode = useSyncExternalStore(subscribe, isOfflineMode);
  return { online, offlineMode, usable: online && !offlineMode };
}
