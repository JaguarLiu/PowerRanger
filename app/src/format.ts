export const f2 = (v: number) => v.toFixed(2);
export const f1 = (v: number) => v.toFixed(1);
export const signed2 = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2);
export const signedPct = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + '%';
