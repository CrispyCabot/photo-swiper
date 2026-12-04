import { BatchResultSchema, ProgressSchema, SourceKeySchema } from '@ps/shared';
import type { Hono, MiddlewareHandler } from 'hono';
import type { AuthedEnv } from '../AuthedEnv.js';
import { getProgress, getStats, listProgress, putProgress, recordBatch } from '../db/progress.js';

export function registerProgressRoutes(app: Hono<AuthedEnv>, requireAuth: MiddlewareHandler): void {
  app.get('/progress', requireAuth, async (c) => {
    const sub = c.get('user').sub;
    const [sources, stats] = await Promise.all([listProgress(sub), getStats(sub)]);
    return c.json({ sources, stats });
  });

  app.get('/progress/:sourceKey', requireAuth, async (c) => {
    const sourceKey = SourceKeySchema.parse(c.req.param('sourceKey'));
    return c.json({ progress: await getProgress(c.get('user').sub, sourceKey) });
  });

  app.put('/progress/:sourceKey', requireAuth, async (c) => {
    const sourceKey = SourceKeySchema.parse(c.req.param('sourceKey'));
    const progress = ProgressSchema.parse(await c.req.json());
    return c.json({ progress: await putProgress(c.get('user').sub, sourceKey, progress) });
  });

  app.post('/progress/:sourceKey/batches', requireAuth, async (c) => {
    const sourceKey = SourceKeySchema.parse(c.req.param('sourceKey'));
    const result = BatchResultSchema.parse(await c.req.json());
    const stats = await recordBatch(c.get('user').sub, sourceKey, result);
    return c.json({ progress: result.progress, stats });
  });
}
