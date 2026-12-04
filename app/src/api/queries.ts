import type { BatchResult, Progress, Settings, Stats } from '@ps/shared';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider.js';
import { useNetwork } from '../offline/network.js';
import { apiFetch, json } from './client.js';

export const queryKeys = { progress: ['progress'] as const };

export interface ProgressOverview {
  sources: Record<string, Progress & { updatedAt: string | null }>;
  stats: Stats;
}

export function useProgressOverview() {
  const { accessToken } = useAuth();
  const { usable } = useNetwork();
  return useQuery({
    queryKey: queryKeys.progress,
    enabled: accessToken !== null && usable,
    queryFn: () => apiFetch<ProgressOverview>('/progress', accessToken),
  });
}

export const fetchSettings = async (token: string) => (await apiFetch<{ settings: Settings }>('/settings', token)).settings;

export const putSettings = (token: string, settings: Settings) => apiFetch<unknown>('/settings', token, json('PUT', settings));

export const postBatchResult = (token: string, sourceKey: string, result: BatchResult) =>
  apiFetch<unknown>(`/progress/${encodeURIComponent(sourceKey)}/batches`, token, json('POST', result));

export const putProgress = (token: string, sourceKey: string, progress: Progress) =>
  apiFetch<unknown>(`/progress/${encodeURIComponent(sourceKey)}`, token, json('PUT', progress));
