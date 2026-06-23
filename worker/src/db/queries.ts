export type MoverWindow = '1d' | '5d' | '10d' | '20d';

export interface MoverRow {
  symbol: string;
  name: string;
  last_close: number;
  volume: number;
  chg_1d: number | null;
  chg_5d: number | null;
  chg_10d: number | null;
  chg_20d: number | null;
  as_of: string;
  updated_at: string;
}

export interface CandleRow {
  symbol: string;
  date: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

const WINDOW_COLUMN: Record<MoverWindow, string> = {
  '1d': 'chg_1d',
  '5d': 'chg_5d',
  '10d': 'chg_10d',
  '20d': 'chg_20d',
};

export async function upsertMovers(db: D1Database, rows: MoverRow[]): Promise<void> {
  if (!rows.length) return;
  const stmt = db.prepare(
    `INSERT INTO movers
       (symbol, name, last_close, volume, chg_1d, chg_5d, chg_10d, chg_20d, as_of, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(symbol) DO UPDATE SET
       name=excluded.name, last_close=excluded.last_close, volume=excluded.volume,
       chg_1d=excluded.chg_1d, chg_5d=excluded.chg_5d, chg_10d=excluded.chg_10d,
       chg_20d=excluded.chg_20d, as_of=excluded.as_of, updated_at=excluded.updated_at`,
  );
  await db.batch(
    rows.map((r) =>
      stmt.bind(
        r.symbol, r.name, r.last_close, r.volume,
        r.chg_1d, r.chg_5d, r.chg_10d, r.chg_20d, r.as_of, r.updated_at,
      ),
    ),
  );
}

export async function upsertCandles(db: D1Database, rows: CandleRow[]): Promise<void> {
  if (!rows.length) return;
  const stmt = db.prepare(
    `INSERT INTO candles (symbol, date, o, h, l, c, v)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(symbol, date) DO UPDATE SET
       o=excluded.o, h=excluded.h, l=excluded.l, c=excluded.c, v=excluded.v`,
  );
  await db.batch(rows.map((r) => stmt.bind(r.symbol, r.date, r.o, r.h, r.l, r.c, r.v)));
}

export async function listMovers(
  db: D1Database,
  window: MoverWindow,
  limit: number,
): Promise<MoverRow[]> {
  const col = WINDOW_COLUMN[window];
  const res = await db
    .prepare(
      `SELECT * FROM movers
       WHERE ${col} IS NOT NULL
       ORDER BY ${col} DESC
       LIMIT ?`,
    )
    .bind(limit)
    .all<MoverRow>();
  return res.results ?? [];
}

export async function listCandles(
  db: D1Database,
  symbol: string,
  limit: number,
): Promise<CandleRow[]> {
  const res = await db
    .prepare(`SELECT * FROM candles WHERE symbol = ? ORDER BY date DESC LIMIT ?`)
    .bind(symbol.toUpperCase(), limit)
    .all<CandleRow>();
  return (res.results ?? []).reverse(); // back to oldest→newest
}
