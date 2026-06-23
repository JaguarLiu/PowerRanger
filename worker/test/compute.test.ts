import { describe, it, expect } from 'vitest';
import { changes, pctChange } from '../src/crawler/compute';

describe('pctChange', () => {
  it('computes percent change', () => {
    expect(pctChange(110, 100)).toBeCloseTo(10);
    expect(pctChange(90, 100)).toBeCloseTo(-10);
  });
});

describe('changes', () => {
  it('computes 1/5/10/20-day change from oldest→newest closes', () => {
    // 22 closes; latest = 121, index from end: c1=120, c5=116, c10=111, c20=101
    const closes = Array.from({ length: 22 }, (_, i) => 100 + i); // 100..121
    const r = changes(closes);
    expect(r.chg_1d).toBeCloseTo(pctChange(121, 120));
    expect(r.chg_5d).toBeCloseTo(pctChange(121, 116));
    expect(r.chg_10d).toBeCloseTo(pctChange(121, 111));
    expect(r.chg_20d).toBeCloseTo(pctChange(121, 101));
  });

  it('returns null for windows without enough history', () => {
    const closes = [100, 101, 102]; // only 3 bars
    const r = changes(closes);
    expect(r.chg_1d).toBeCloseTo(pctChange(102, 101));
    expect(r.chg_5d).toBeNull();
    expect(r.chg_10d).toBeNull();
    expect(r.chg_20d).toBeNull();
  });

  it('returns all null for empty or single-bar input', () => {
    expect(changes([])).toEqual({ chg_1d: null, chg_5d: null, chg_10d: null, chg_20d: null });
    expect(changes([100])).toEqual({ chg_1d: null, chg_5d: null, chg_10d: null, chg_20d: null });
  });
});
