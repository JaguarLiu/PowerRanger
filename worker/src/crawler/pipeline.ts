import { changes } from './compute';
import { fetchDaily, type DailyBar } from './daily';
import { fetchTopActive, type UniverseItem } from './universe';
import type { CandleRow, MoverRow } from '../db/queries';

export interface MoversStore {
  upsertMovers(rows: MoverRow[]): Promise<void>;
  upsertCandles(rows: CandleRow[]): Promise<void>;
}

export interface RunDeps {
  store: MoversStore;
  fetchImpl?: typeof fetch;
  universe?: typeof fetchTopActive;
  daily?: typeof fetchDaily;
  /** Size of the ranked universe to fetch (Yahoo most_actives count). Default 100. */
  limit?: number;
  /** Start index into the ranked universe for this run (pagination). Default 0. */
  offset?: number;
  /** How many symbols to process this run, starting at `offset`. Default: to the end. */
  batch?: number;
  concurrency?: number;
  keepBars?: number;
  now?: () => Date;
}

export interface RunSummary {
  requested: number;
  succeeded: number;
  failed: number;
}

export async function mapPool<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) break;
      results[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

interface SymbolResult {
  mover: MoverRow | null;
  candles: CandleRow[];
  ok: boolean;
}

export async function run(deps: RunDeps): Promise<RunSummary> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const universeFn = deps.universe ?? fetchTopActive;
  const dailyFn = deps.daily ?? fetchDaily;
  const limit = deps.limit ?? 100;
  const concurrency = deps.concurrency ?? 6;
  const keepBars = deps.keepBars ?? 40;
  const updatedAt = (deps.now ? deps.now() : new Date()).toISOString();

  const offset = deps.offset ?? 0;
  const ranked: UniverseItem[] = await universeFn(limit, fetchImpl);
  // Process only this run's slice so each invocation stays within the
  // platform subrequest budget (1 universe fetch + `batch` daily fetches).
  const universe = deps.batch != null ? ranked.slice(offset, offset + deps.batch) : ranked.slice(offset);

  const results = await mapPool(universe, concurrency, async (item): Promise<SymbolResult> => {
    try {
      const allBars: DailyBar[] = await dailyFn(item.symbol, fetchImpl);
      if (!allBars.length) return { mover: null, candles: [], ok: false };
      const last = allBars[allBars.length - 1];
      const ch = changes(allBars.map((b) => b.c));
      const sym = item.symbol.toUpperCase();
      const mover: MoverRow = {
        symbol: sym,
        name: item.name,
        last_close: last.c,
        volume: item.volume,
        chg_1d: ch.chg_1d,
        chg_5d: ch.chg_5d,
        chg_10d: ch.chg_10d,
        chg_20d: ch.chg_20d,
        as_of: last.date,
        updated_at: updatedAt,
      };
      const candles: CandleRow[] = allBars.slice(-keepBars).map((b) => ({ symbol: sym, ...b }));
      return { mover, candles, ok: true };
    } catch {
      return { mover: null, candles: [], ok: false };
    }
  });

  const movers = results
    .filter((r): r is SymbolResult & { mover: MoverRow } => r.mover !== null)
    .map((r) => r.mover);
  const candles = results.flatMap((r) => r.candles);

  await deps.store.upsertMovers(movers);
  await deps.store.upsertCandles(candles);

  const succeeded = results.filter((r) => r.ok).length;
  return { requested: universe.length, succeeded, failed: universe.length - succeeded };
}
