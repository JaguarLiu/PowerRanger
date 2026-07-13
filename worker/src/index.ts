import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './env';
import {
  listCandles,
  listMissingProfiles,
  listMovers,
  upsertCandles,
  upsertMovers,
  upsertProfiles,
  type MoverWindow,
} from './db/queries';
import { run, type MoversStore } from './crawler/pipeline';
import { enrichProfiles, type ProfilesStore } from './crawler/profiles';

const WINDOWS: MoverWindow[] = ['1d', '5d', '10d', '20d'];

// Free-tier batching: the universe is split across several cron runs so each
// invocation stays under the 50-subrequest cap (1 universe + BATCH daily ≈ 41).
// Each cron expression below maps to the slice [batchIndex*BATCH, +BATCH) of the
// filtered universe (top-200 most-active, then market-cap/volume floors applied).
// Keep these expressions in sync with `crons` in wrangler.toml.
const UNIVERSE_LIMIT = 200;
const BATCH = 40;
const CRON_BATCH_INDEX: Record<string, number> = {
  '30 21 * * 1-5': 0, // positions   1–40
  '35 21 * * 1-5': 1, // positions  41–80
  '40 21 * * 1-5': 2, // positions  81–120
  '45 21 * * 1-5': 3, // positions 121–160
  '50 21 * * 1-5': 4, // positions 161–200
};

// The free plan caps a Worker at 5 cron triggers, so profile enrichment cannot
// have its own schedule; it piggybacks on the last crawl batch instead. The
// small per-run cap keeps batch-4 crawl (up to 41 fetches) + enrich inside the
// 50-subrequest budget; bootstrap/backfill goes through /api/admin/enrich.
const ENRICH_CRON = '50 21 * * 1-5';
const CRON_ENRICH_MAX = 4;

function storeFor(env: Env): MoversStore {
  return {
    upsertMovers: (rows) => upsertMovers(env.DB, rows),
    upsertCandles: (rows) => upsertCandles(env.DB, rows),
  };
}

function profilesStoreFor(env: Env): ProfilesStore {
  return {
    listMissingProfiles: () => listMissingProfiles(env.DB),
    upsertProfiles: (rows) => upsertProfiles(env.DB, rows),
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
  // Optional ?offset=&batch=&limit= to run a single slice (mirrors the cron
  // batches so a full crawl can be driven manually on the free tier). With no
  // params it crawls the whole universe in one go (fine locally / on paid).
  const num = (v: string | undefined) => (v != null && v !== '' ? Number(v) : undefined);
  const limit = num(c.req.query('limit')) ?? UNIVERSE_LIMIT;
  const offset = num(c.req.query('offset'));
  const batch = num(c.req.query('batch'));
  const summary = await run({ store: storeFor(c.env), limit, offset, batch });
  return c.json({ ok: true, summary });
});

app.post('/api/admin/enrich', async (c) => {
  const expected = c.env.ADMIN_TOKEN;
  if (!expected || c.req.header('X-Admin-Token') !== expected) {
    return c.json({ error: 'unauthorized' }, 401);
  }
  // Optional ?max= to override how many missing profiles this call fills
  // (bootstrap: call repeatedly until summary.missing reaches 0).
  const raw = c.req.query('max');
  const max = raw != null && raw !== '' ? Number(raw) : undefined;
  const summary = await enrichProfiles({ store: profilesStoreFor(c.env), maxProfiles: max });
  return c.json({ ok: true, summary });
});

export default {
  fetch: app.fetch,
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    const batchIndex = CRON_BATCH_INDEX[event.cron] ?? 0;
    const crawl = run({
      store: storeFor(env),
      limit: UNIVERSE_LIMIT,
      offset: batchIndex * BATCH,
      batch: BATCH,
    });
    ctx.waitUntil(
      event.cron === ENRICH_CRON
        ? crawl.then(() =>
            enrichProfiles({ store: profilesStoreFor(env), maxProfiles: CRON_ENRICH_MAX }),
          )
        : crawl,
    );
  },
};
