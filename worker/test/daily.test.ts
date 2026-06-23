import { describe, it, expect, vi } from 'vitest';
import { parseChart, fetchDaily } from '../src/crawler/daily';

// 2024-01-02 and 2024-01-03 (epoch seconds at ~14:30 UTC), with one gap (null close).
const chart = {
  chart: {
    result: [
      {
        timestamp: [1704204000, 1704290400, 1704376800],
        indicators: {
          quote: [
            {
              open: [10.0, 10.2, null],
              high: [10.5, 10.9, 11.2],
              low: [9.8, 10.1, 10.7],
              close: [10.2, 10.8, null],
              volume: [1000, 1500, 2000],
            },
          ],
        },
      },
    ],
  },
};

describe('parseChart', () => {
  it('maps Yahoo chart rows to oldest→newest bars and skips null-close gaps', () => {
    const bars = parseChart(chart);
    expect(bars).toHaveLength(2);
    expect(bars[0]).toEqual({ date: '2024-01-02', o: 10.0, h: 10.5, l: 9.8, c: 10.2, v: 1000 });
    expect(bars[1].c).toBe(10.8);
  });

  it('returns [] for an error/empty payload', () => {
    expect(parseChart({ chart: { error: 'Not Found' } })).toEqual([]);
    expect(parseChart({})).toEqual([]);
  });
});

describe('fetchDaily', () => {
  it('requests the Yahoo chart URL and returns parsed bars', async () => {
    const fetchImpl = vi.fn(async (_url: string) => new Response(JSON.stringify(chart), { status: 200 }));
    const bars = await fetchDaily('aapl', fetchImpl as unknown as typeof fetch);
    const url = fetchImpl.mock.calls[0][0] as string;
    expect(url).toContain('/v8/finance/chart/AAPL');
    expect(url).toContain('interval=1d');
    expect(bars).toHaveLength(2);
  });

  it('returns [] on a non-200 response', async () => {
    const fetchImpl = vi.fn(async (_url: string) => new Response('', { status: 503 }));
    const bars = await fetchDaily('AAPL', fetchImpl as unknown as typeof fetch);
    expect(bars).toEqual([]);
  });
});
