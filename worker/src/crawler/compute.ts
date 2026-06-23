export interface Changes {
  chg_1d: number | null;
  chg_5d: number | null;
  chg_10d: number | null;
  chg_20d: number | null;
}

export function pctChange(c0: number, cN: number): number {
  return (c0 / cN - 1) * 100;
}

function changeOver(closes: number[], n: number): number | null {
  if (closes.length < n + 1) return null;
  const c0 = closes[closes.length - 1];
  const cN = closes[closes.length - 1 - n];
  if (!Number.isFinite(c0) || !Number.isFinite(cN) || cN === 0) return null;
  return pctChange(c0, cN);
}

export function changes(closes: number[]): Changes {
  return {
    chg_1d: changeOver(closes, 1),
    chg_5d: changeOver(closes, 5),
    chg_10d: changeOver(closes, 10),
    chg_20d: changeOver(closes, 20),
  };
}
