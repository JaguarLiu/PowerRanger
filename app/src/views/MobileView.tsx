import { useMemo } from 'react';
import { CandleChart } from '../charts/CandleChart';
import { SubChart } from '../charts/SubChart';
import { PeriodTabs } from '../components/PeriodTabs';
import { IndicatorTabs } from '../components/IndicatorTabs';
import { genData } from '../data/candles';
import { buildQuote } from '../data/quote';
import { seriesParams, type Indicator, type Period, type SymbolDef } from '../data/symbols';
import { f1, f2, signed2, signedPct } from '../format';
import { theme } from '../theme';

const WEEKS = ['第1週', '第2週', '第3週', '第4週'];

interface Props {
  symbol: SymbolDef;
  period: Period;
  onPeriod: (p: Period) => void;
  indicator: Indicator;
  onIndicator: (i: Indicator) => void;
}

export function MobileView({ symbol, period, onPeriod, indicator, onIndicator }: Props) {
  const { n, seed, bias } = seriesParams(symbol, period);
  const data = useMemo(() => genData(n, seed, bias), [n, seed, bias]);
  const q = useMemo(() => buildQuote(data), [data]);
  const downColor = q.up ? theme.up : theme.down;

  return (
    <div className="device">
      <div className="notch" />
      <div className="device-screen">
        {/* status bar */}
        <div className="statusbar">
          <span>9:41</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
            5G
            <span className="battery">
              <span className="battery-fill" />
            </span>
          </span>
        </div>

        {/* header */}
        <div style={{ padding: '6px 16px 12px', flex: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span style={{ fontSize: 20, color: theme.muted2 }}>‹</span>
              <div>
                <div style={{ fontSize: 19, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  {symbol.ticker}
                  <span style={{ fontSize: 12, color: theme.muted2 }}>▾</span>
                </div>
                <div style={{ fontSize: 11, color: theme.muted2 }}>{symbol.name}</div>
              </div>
            </div>
            <span style={{ fontSize: 18, color: theme.accent }}>★</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, marginTop: 12 }}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 36, fontWeight: 600, lineHeight: 1, color: theme.text }}>
              {f2(q.close)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, paddingBottom: 3 }}>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: downColor }}>{signed2(q.change)}</span>
              <span
                style={{
                  fontFamily: 'var(--mono)',
                  fontSize: 12,
                  color: downColor,
                  background: q.up ? 'rgba(39,178,119,.12)' : 'rgba(223,91,91,.12)',
                  border: `1px solid ${q.up ? 'rgba(39,178,119,.3)' : 'rgba(223,91,91,.3)'}`,
                  borderRadius: 5,
                  padding: '1px 6px',
                }}
              >
                {signedPct(q.changePct)}
              </span>
            </div>
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: theme.muted2, marginTop: 8 }}>
            {symbol.exchange} · 09:41 EDT · 已收盤
          </div>
        </div>

        {/* period tabs */}
        <div style={{ padding: '0 14px 10px', flex: 'none' }}>
          <PeriodTabs value={period} onChange={onPeriod} size="sm" />
        </div>

        {/* chart */}
        <div className="m-chart">
          <CandleChart data={data} />
          <div className="ohlc ohlc--mobile">
            <div style={{ color: theme.muted }}>
              O <span style={{ color: theme.textSoft }}>{f1(q.open)}</span>{'  '}
              H <span style={{ color: theme.textSoft }}>{f1(q.high)}</span>{'  '}
              L <span style={{ color: theme.textSoft }}>{f1(q.low)}</span>{'  '}
              C <span style={{ color: downColor }}>{f1(q.close)}</span>
            </div>
            <div style={{ marginTop: 4, display: 'flex', gap: 12 }}>
              <span style={{ color: theme.ma5 }}>MA5 {q.ma5 ? f1(q.ma5) : '—'}</span>
              <span style={{ color: theme.ma20 }}>MA20 {q.ma20 ? f1(q.ma20) : '—'}</span>
            </div>
          </div>
          <div className="price-axis price-axis--mobile">
            {q.axis.map((v, i) => (
              <span key={i}>{f1(v)}</span>
            ))}
          </div>
          <div className="time-axis time-axis--mobile">
            {WEEKS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
        </div>

        {/* indicator block */}
        <div className="m-indblock">
          <div style={{ padding: '8px 12px 6px' }}>
            <IndicatorTabs value={indicator} onChange={onIndicator} />
          </div>
          <SubChart data={data} type={indicator} style={{ height: 104 }} />
        </div>

        {/* stats grid */}
        <div className="m-stats">
          <Stat label="開盤" value={f2(q.open)} />
          <Stat label="最高" value={f2(q.high)} color={theme.up} />
          <Stat label="最低" value={f2(q.low)} color={theme.down} />
          <Stat label="成交量" value={`${q.volM}M`} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="m-stat">
      <div style={{ fontSize: 9, color: theme.muted2 }}>{label}</div>
      <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: color ?? theme.textSoft }}>{value}</div>
    </div>
  );
}
