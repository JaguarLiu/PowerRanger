import { describe, it, expect, vi } from 'vitest';
import { run, type MoversStore } from '../src/crawler/pipeline';
import type { UniverseItem } from '../src/crawler/universe';
import type { DailyBar } from '../src/crawler/daily';

function bars(n: number, start = 100): DailyBar[] {
  return Array.from({ length: n }, (_, i) => ({
    date: `2024-01-${String(i + 1).padStart(2, '0')}`,
    o: start + i, h: start + i, l: start + i, c: start + i, v: 1000 + i,
  }));
}

describe('pipeline.run', () => {
  it('fetches each universe symbol, computes movers, and upserts', async () => {
    const universe = vi.fn(async (): Promise<UniverseItem[]> => [
      { symbol: 'AAPL', name: 'Apple Inc.', volume: 5 },
      { symbol: 'TSLA', name: 'Tesla, Inc.', volume: 9 },
    ]);
    const daily = vi.fn(async (sym: string) => (sym === 'AAPL' ? bars(25) : bars(25, 200)));

    const moverRows: unknown[] = [];
    const candleRows: unknown[] = [];
    const store: MoversStore = {
      upsertMovers: async (r) => { moverRows.push(...r); },
      upsertCandles: async (r) => { candleRows.push(...r); },
    };

    const summary = await run({
      store,
      universe: universe as never,
      daily: daily as never,
      limit: 2,
      keepBars: 40,
      now: () => new Date('2024-02-01T00:00:00Z'),
    });

    expect(summary).toEqual({ requested: 2, succeeded: 2, failed: 0 });
    expect(moverRows).toHaveLength(2);
    const aapl = moverRows.find((r) => (r as { symbol: string }).symbol === 'AAPL') as Record<string, unknown>;
    expect(aapl.last_close).toBe(124); // bars(25) last close = 100+24
    expect(aapl.as_of).toBe('2024-01-25');
    expect(aapl.updated_at).toBe('2024-02-01T00:00:00.000Z');
    expect(candleRows.length).toBeGreaterThan(0);
  });

  it('isolates per-symbol failures and counts them', async () => {
    const universe = vi.fn(async (): Promise<UniverseItem[]> => [
      { symbol: 'OK', name: 'Okay', volume: 1 },
      { symbol: 'BAD', name: 'Bad', volume: 1 },
    ]);
    const daily = vi.fn(async (sym: string) => {
      if (sym === 'BAD') throw new Error('network');
      return bars(25);
    });
    const store: MoversStore = { upsertMovers: vi.fn(async () => {}), upsertCandles: vi.fn(async () => {}) };

    const summary = await run({ store, universe: universe as never, daily: daily as never, limit: 2 });
    expect(summary).toEqual({ requested: 2, succeeded: 1, failed: 1 });
  });

  it('processes only the offset/batch slice of the ranked universe', async () => {
    const ranked = ['A', 'B', 'C', 'D', 'E'].map((s) => ({ symbol: s, name: s, volume: 1 }));
    const universe = vi.fn(async () => ranked);
    const seen: string[] = [];
    const daily = vi.fn(async (sym: string) => {
      seen.push(sym);
      return bars(25);
    });
    const store: MoversStore = { upsertMovers: vi.fn(async () => {}), upsertCandles: vi.fn(async () => {}) };

    const summary = await run({
      store,
      universe: universe as never,
      daily: daily as never,
      limit: 5,
      offset: 2,
      batch: 2,
    });

    expect(seen.sort()).toEqual(['C', 'D']); // items at index 2 and 3 only
    expect(summary).toEqual({ requested: 2, succeeded: 2, failed: 0 });
  });

  it('skips symbols with no bars without failing the run', async () => {
    const universe = vi.fn(async (): Promise<UniverseItem[]> => [{ symbol: 'EMPTY', name: 'E', volume: 1 }]);
    const daily = vi.fn(async () => [] as DailyBar[]);
    const store: MoversStore = { upsertMovers: vi.fn(async () => {}), upsertCandles: vi.fn(async () => {}) };

    const summary = await run({ store, universe: universe as never, daily: daily as never, limit: 1 });
    expect(summary).toEqual({ requested: 1, succeeded: 0, failed: 1 });
  });
});
