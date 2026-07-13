import { useEffect, useMemo, useState } from 'react';
import { fetchMovers, type Mover, type MoverWindow } from '../data/api';
import { symbolFromTicker, type SymbolDef } from '../data/symbols';
import { signedPct } from '../format';
import { theme } from '../theme';

const WINDOWS: { key: MoverWindow; label: string }[] = [
  { key: '1d', label: '1D' },
  { key: '5d', label: '5D' },
  { key: '10d', label: '10D' },
  { key: '20d', label: '20D' },
];

const COLS: MoverWindow[] = ['1d', '5d', '10d', '20d'];

function pctCell(v: number | null, emphasize: boolean) {
  if (v == null) return <span style={{ color: theme.muted2 }}>—</span>;
  return (
    <span style={{ color: v >= 0 ? theme.up : theme.down, fontWeight: emphasize ? 600 : 400 }}>
      {signedPct(v)}
    </span>
  );
}

interface Props {
  // Optional: when provided, clicking a row charts that ticker (K-line view).
  // Currently unused while the app is board-only; kept for when K-line returns.
  onPick?: (sym: SymbolDef) => void;
}

export function MoversView({ onPick }: Props) {
  const [window, setWindow] = useState<MoverWindow>('1d');
  const [rows, setRows] = useState<Mover[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let alive = true;
    setStatus('loading');
    fetchMovers(window, 100)
      .then((data) => {
        if (!alive) return;
        setRows(data);
        setStatus('ready');
      })
      .catch(() => {
        if (!alive) return;
        setStatus('error');
      });
    return () => {
      alive = false;
    };
  }, [window]);

  // Latest trading day across the board, not rows[0]'s — the top gainer may
  // legitimately carry a one-day-older as_of than the rest of the list.
  const asOf = useMemo(
    () => rows.reduce((max, r) => (r.as_of > max ? r.as_of : max), ''),
    [rows],
  );

  return (
    <div className={onPick ? 'movers movers--clickable' : 'movers'}>
      <div className="movers-head">
        <div>
          <div className="movers-title">市值大於50E，成交量大於500萬股 Top 100 · 漲幅榜</div>
          <div className="movers-sub">
            依 {window.toUpperCase()} 漲幅排序 · 資料源 Yahoo{asOf ? ` · 截至 ${asOf}` : ''}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {WINDOWS.map((w) => (
            <button
              key={w.key}
              onClick={() => setWindow(w.key)}
              className={w.key === window ? 'tab tab--on' : 'tab'}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {status === 'loading' && <div className="movers-msg">載入中…</div>}
      {status === 'error' && (
        <div className="movers-msg movers-msg--err">
          無法取得資料。請確認後端 worker 已啟動（<code>cd worker &amp;&amp; npm run dev</code>），
          並已執行一次爬蟲（<code>POST /api/admin/refresh</code>）。
        </div>
      )}
      {status === 'ready' && rows.length === 0 && (
        <div className="movers-msg">尚無資料 — 先觸發一次 /api/admin/refresh。</div>
      )}

      {status === 'ready' && rows.length > 0 && (
        <div className="movers-scroll">
          <table className="movers-table">
            <thead>
              <tr>
                <th className="num">#</th>
                <th>代號</th>
                <th>產業</th>
                <th className="num">價格</th>
                {COLS.map((c) => (
                  <th key={c} className="num" data-on={c === window || undefined}>
                    {c.toUpperCase()}
                  </th>
                ))}
                <th className="num">成交量</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m, i) => (
                <tr
                  key={m.symbol}
                  onClick={onPick ? () => onPick(symbolFromTicker(m.symbol, m.name)) : undefined}
                >
                  <td className="num" style={{ color: theme.muted2 }}>{i + 1}</td>
                  <td>
                    <div className="movers-sym">{m.symbol}</div>
                    <div className="movers-name">{m.name}</div>
                  </td>
                  <td>
                    <span
                      className="movers-ind"
                      title={[m.sector, m.industry].filter(Boolean).join(' · ')}
                    >
                      {m.industry ?? m.sector ?? '—'}
                    </span>
                  </td>
                  <td className="num">{m.last_close.toFixed(2)}</td>
                  <td className="num" data-on={window === '1d' || undefined}>{pctCell(m.chg_1d, window === '1d')}</td>
                  <td className="num" data-on={window === '5d' || undefined}>{pctCell(m.chg_5d, window === '5d')}</td>
                  <td className="num" data-on={window === '10d' || undefined}>{pctCell(m.chg_10d, window === '10d')}</td>
                  <td className="num" data-on={window === '20d' || undefined}>{pctCell(m.chg_20d, window === '20d')}</td>
                  <td className="num" style={{ color: theme.muted }}>{(m.volume / 1e6).toFixed(1)}M</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
