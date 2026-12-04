import type { GoogleStatus } from '@ps/shared';
import type { Hono, MiddlewareHandler } from 'hono';
import type { AuthedEnv } from '../AuthedEnv.js';
import { ApiError } from '../errors.js';
import { googleClient } from './client.js';
import { accessToken, authorizationUrl, completeConnection, consumeState, deleteConnection, getConnection } from './connection.js';

const MEDIA_HOST = /(^|\.)googleusercontent\.com$/;
const MAX_PROXY_BYTES = 5_500_000;

function webRedirect(status: 'connected' | 'failed'): string {
  return `${process.env.WEB_ORIGIN ?? ''}/google/connected?status=${status}`;
}

export function registerGoogleRoutes(app: Hono<AuthedEnv>, requireAuth: MiddlewareHandler): void {
  app.get('/google/status', requireAuth, async (c) => {
    const [client, connection] = await Promise.all([googleClient(), getConnection(c.get('user').sub)]);
    const status: GoogleStatus = { configured: client !== null, connected: connection !== null };
    return c.json(status);
  });

  app.post('/google/connect', requireAuth, async (c) => {
    const url = await authorizationUrl(c.get('user').sub);
    if (url === null) throw new ApiError(409, 'google_not_configured', 'Google Photos is not set up yet.');
    return c.json({ url });
  });

  app.get('/google/callback', async (c) => {
    const state = c.req.query('state');
    const code = c.req.query('code');
    const sub = state === undefined ? null : await consumeState(state);
    if (sub === null || code === undefined) return c.redirect(webRedirect('failed'));
    try {
      await completeConnection(sub, code);
      return c.redirect(webRedirect('connected'));
    } catch (err) {
      console.error(JSON.stringify({ msg: 'google connect failed', sub, error: String(err) }));
      return c.redirect(webRedirect('failed'));
    }
  });

  app.post('/google/token', requireAuth, async (c) => c.json(await accessToken(c.get('user').sub)));

  app.delete('/google/connection', requireAuth, async (c) => {
    await deleteConnection(c.get('user').sub);
    return c.body(null, 204);
  });

  app.get('/google/media', requireAuth, async (c) => {
    const target = new URL(c.req.query('url') ?? 'invalid:');
    if (target.protocol !== 'https:' || !MEDIA_HOST.test(target.hostname)) {
      throw new ApiError(400, 'invalid_media_url', 'That media link is not from Google Photos.');
    }
    const token = await accessToken(c.get('user').sub);
    const res = await fetch(target, { headers: { Authorization: `Bearer ${token.accessToken}` } });
    if (!res.ok) throw new ApiError(res.status === 403 || res.status === 404 ? 404 : 500, 'media_unavailable', 'That item is no longer available.');
    const body = await res.arrayBuffer();
    if (body.byteLength > MAX_PROXY_BYTES) throw new ApiError(413, 'media_too_large', 'That item is too large to load this way.');
    return c.body(body, 200, { 'Content-Type': res.headers.get('Content-Type') ?? 'application/octet-stream', 'Cache-Control': 'private, no-store' });
  });
}
