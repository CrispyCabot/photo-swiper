import { deleteUserRecords } from '../db/account.js';
import { deleteConnection } from '../google/connection.js';
import type { PurgeRequest } from './PurgeRequest.js';
import type { PurgeSummary } from './PurgeSummary.js';

const SUB_PATTERN = /^[0-9a-f-]{36}$/i;

export async function handler(event: PurgeRequest): Promise<PurgeSummary> {
  if (typeof event.sub !== 'string' || !SUB_PATTERN.test(event.sub)) throw new Error('sub must be a Cognito user sub');
  await deleteConnection(event.sub).catch((err: unknown) => console.error(JSON.stringify({ msg: 'google revoke failed', error: String(err) })));
  const summary: PurgeSummary = { userRecords: await deleteUserRecords(event.sub) };
  console.log(JSON.stringify({ msg: 'account purged', sub: event.sub, ...summary }));
  return summary;
}
