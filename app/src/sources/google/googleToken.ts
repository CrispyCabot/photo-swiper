import type { GoogleAccessToken } from '@ps/shared';
import { apiFetch } from '../../api/client.js';
import { apiToken } from '../../auth/apiToken.js';

const MARGIN_MS = 60_000;
let cached: GoogleAccessToken | null = null;

export async function googleToken(): Promise<string> {
  if (cached === null || cached.expiresAt - MARGIN_MS < Date.now()) {
    cached = await apiFetch<GoogleAccessToken>('/google/token', apiToken(), { method: 'POST' });
  }
  return cached.accessToken;
}

export function forgetGoogleToken(): void {
  cached = null;
}
