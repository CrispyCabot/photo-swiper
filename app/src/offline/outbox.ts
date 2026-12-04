import { useEffect, useState } from 'react';
import { get, set } from 'idb-keyval';
import { stateStore } from '../batch/storage.js';
import type { OutboxEntry } from './OutboxEntry.js';

const KEY = 'outbox';
const listeners = new Set<() => void>();
let queue: Promise<unknown> = Promise.resolve();

function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export const readOutbox = async (): Promise<OutboxEntry[]> => (await get<OutboxEntry[]>(KEY, stateStore)) ?? [];

async function write(entries: OutboxEntry[]): Promise<void> {
  await set(KEY, entries, stateStore);
  for (const listener of listeners) listener();
}

export function enqueue(entry: OutboxEntry): Promise<void> {
  return serial(async () => {
    const entries = await readOutbox();
    const kept = entry.kind === 'settings' ? entries.filter((e) => e.kind !== 'settings') : entries;
    await write([...kept, entry]);
  });
}

export function dropEntry(id: string): Promise<void> {
  return serial(async () => write((await readOutbox()).filter((entry) => entry.id !== id)));
}

export function subscribeOutbox(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useOutbox(): OutboxEntry[] {
  const [entries, setEntries] = useState<OutboxEntry[]>([]);
  useEffect(() => {
    const refresh = () => void readOutbox().then(setEntries);
    refresh();
    return subscribeOutbox(refresh);
  }, []);
  return entries;
}
