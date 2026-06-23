export interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

/** Seeded PRNG (mulberry32). Deterministic for a given seed. */
export function mulberry(seed: number): () => number {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic OHLCV series. Ported from the Cyber Ice design generator. */
export function genData(n: number, seed: number, bias = 0): Candle[] {
  const r = mulberry(seed);
  let price = 100 + r() * 60;
  const arr: Candle[] = [];
  for (let i = 0; i < n; i++) {
    const drift = (r() - 0.5 + bias) * 4.2;
    const open = price;
    const close = Math.max(3, open + drift);
    const high = Math.max(open, close) + r() * 2.6;
    const low = Math.min(open, close) - r() * 2.6;
    const v = 0.35 + r() * 0.9;
    arr.push({ o: open, h: high, l: low, c: close, v });
    price = close;
  }
  return arr;
}

/** Exponential moving average series. */
export function emaArr(vals: number[], p: number): number[] {
  const k = 2 / (p + 1);
  const out: number[] = [];
  let prev = 0;
  vals.forEach((v, i) => {
    prev = i === 0 ? v : v * k + prev * (1 - k);
    out.push(prev);
  });
  return out;
}

/** Wilder RSI series. Emits null before the warmup index `p`. */
export function rsiArr(closes: number[], p: number): (number | null)[] {
  const out: (number | null)[] = [];
  let gain = 0;
  let loss = 0;
  for (let i = 0; i < closes.length; i++) {
    if (i === 0) {
      out.push(null);
      continue;
    }
    const ch = closes[i] - closes[i - 1];
    const g = Math.max(ch, 0);
    const l = Math.max(-ch, 0);
    if (i <= p) {
      gain += g;
      loss += l;
      if (i === p) {
        gain /= p;
        loss /= p;
        const rs = loss === 0 ? 100 : gain / loss;
        out.push(100 - 100 / (1 + rs));
      } else {
        out.push(null);
      }
    } else {
      gain = (gain * (p - 1) + g) / p;
      loss = (loss * (p - 1) + l) / p;
      const rs = loss === 0 ? 100 : gain / loss;
      out.push(100 - 100 / (1 + rs));
    }
  }
  return out;
}

/** Simple moving average series; null before the window fills. */
export function smaArr(vals: number[], p: number): (number | null)[] {
  return vals.map((_, i) => {
    if (i < p - 1) return null;
    let s = 0;
    for (let j = 0; j < p; j++) s += vals[i - j];
    return s / p;
  });
}
