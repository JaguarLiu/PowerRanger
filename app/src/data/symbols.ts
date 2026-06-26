export type Period = '1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL';
export const PERIODS: Period[] = ['1D', '1W', '1M', '3M', '1Y', 'ALL'];

export type Indicator = 'vol' | 'macd' | 'rsi';

export interface SymbolDef {
  ticker: string;
  name: string;
  exchange: string;
  baseSeed: number;
  bias: number;
}

export const SYMBOLS: Record<string, SymbolDef> = {
  AAPL: { ticker: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', baseSeed: 21, bias: 0.04 },
  TSLA: { ticker: 'TSLA', name: 'Tesla Inc.', exchange: 'NASDAQ', baseSeed: 29, bias: -0.06 },
  NVDA: { ticker: 'NVDA', name: 'NVIDIA Corp.', exchange: 'NASDAQ', baseSeed: 13, bias: 0.08 },
  MSFT: { ticker: 'MSFT', name: 'Microsoft Corp.', exchange: 'NASDAQ', baseSeed: 47, bias: 0.03 },
};

/** Number of candles to draw per period. */
const PERIOD_N: Record<Period, number> = {
  '1D': 40,
  '1W': 46,
  '1M': 46,
  '3M': 62,
  '1Y': 80,
  ALL: 110,
};

/** Period nudges the seed so each period renders a stable, distinct series. */
const PERIOD_SEED_OFFSET: Record<Period, number> = {
  '1D': 0,
  '1W': 7,
  '1M': 13,
  '3M': 0,
  '1Y': 31,
  ALL: 57,
};

/** Build a chartable SymbolDef for an arbitrary ticker (e.g. a row from the
 * movers board). Seed is derived from the ticker so its mock series is stable. */
export function symbolFromTicker(ticker: string, name?: string): SymbolDef {
  let h = 0;
  for (let i = 0; i < ticker.length; i++) h = (h * 31 + ticker.charCodeAt(i)) | 0;
  return {
    ticker: ticker.toUpperCase(),
    name: name ?? ticker.toUpperCase(),
    exchange: 'US',
    baseSeed: (Math.abs(h) % 997) + 1,
    bias: 0.02,
  };
}

export function seriesParams(sym: SymbolDef, period: Period) {
  return {
    n: PERIOD_N[period],
    seed: sym.baseSeed + PERIOD_SEED_OFFSET[period],
    bias: sym.bias,
  };
}
