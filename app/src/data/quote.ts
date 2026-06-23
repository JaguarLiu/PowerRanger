import type { Candle } from './candles';
import { rsiArr, smaArr } from './candles';

export interface Quote {
  open: number;
  high: number;
  low: number;
  close: number;
  prevClose: number;
  change: number;
  changePct: number;
  up: boolean;
  rangeLo: number;
  rangeHi: number;
  ma5: number | null;
  ma20: number | null;
  rsi: number | null;
  volM: number;
  yearHigh: number;
  yearLow: number;
  /** evenly-spaced y-axis tick labels, high → low */
  axis: number[];
}

function niceVolume(v: number) {
  // map the generator's 0.35..1.25 volume unit to a plausible M figure
  return Math.round(v * 78 * 10) / 10;
}

export function buildQuote(data: Candle[]): Quote {
  const last = data[data.length - 1];
  const prev = data[data.length - 2] ?? last;
  const closes = data.map((d) => d.c);
  let lo = Infinity;
  let hi = -Infinity;
  data.forEach((d) => {
    lo = Math.min(lo, d.l);
    hi = Math.max(hi, d.h);
  });
  const ma5 = smaArr(closes, 5).at(-1) ?? null;
  const ma20 = smaArr(closes, 20).at(-1) ?? null;
  const rsi = rsiArr(closes, 14).at(-1) ?? null;
  const change = last.c - prev.c;

  const span = hi - lo;
  const top = hi + span * 0.04;
  const bot = lo - span * 0.04;
  const axis = Array.from({ length: 5 }, (_, i) => top - ((top - bot) / 4) * i);

  return {
    open: last.o,
    high: last.h,
    low: last.l,
    close: last.c,
    prevClose: prev.c,
    change,
    changePct: (change / prev.c) * 100,
    up: change >= 0,
    rangeLo: last.l,
    rangeHi: last.h,
    ma5,
    ma20,
    rsi,
    volM: niceVolume(last.v),
    yearHigh: hi,
    yearLow: lo,
    axis,
  };
}
