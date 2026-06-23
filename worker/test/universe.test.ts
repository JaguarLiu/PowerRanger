import { describe, it, expect, vi } from 'vitest';
import { fetchTopActive, FALLBACK_UNIVERSE } from '../src/crawler/universe';

const yahooBody = {
  finance: {
    result: [
      {
        quotes: [
          { symbol: 'AAPL', shortName: 'Apple Inc.', regularMarketVolume: 50000000 },
          { symbol: 'TSLA', longName: 'Tesla, Inc.', regularMarketVolume: 90000000 },
        ],
      },
    ],
  },
};

describe('fetchTopActive', () => {
  it('maps Yahoo most_actives quotes to UniverseItem and honors limit', async () => {
    const fetchImpl = vi.fn(
      async (_url: string) => new Response(JSON.stringify(yahooBody), { status: 200 }),
    );
    const items = await fetchTopActive(2, fetchImpl as unknown as typeof fetch);
    const url = fetchImpl.mock.calls[0][0] as string;
    expect(url).toContain('most_actives');
    expect(url).toContain('count=2');
    expect(items).toEqual([
      { symbol: 'AAPL', name: 'Apple Inc.', volume: 50000000 },
      { symbol: 'TSLA', name: 'Tesla, Inc.', volume: 90000000 },
    ]);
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
});
