export type MoverWindow = '1d' | '5d' | '10d' | '20d';

export interface Mover {
  symbol: string;
  name: string;
  last_close: number;
  volume: number;
  chg_1d: number | null;
  chg_5d: number | null;
  chg_10d: number | null;
  chg_20d: number | null;
  as_of: string;
  updated_at: string;
  // 中文產業分類(worker 的 profiles 表);尚未生成時為 null。
  sector: string | null;
  industry: string | null;
}

// Empty base = same origin (Vite dev proxy forwards /api → the worker).
// Override for production with VITE_API_BASE, e.g. https://worker.example.workers.dev
const BASE: string = import.meta.env.VITE_API_BASE ?? '';

export interface MoversResponse {
  window: MoverWindow;
  limit: number;
  count: number;
  movers: Mover[];
}

export async function fetchMovers(window: MoverWindow, limit = 50): Promise<Mover[]> {
  const res = await fetch(`${BASE}/api/movers?window=${window}&limit=${limit}`);
  if (!res.ok) throw new Error(`movers request failed: ${res.status}`);
  const data = (await res.json()) as MoversResponse;
  return data.movers ?? [];
}
