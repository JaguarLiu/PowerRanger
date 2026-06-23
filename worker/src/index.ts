import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './env';
import { listCandles, listMovers, upsertCandles, upsertMovers, type MoverWindow } from './db/queries';
import { run, type MoversStore } from './crawler/pipeline';

const WINDOWS: MoverWindow[] = ['1d', '5d', '10d', '20d'];

function storeFor(env: Env): MoversStore {
  return {
    upsertMovers: (rows) => upsertMovers(env.DB, rows),
    upsertCandles: (rows) => upsertCandles(env.DB, rows),
  };
}

const app = new Hono<{ Bindings: Env }>();

app.use('/api/*', cors());

app.get('/api/health', (c) => c.json({ ok: true }));

app.get('/api/movers', async (c) => {
  const w = c.req.query('window') ?? '1d';
  const window: MoverWindow = (WINDOWS as string[]).includes(w) ? (w as MoverWindow) : '1d';
  const limit = Math.min(Math.max(parseInt(c.req.query('limit') ?? '50', 10) || 50, 1), 100);
  const rows = await listMovers(c.env.DB, window, limit);
  return c.json({ window, limit, count: rows.length, movers: rows });
});

app.get('/api/candles', async (c) => {
  const symbol = c.req.query('symbol');
  if (!symbol) return c.json({ error: 'symbol is required' }, 400);
  const limit = Math.min(Math.max(parseInt(c.req.query('limit') ?? '40', 10) || 40, 1), 200);
  const rows = await listCandles(c.env.DB, symbol, limit);
  return c.json({ symbol: symbol.toUpperCase(), count: rows.length, candles: rows });
});

app.post('/api/admin/refresh', async (c) => {
  const expected = c.env.ADMIN_TOKEN;
  if (!expected || c.req.header('X-Admin-Token') !== expected) {
    return c.json({ error: 'unauthorized' }, 401);
  }
  const summary = await run({ store: storeFor(c.env) });
  return c.json({ ok: true, summary });
});

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(run({ store: storeFor(env) }));
  },
};
