export interface UniverseItem {
  symbol: string;
  name: string;
  volume: number;
  marketCap?: number;
}

// Selection criteria: keep only large, liquid US names.
export const MIN_MARKET_CAP = 5_000_000_000; // 市值 > 50 億美元
export const MIN_VOLUME = 1_000_000; // 當日成交量 > 100 萬股

// Ask Yahoo for more than `limit` so the post-filter result can still fill
// `limit` slots; the screener rejects counts above 250.
const OVERSCAN = 3;
const SCREENER_MAX_COUNT = 250;

// Minimal seed used only when Yahoo most_actives is unreachable, so a run is never empty.
export const FALLBACK_UNIVERSE: UniverseItem[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', volume: 0 },
  { symbol: 'TSLA', name: 'Tesla, Inc.', volume: 0 },
  { symbol: 'NVDA', name: 'NVIDIA Corporation', volume: 0 },
  { symbol: 'AMD', name: 'Advanced Micro Devices', volume: 0 },
  { symbol: 'MSFT', name: 'Microsoft Corporation', volume: 0 },
  { symbol: 'AMZN', name: 'Amazon.com, Inc.', volume: 0 },
  { symbol: 'META', name: 'Meta Platforms, Inc.', volume: 0 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', volume: 0 },
  { symbol: 'F', name: 'Ford Motor Company', volume: 0 },
  { symbol: 'INTC', name: 'Intel Corporation', volume: 0 },
];

interface YahooQuote {
  symbol?: string;
  shortName?: string;
  longName?: string;
  regularMarketVolume?: number;
  marketCap?: number;
}

export async function fetchTopActive(
  limit: number,
  fetchImpl: typeof fetch = fetch,
): Promise<UniverseItem[]> {
  const count = Math.min(limit * OVERSCAN, SCREENER_MAX_COUNT);
  const url =
    `https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved` +
    `?scrIds=most_actives&count=${count}`;
  try {
    const res = await fetchImpl(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PowerRangerBot/1.0)' },
    });
    if (!res.ok) return FALLBACK_UNIVERSE.slice(0, limit);
    const body = (await res.json()) as {
      finance?: { result?: { quotes?: YahooQuote[] }[] };
    };
    const quotes = body.finance?.result?.[0]?.quotes ?? [];
    const items: UniverseItem[] = quotes
      .filter((q): q is YahooQuote & { symbol: string } => typeof q.symbol === 'string')
      .map((q) => ({
        symbol: q.symbol,
        name: q.shortName ?? q.longName ?? q.symbol,
        volume: q.regularMarketVolume ?? 0,
        marketCap: q.marketCap,
      }))
      // Keep only large-cap, liquid names; market cap is required so the floor
      // can be verified (most_actives includes it). Below-threshold names drop.
      .filter(
        (it) => it.marketCap != null && it.marketCap > MIN_MARKET_CAP && it.volume > MIN_VOLUME,
      );
    return items.length ? items.slice(0, limit) : FALLBACK_UNIVERSE.slice(0, limit);
  } catch {
    return FALLBACK_UNIVERSE.slice(0, limit);
  }
}
