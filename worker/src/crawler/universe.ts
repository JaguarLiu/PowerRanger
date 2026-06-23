export interface UniverseItem {
  symbol: string;
  name: string;
  volume: number;
}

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
}

export async function fetchTopActive(
  limit: number,
  fetchImpl: typeof fetch = fetch,
): Promise<UniverseItem[]> {
  const url =
    `https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved` +
    `?scrIds=most_actives&count=${limit}`;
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
      }));
    return items.length ? items.slice(0, limit) : FALLBACK_UNIVERSE.slice(0, limit);
  } catch {
    return FALLBACK_UNIVERSE.slice(0, limit);
  }
}
