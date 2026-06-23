# power-ranger-worker

US Top-100-by-volume movers crawler → D1, with a small read API (Hono + Cloudflare Workers).

On a schedule it ranks the most active US stocks, fetches each one's recent
daily history, computes 1 / 5 / 10 / 20-day price change (%), and writes the
results to D1. A read API exposes the ranked movers and stored candles.

## Data sources (no API keys)

- **Ranking** — Yahoo predefined screener `most_actives` (top-100 by volume).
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

Cron (`30 21 * * 1-5` UTC, after the US close) runs the crawl automatically.
Requires the Workers Paid plan (D1 + ~101 subrequests per run).
