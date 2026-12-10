import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { AuthedEnv } from './AuthedEnv.js';
import { cognitoVerifier, createAuthMiddleware } from './auth.js';
import { errorHandler, notFound } from './errors.js';
import { registerGoogleRoutes } from './google/routes.js';
import { registerOAuthRoutes } from './mcp/oauth.js';
import { registerMcpRoutes } from './mcp/routes.js';
import { registerAccountRoutes } from './routes/account.js';
import { registerProgressRoutes } from './routes/progress.js';
import { registerSettingsRoutes } from './routes/settings.js';
import { requestBodyLimit } from './requestBodyLimit.js';

export const ANDROID_APP_ORIGIN = 'https://localhost';

export function createApp(): Hono<AuthedEnv> {
  const app = new Hono<AuthedEnv>();

  app.use(
    '*',
    cors({
      origin: (origin) => (origin === ANDROID_APP_ORIGIN ? origin : (process.env.WEB_ORIGIN ?? origin)),
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Authorization', 'Content-Type'],
    }),
  );
  app.use('*', requestBodyLimit);

  app.get('/health', (c) => c.json({ status: 'ok' }));

  const verify = cognitoVerifier();
  const requireAuth = createAuthMiddleware(verify);

  registerSettingsRoutes(app, requireAuth);
  registerProgressRoutes(app, requireAuth);
  registerAccountRoutes(app, requireAuth);
  registerGoogleRoutes(app, requireAuth);
  registerOAuthRoutes(app);
  registerMcpRoutes(app, verify, (request) => app.fetch(request));

  app.notFound(notFound);
  app.onError(errorHandler);
  return app;
}
