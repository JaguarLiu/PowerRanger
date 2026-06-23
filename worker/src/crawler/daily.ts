export interface DailyBar {
  date: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

interface YahooChart {
  chart?: {
    result?: {
      timestamp?: number[];
      indicators?: {
        quote?: {
          open?: (number | null)[];
          high?: (number | null)[];
          low?: (number | null)[];
          close?: (number | null)[];
          volume?: (number | null)[];
        }[];
      };
    }[];
    error?: unknown;
  };
}

/** Parse a Yahoo v8 chart payload into oldest→newest daily bars, skipping gaps. */
export function parseChart(json: YahooChart): DailyBar[] {
  const result = json.chart?.result?.[0];
  const ts = result?.timestamp;
  const q = result?.indicators?.quote?.[0];
  if (!ts || !q) return [];
  const out: DailyBar[] = [];
  for (let i = 0; i < ts.length; i++) {
    const o = q.open?.[i];
    const h = q.high?.[i];
    const l = q.low?.[i];
    const c = q.close?.[i];
    if ([o, h, l, c].some((n) => n == null || !Number.isFinite(n))) continue;
    const date = new Date(ts[i] * 1000).toISOString().slice(0, 10);
    out.push({ date, o: o!, h: h!, l: l!, c: c!, v: q.volume?.[i] ?? 0 });
  }
  return out;
}

export async function fetchDaily(
  symbol: string,
  fetchImpl: typeof fetch = fetch,
): Promise<DailyBar[]> {
  const s = encodeURIComponent(symbol.toUpperCase());
  const url =
    `https://query1.finance.yahoo.com/v8/finance/chart/${s}` + `?range=2mo&interval=1d`;
  const res = await fetchImpl(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PowerRangerBot/1.0)' },
  });
  if (!res.ok) return [];
  return parseChart((await res.json()) as YahooChart);
}
