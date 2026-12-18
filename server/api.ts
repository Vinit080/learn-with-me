import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { backupPayloadSchema } from '../src/services/backup/schema';

const input = z.object({
  revision: z.number().int().min(0).max(2147483646),
  snapshot: backupPayloadSchema,
}).strict();

export function createApi(
  verify: (token: string) => Promise<string | undefined>,
  query: (sql: string, values: unknown[]) => Promise<{ rows: { revision: number; snapshot?: unknown }[] }>,
) {
  const app = new Hono<{ Variables: { owner: string } }>();
  app.use('*', cors({
    origin: ['http://127.0.0.1:5173', 'http://localhost:5173', 'http://127.0.0.1:4173', 'https://vinit080.github.io'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Ascend-Account'],
    allowMethods: ['GET', 'PUT', 'OPTIONS'],
  }));
  app.use('*', async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    const token = c.req.header('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return c.body(null, 401);
    const owner = await verify(token).catch(() => undefined);
    // Also reject a stale tab if another account has since signed in.
    if (!owner || owner !== c.req.header('X-Ascend-Account')) return c.body(null, 401);
    c.set('owner', owner);
    await next();
  });
  app.get('/workspace', async c => {
    const known = Number(c.req.query('since') ?? -1);
    if (!Number.isSafeInteger(known)) return c.body(null, 400);
    const { rows } = await query(
      'SELECT revision, CASE WHEN revision::bigint <> $2 THEN snapshot END AS snapshot FROM ascend.workspaces WHERE owner_id = $1',
      [c.get('owner'), known],
    );
    return c.json(rows[0] ?? { revision: 0, snapshot: null });
  });
  app.put('/workspace', bodyLimit({ maxSize: 8 * 1024 * 1024 }), async c => {
    const body = input.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.body(null, 400);
    const { revision, snapshot } = body.data;
    const values = [c.get('owner'), JSON.stringify(snapshot)];
    // A device can never write over a newer revision, even on simultaneous first login.
    const { rows } = revision === 0
      ? await query('INSERT INTO ascend.workspaces (owner_id, snapshot, revision) VALUES ($1, $2, 1) ON CONFLICT DO NOTHING RETURNING revision', values)
      : await query('UPDATE ascend.workspaces SET snapshot = $2, revision = revision + 1, updated_at = now() WHERE owner_id = $1 AND revision = $3 RETURNING revision', [...values, revision]);
    if (!rows[0]) return c.body(null, 409);
    return c.json({ revision: rows[0].revision });
  });
  app.onError(() => new Response('Workspace unavailable', { status: 503 }));
  return app;
}
