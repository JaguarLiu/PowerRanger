import { describe, it, expect, vi } from 'vitest';
import {
  fetchTopActive,
  FALLBACK_UNIVERSE,
  MIN_MARKET_CAP,
  MIN_VOLUME,
} from '../src/crawler/universe';

const BIG = 6_000_000_000; // > MIN_MARKET_CAP
const ENOUGH = 50_000_000; // > MIN_VOLUME

const yahooBody = {
  finance: {
    result: [
      {
        quotes: [
          { symbol: 'AAPL', shortName: 'Apple Inc.', regularMarketVolume: ENOUGH, marketCap: BIG },
          { symbol: 'TSLA', longName: 'Tesla, Inc.', regularMarketVolume: 90000000, marketCap: BIG },
        ],
      },
    ],
  },
};

describe('selection criteria', () => {
  it('requires volume > 1M shares and market cap > $5B', () => {
    expect(MIN_VOLUME).toBe(1_000_000);
    expect(MIN_MARKET_CAP).toBe(5_000_000_000);
  });
});

describe('fetchTopActive', () => {
  it('maps qualifying Yahoo most_actives quotes to UniverseItem and honors limit', async () => {
    const fetchImpl = vi.fn(
      async (_url: string) => new Response(JSON.stringify(yahooBody), { status: 200 }),
    );
    const items = await fetchTopActive(2, fetchImpl as unknown as typeof fetch);
    const url = fetchImpl.mock.calls[0][0] as string;
    expect(url).toContain('most_actives');
    // Over-fetches (limit × 3) so filtering can still yield `limit` qualifying names.
    expect(url).toContain('count=6');
    expect(items).toEqual([
      { symbol: 'AAPL', name: 'Apple Inc.', volume: ENOUGH, marketCap: BIG },
      { symbol: 'TSLA', name: 'Tesla, Inc.', volume: 90000000, marketCap: BIG },
    ]);
  });

  it('drops quotes with market cap at or below the floor', async () => {
    const body = {
      finance: {
        result: [
          {
            quotes: [
              { symbol: 'BIG', shortName: 'Big', regularMarketVolume: ENOUGH, marketCap: BIG },
              { symbol: 'SMALL', shortName: 'Small', regularMarketVolume: ENOUGH, marketCap: MIN_MARKET_CAP },
            ],
          },
        ],
      },
    };
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
    const items = await fetchTopActive(10, fetchImpl as unknown as typeof fetch);
    expect(items.map((i) => i.symbol)).toEqual(['BIG']);
  });

  it('drops quotes with volume at or below the floor', async () => {
    const body = {
      finance: {
        result: [
          {
            quotes: [
              { symbol: 'LIQUID', shortName: 'Liquid', regularMarketVolume: ENOUGH, marketCap: BIG },
              { symbol: 'THIN', shortName: 'Thin', regularMarketVolume: MIN_VOLUME, marketCap: BIG },
            ],
          },
        ],
      },
    };
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
    const items = await fetchTopActive(10, fetchImpl as unknown as typeof fetch);
    expect(items.map((i) => i.symbol)).toEqual(['LIQUID']);
  });

  it('drops quotes missing a market cap (criteria unverifiable)', async () => {
    const body = {
      finance: {
        result: [
          {
            quotes: [
              { symbol: 'KNOWN', shortName: 'Known', regularMarketVolume: ENOUGH, marketCap: BIG },
              { symbol: 'UNKNOWN', shortName: 'Unknown', regularMarketVolume: ENOUGH },
            ],
          },
        ],
      },
    };
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
    const items = await fetchTopActive(10, fetchImpl as unknown as typeof fetch);
    expect(items.map((i) => i.symbol)).toEqual(['KNOWN']);
  });

  it('caps the screener request at 250 (Yahoo max)', async () => {
    const fetchImpl = vi.fn(
      async (_url: string) => new Response(JSON.stringify(yahooBody), { status: 200 }),
    );
    await fetchTopActive(100, fetchImpl as unknown as typeof fetch);
    const url = fetchImpl.mock.calls[0][0] as string;
    expect(url).toContain('count=250');
  });

  it('returns at most `limit` items after filtering', async () => {
    const quotes = Array.from({ length: 5 }, (_, i) => ({
      symbol: `SYM${i}`,
      shortName: `Sym ${i}`,
      regularMarketVolume: ENOUGH,
      marketCap: BIG,
    }));
    const body = { finance: { result: [{ quotes }] } };
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
    const items = await fetchTopActive(3, fetchImpl as unknown as typeof fetch);
    expect(items.map((i) => i.symbol)).toEqual(['SYM0', 'SYM1', 'SYM2']);
  });

  it('falls back to FALLBACK_UNIVERSE on a non-200 response', async () => {
    const fetchImpl = vi.fn(async () => new Response('', { status: 429 }));
    const items = await fetchTopActive(3, fetchImpl as unknown as typeof fetch);
    expect(items).toEqual(FALLBACK_UNIVERSE.slice(0, 3));
  });

  it('falls back when the payload has no quotes', async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ finance: { result: [] } }), { status: 200 }),
    );
    const items = await fetchTopActive(5, fetchImpl as unknown as typeof fetch);
    expect(items).toEqual(FALLBACK_UNIVERSE.slice(0, 5));
  });

  it('falls back when no quote meets the criteria, so a run is never empty', async () => {
    const body = {
      finance: {
        result: [
          {
            quotes: [
              { symbol: 'TINY', shortName: 'Tiny', regularMarketVolume: 1000, marketCap: 1000 },
            ],
          },
        ],
      },
    };
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
    const items = await fetchTopActive(5, fetchImpl as unknown as typeof fetch);
    expect(items).toEqual(FALLBACK_UNIVERSE.slice(0, 5));
  });
});
