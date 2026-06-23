import { describe, it, expect } from 'vitest';
import { genData, emaArr, rsiArr, smaArr, mulberry } from './candles';

describe('mulberry', () => {
  it('is deterministic for a fixed seed', () => {
    const a = mulberry(42);
    const b = mulberry(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('returns values in [0, 1)', () => {
    const r = mulberry(7);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('genData', () => {
  it('is deterministic for a fixed seed', () => {
    expect(genData(20, 21, 0.04)).toEqual(genData(20, 21, 0.04));
  });
  it('differs across seeds', () => {
    expect(genData(20, 21, 0)).not.toEqual(genData(20, 22, 0));
  });
  it('returns n valid OHLC bars', () => {
    const data = genData(50, 29, -0.06);
    expect(data).toHaveLength(50);
    for (const d of data) {
      expect(d.h).toBeGreaterThanOrEqual(Math.max(d.o, d.c));
      expect(d.l).toBeLessThanOrEqual(Math.min(d.o, d.c));
      expect(d.v).toBeGreaterThan(0);
    }
  });
});

describe('emaArr', () => {
  it('matches length and seeds from first value', () => {
    const out = emaArr([10, 11, 12, 13], 3);
    expect(out).toHaveLength(4);
    expect(out[0]).toBe(10);
  });
  it('tracks a constant series exactly', () => {
    expect(emaArr([5, 5, 5, 5, 5], 4)).toEqual([5, 5, 5, 5, 5]);
  });
});

describe('smaArr', () => {
  it('emits null before the window fills', () => {
    const out = smaArr([1, 2, 3, 4], 3);
    expect(out[0]).toBeNull();
    expect(out[1]).toBeNull();
    expect(out[2]).toBe(2);
    expect(out[3]).toBe(3);
  });
});

describe('rsiArr', () => {
  it('emits null before the warmup index p', () => {
    const closes = Array.from({ length: 30 }, (_, i) => 100 + i);
    const out = rsiArr(closes, 14);
    for (let i = 0; i < 14; i++) expect(out[i]).toBeNull();
    expect(out[14]).not.toBeNull();
  });
  it('stays within [0, 100]', () => {
    const closes = genData(60, 21, 0.04).map((d) => d.c);
    for (const v of rsiArr(closes, 14)) {
      if (v == null) continue;
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });
  it('reads ~100 for a monotonically rising series', () => {
    const closes = Array.from({ length: 30 }, (_, i) => 100 + i);
    const out = rsiArr(closes, 14);
    expect(out[29]).toBeGreaterThan(99);
  });
});
