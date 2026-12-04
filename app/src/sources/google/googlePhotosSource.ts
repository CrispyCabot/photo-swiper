import { DEFAULT_GROUPING_GAP_MS, GOOGLE_SOURCE_KEY, type GoogleStatus } from '@ps/shared';
import { apiFetch } from '../../api/client.js';
import { getConfig } from '../../config.js';
import { apiToken } from '../../auth/apiToken.js';
import { isAndroidApp, openExternal } from '../../native.js';
import type { MediaVariant } from '../MediaVariant.js';
import type { PickSession } from '../PickSession.js';
import type { SourceItem } from '../SourceItem.js';
import type { SwipeSource } from '../SwipeSource.js';
import { forgetGoogleToken, googleToken } from './googleToken.js';
import type { PickedMediaItem } from './PickedMediaItem.js';
import type { PickingSession } from './PickingSession.js';

const PICKER_API = 'https://photospicker.googleapis.com/v1';
const MAX_PICK = 2000;
const SIZE: Record<MediaVariant, string> = { thumb: '=w480-h480', full: '=w2048-h2048' };

const seconds = (duration: string | undefined, fallback: number) =>
  duration === undefined ? fallback : Math.round(parseFloat(duration) * 1000);

async function pickerFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${PICKER_API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${await googleToken()}`, 'Content-Type': 'application/json' },
  });
  if (res.status === 401) forgetGoogleToken();
  if (!res.ok) throw new Error(`Google Photos answered ${res.status}`);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

function toSession(session: PickingSession): PickSession {
  return {
    id: session.id,
    pickerUri: session.pickerUri,
    pollIntervalMs: seconds(session.pollingConfig?.pollInterval, 5000),
    expiresAt: session.expireTime === undefined ? Date.now() + 60 * 60 * 1000 : Date.parse(session.expireTime),
  };
}

function toItem(picked: PickedMediaItem, sessionId: string): SourceItem {
  const video = picked.type === 'VIDEO' || picked.mediaFile.mimeType?.startsWith('video/') === true;
  const item: SourceItem = {
    id: picked.id,
    ref: picked.mediaFile.baseUrl,
    session: sessionId,
    time: Date.parse(picked.createTime),
    kind: video ? 'video' : 'photo',
  };
  const { filename, mimeType, mediaFileMetadata } = picked.mediaFile;
  if (filename !== undefined) item.title = filename;
  if (mimeType !== undefined) item.mimeType = mimeType;
  if (mediaFileMetadata?.width !== undefined) item.width = mediaFileMetadata.width;
  if (mediaFileMetadata?.height !== undefined) item.height = mediaFileMetadata.height;
  return item;
}

function mediaUrl(item: SourceItem, variant: MediaVariant): string {
  return `${item.ref}${item.kind === 'video' && variant === 'full' ? '=dv' : SIZE[variant]}`;
}

async function fetchMedia(item: SourceItem, variant: MediaVariant): Promise<Blob> {
  const url = mediaUrl(item, variant);
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${await googleToken()}` } });
    if (res.ok) return await res.blob();
    throw new Error(`Google Photos answered ${res.status}`);
  } catch (err) {
    if (!(err instanceof TypeError) || (item.kind === 'video' && variant === 'full')) throw err;
  }
  const res = await fetch(`${getConfig().apiUrl}/google/media?url=${encodeURIComponent(url)}`, {
    headers: { Authorization: `Bearer ${apiToken()}` },
  });
  if (!res.ok) throw new Error(`Media proxy answered ${res.status}`);
  return res.blob();
}

export function createGooglePhotosSource(): SwipeSource {
  return {
    key: GOOGLE_SOURCE_KEY,
    name: 'Google Photos',
    itemNoun: { one: 'photo', many: 'photos and videos' },
    groupingGapMs: DEFAULT_GROUPING_GAP_MS,
    removalNeedsNetwork: false,
    manualRemoval: { appName: 'Google Photos', url: 'https://photos.google.com/' },
    picker: {
      async connection() {
        const status = await apiFetch<GoogleStatus>('/google/status', apiToken());
        if (!status.configured) return 'notConfigured';
        return status.connected ? 'connected' : 'disconnected';
      },
      async connect() {
        const { url } = await apiFetch<{ url: string }>('/google/connect', apiToken(), { method: 'POST' });
        if (isAndroidApp) await openExternal(url);
        else window.location.assign(url);
      },
      async disconnect() {
        await apiFetch<void>('/google/connection', apiToken(), { method: 'DELETE' });
        forgetGoogleToken();
      },
      async start(maxItems) {
        const session = await pickerFetch<PickingSession>('/sessions', {
          method: 'POST',
          body: JSON.stringify({ pickingConfig: { maxItemCount: String(Math.min(MAX_PICK, maxItems)) } }),
        });
        return toSession(session);
      },
      async isDone(session) {
        return (await pickerFetch<PickingSession>(`/sessions/${session.id}`)).mediaItemsSet === true;
      },
      async items(session) {
        const items: SourceItem[] = [];
        let pageToken: string | undefined;
        do {
          const query = new URLSearchParams({ sessionId: session.id, pageSize: '100' });
          if (pageToken !== undefined) query.set('pageToken', pageToken);
          const page = await pickerFetch<{ mediaItems?: PickedMediaItem[]; nextPageToken?: string }>(`/mediaItems?${query}`);
          items.push(...(page.mediaItems ?? []).map((picked) => toItem(picked, session.id)));
          pageToken = page.nextPageToken;
        } while (pageToken !== undefined);
        return items;
      },
    },
    fetchMedia,
    async release(items) {
      const sessions = new Set(items.flatMap((item) => (item.session === undefined ? [] : [item.session])));
      await Promise.all([...sessions].map((id) => pickerFetch<void>(`/sessions/${id}`, { method: 'DELETE' }).catch(() => undefined)));
    },
  };
}
