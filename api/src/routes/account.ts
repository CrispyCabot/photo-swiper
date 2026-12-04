import { InvokeCommand, LambdaClient } from '@aws-sdk/client-lambda';
import type { Hono, MiddlewareHandler } from 'hono';
import type { AccountDeletionResult } from '../account/AccountDeletionResult.js';
import type { AuthedEnv } from '../AuthedEnv.js';
import { ApiError } from '../errors.js';

const PROJECT = 'photo-swiper';
const NOT_DELETED =
  "Your account couldn't be deleted right now. Nothing was removed from your sign-in; try again in a few minutes.";

async function requestDeletion(sub: string): Promise<boolean> {
  const functionName = process.env.ACCOUNT_DELETION_FUNCTION;
  if (functionName === undefined || functionName === '') throw new Error('ACCOUNT_DELETION_FUNCTION is not set');
  const result = await new LambdaClient({}).send(
    new InvokeCommand({ FunctionName: functionName, Payload: JSON.stringify({ sub, requestedBy: PROJECT }) }),
  );
  if (result.FunctionError !== undefined || result.Payload === undefined) return false;
  const body = JSON.parse(new TextDecoder().decode(result.Payload)) as Partial<AccountDeletionResult>;
  if (body.deleted !== true) console.error(JSON.stringify({ msg: 'account not deleted', sub, failed: body.failed }));
  return body.deleted === true;
}

export function registerAccountRoutes(app: Hono<AuthedEnv>, requireAuth: MiddlewareHandler): void {
  app.delete('/account', requireAuth, async (c) => {
    const user = c.get('user');
    const mcpClientId = process.env.MCP_CLIENT_ID;
    if (mcpClientId !== undefined && mcpClientId !== '' && user.clientId === mcpClientId) {
      throw new ApiError(403, 'forbidden', 'Accounts can only be deleted from the app or website.');
    }
    let deleted = false;
    try {
      deleted = await requestDeletion(user.sub);
    } catch (err) {
      console.error('account deletion failed', err);
    }
    if (!deleted) return c.json({ error: { code: 'account_not_deleted', message: NOT_DELETED } }, 503);
    return c.body(null, 204);
  });
}
