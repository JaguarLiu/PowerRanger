# power-ranger-worker

US large-cap movers crawler → D1, with a small read API (Hono + Cloudflare Workers).

On a schedule it ranks the most active US stocks, fetches each one's recent
daily history, computes 1 / 5 / 10 / 20-day price change (%), and writes the
results to D1. A read API exposes the ranked movers and stored candles.

## Data sources (no API keys)

- **Ranking** — Yahoo predefined screener `most_actives` (over-fetched up to 250
  names), then filtered to large, liquid names only: market cap > US$5B and
  current-day volume > 1M shares (`MIN_MARKET_CAP` / `MIN_VOLUME` in
  `crawler/universe.ts`), keeping the top 100 that qualify. Names missing a
  market cap, or below either floor, are dropped.
- **Daily bars** — Yahoo v8 chart API (`/v8/finance/chart/<symbol>?range=2mo&interval=1d`).

> Note: the original plan used Stooq CSV for daily bars, but Stooq now serves an
> anti-bot proof-of-work challenge instead of CSV, so daily bars were switched to
> the Yahoo chart API (same provider as the ranking, still keyless).

## Develop (local D1 = production engine)

```bash
nvm use            # Node 24
npm install
npm run db:init    # apply schema.sql to local D1 (Wrangler/Miniflare SQLite)
echo 'ADMIN_TOKEN=dev-secret' > .dev.vars
npm run dev        # http://localhost:8787
```

Trigger a crawl and read results:

```bash
curl -X POST http://localhost:8787/api/admin/refresh -H "X-Admin-Token: dev-secret"
curl "http://localhost:8787/api/movers?window=1d&limit=20"
curl "http://localhost:8787/api/candles?symbol=AAPL"
```

## Endpoints

- `GET  /api/health`
- `GET  /api/movers?window=1d|5d|10d|20d&limit=50`  (sorted by that window's change, desc)
- `GET  /api/candles?symbol=AAPL&limit=40`
- `POST /api/admin/refresh`  (header `X-Admin-Token: $ADMIN_TOKEN`)

## Test

```bash
npm test          # vitest: compute / daily / universe / pipeline
npm run typecheck
```

## Deploy

```bash
npx wrangler login                           # one-time, interactive
npx wrangler d1 create power-ranger          # copy database_id into wrangler.toml
npm run db:init:remote                        # apply schema to remote D1
npx wrangler secret put ADMIN_TOKEN           # set prod admin token
npm run deploy
```

### Scheduling & free-tier batching

The crawl is split across **five weekday crons** (21:30–21:50 UTC, 5 min apart,
after the US close), each fetching 20 symbols so it stays under the **free-tier
50-subrequest cap** (1 universe + 20 daily ≈ 21). Together they cover the filtered
universe (top-100 most-active with market-cap > $5B / volume > 1M floors) in
batches of 20. `CRON_BATCH_INDEX` in `src/index.ts` maps each cron expression to
its slice and must stay in sync with `crons` in `wrangler.toml`.

To drive a single batch manually (e.g. on the free tier):

```bash
curl -XPOST "$URL/api/admin/refresh?offset=0&batch=40"   -H "X-Admin-Token: $T"
curl -XPOST "$URL/api/admin/refresh?offset=40&batch=40"  -H "X-Admin-Token: $T"
curl -XPOST "$URL/api/admin/refresh?offset=80&batch=40"  -H "X-Admin-Token: $T"
curl -XPOST "$URL/api/admin/refresh?offset=120&batch=40" -H "X-Admin-Token: $T"
curl -XPOST "$URL/api/admin/refresh?offset=160&batch=40" -H "X-Admin-Token: $T"
```

With no query params, `/api/admin/refresh` crawls the whole filtered universe in
one call (up to ~201 subrequests) — fine locally or on the **Workers Paid** plan,
but it exceeds the free-tier cap, which is exactly why the cron path is batched.
