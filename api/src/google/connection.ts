import { DeleteCommand, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { GOOGLE_CONNECTION, GOOGLE_PICKER_SCOPE, oauthStatePk, userPk, type GoogleAccessToken } from '@ps/shared';
import { docClient, tableName } from '../db/client.js';
import { ApiError } from '../errors.js';
import { googleClient, redirectUri } from './client.js';
import type { GoogleConnection } from './GoogleConnection.js';
import type { TokenResponse } from './TokenResponse.js';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
const STATE_TTL_SECONDS = 15 * 60;
const REFRESH_MARGIN_MS = 2 * 60 * 1000;

const connectionKey = (sub: string) => ({ PK: userPk(sub), SK: GOOGLE_CONNECTION });

async function requestToken(params: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch(TOKEN_URL, { method: 'POST', body: new URLSearchParams(params) });
  if (!res.ok) {
    console.error(JSON.stringify({ msg: 'google token request failed', status: res.status, body: await res.text() }));
    throw new ApiError(res.status === 400 ? 409 : 500, 'google_token_failed', 'Google Photos needs to be connected again.');
  }
  return (await res.json()) as TokenResponse;
}

export async function createState(sub: string): Promise<string> {
  const state = crypto.randomUUID();
  await docClient().send(
    new PutCommand({
      TableName: tableName(),
      Item: { PK: oauthStatePk(state), SK: 'STATE', sub, ttl: Math.floor(Date.now() / 1000) + STATE_TTL_SECONDS },
    }),
  );
  return state;
}

export async function consumeState(state: string): Promise<string | null> {
  const result = await docClient().send(
    new DeleteCommand({ TableName: tableName(), Key: { PK: oauthStatePk(state), SK: 'STATE' }, ReturnValues: 'ALL_OLD' }),
  );
  const item = result.Attributes;
  if (item === undefined || typeof item.sub !== 'string' || Number(item.ttl) * 1000 < Date.now()) return null;
  return item.sub;
}

export async function authorizationUrl(sub: string): Promise<string | null> {
  const client = await googleClient();
  if (client === null) return null;
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: client.clientId,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: GOOGLE_PICKER_SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    state: await createState(sub),
  }).toString();
  return url.toString();
}

export async function completeConnection(sub: string, code: string): Promise<void> {
  const client = await googleClient();
  if (client === null) throw new ApiError(500, 'google_not_configured', 'Google Photos is not set up yet.');
  const token = await requestToken({
    code,
    client_id: client.clientId,
    client_secret: client.clientSecret,
    redirect_uri: redirectUri(),
    grant_type: 'authorization_code',
  });
  if (token.refresh_token === undefined) throw new ApiError(409, 'google_no_refresh_token', 'Google did not allow offline access.');
  const connection: GoogleConnection = {
    refreshToken: token.refresh_token,
    accessToken: token.access_token,
    expiresAt: Date.now() + token.expires_in * 1000,
    connectedAt: new Date().toISOString(),
  };
  await docClient().send(new PutCommand({ TableName: tableName(), Item: { ...connectionKey(sub), ...connection } }));
}

export async function getConnection(sub: string): Promise<GoogleConnection | null> {
  const result = await docClient().send(new GetCommand({ TableName: tableName(), Key: connectionKey(sub) }));
  return (result.Item as GoogleConnection | undefined) ?? null;
}

export async function accessToken(sub: string): Promise<GoogleAccessToken> {
  const connection = await getConnection(sub);
  if (connection === null) throw new ApiError(409, 'google_not_connected', 'Connect Google Photos first.');
  if (connection.expiresAt - REFRESH_MARGIN_MS > Date.now()) {
    return { accessToken: connection.accessToken, expiresAt: connection.expiresAt };
  }
  const client = await googleClient();
  if (client === null) throw new ApiError(500, 'google_not_configured', 'Google Photos is not set up yet.');
  const token = await requestToken({
    refresh_token: connection.refreshToken,
    client_id: client.clientId,
    client_secret: client.clientSecret,
    grant_type: 'refresh_token',
  }).catch(async (err: unknown) => {
    if (err instanceof ApiError && err.status === 409) await deleteConnection(sub, false);
    throw err;
  });
  const expiresAt = Date.now() + token.expires_in * 1000;
  await docClient().send(
    new PutCommand({
      TableName: tableName(),
      Item: { ...connectionKey(sub), ...connection, accessToken: token.access_token, expiresAt },
    }),
  );
  return { accessToken: token.access_token, expiresAt };
}

export async function deleteConnection(sub: string, revoke = true): Promise<void> {
  const connection = revoke ? await getConnection(sub) : null;
  if (connection !== null) {
    await fetch(REVOKE_URL, { method: 'POST', body: new URLSearchParams({ token: connection.refreshToken }) }).catch(() => undefined);
  }
  await docClient().send(new DeleteCommand({ TableName: tableName(), Key: connectionKey(sub) }));
}
