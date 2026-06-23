import { useMemo } from 'react';
import { CandleChart } from '../charts/CandleChart';
import { SubChart } from '../charts/SubChart';
import { PeriodTabs } from '../components/PeriodTabs';
import { QuotePanel } from '../components/QuotePanel';
import { genData } from '../data/candles';
import { buildQuote } from '../data/quote';
import { seriesParams, type Period, type SymbolDef } from '../data/symbols';
import { f1, f2, signed2, signedPct } from '../format';
import { theme } from '../theme';

const MONTHS = ['4月', '5月', '6月', '7月', '8月', '9月'];

interface Props {
  symbol: SymbolDef;
  period: Period;
  onPeriod: (p: Period) => void;
}

export function DesktopView({ symbol, period, onPeriod }: Props) {
  const { n, seed, bias } = seriesParams(symbol, period);
  const data = useMemo(() => genData(n, seed, bias), [n, seed, bias]);
  const q = useMemo(() => buildQuote(data), [data]);

  return (
    <div className="desktop-frame">
      {/* top bar */}
      <div className="d-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
          <div className="brand">
            <span className="dot" />
            POWERRANGER
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span style={{ fontSize: 17, fontWeight: 600 }}>{symbol.ticker}</span>
              <span style={{ fontSize: 11, color: theme.muted2 }}>{symbol.name} ▾</span>
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 22, fontWeight: 600, color: theme.text }}>
              {f2(q.close)}
            </div>
            <div
              className="change-pill"
              style={{
                color: q.up ? theme.up : theme.down,
                background: q.up ? 'rgba(39,178,119,.12)' : 'rgba(223,91,91,.12)',
                borderColor: q.up ? 'rgba(39,178,119,.3)' : 'rgba(223,91,91,.3)',
              }}
            >
              {signed2(q.change)} ({signedPct(q.changePct)})
            </div>
          </div>
        </div>
        <PeriodTabs value={period} onChange={onPeriod} />
      </div>

      {/* main row */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        <div className="d-chart">
          <CandleChart data={data} />
          <div className="ohlc">
            <div style={{ color: theme.muted }}>
              O <span style={{ color: theme.textSoft }}>{f2(q.open)}</span>{'   '}
              H <span style={{ color: theme.textSoft }}>{f2(q.high)}</span>{'   '}
              L <span style={{ color: theme.textSoft }}>{f2(q.low)}</span>{'   '}
              C <span style={{ color: q.up ? theme.up : theme.down }}>{f2(q.close)}</span>
            </div>
            <div style={{ marginTop: 5, display: 'flex', gap: 16 }}>
              <span style={{ color: theme.ma5 }}>MA5 {q.ma5 ? f1(q.ma5) : '—'}</span>
              <span style={{ color: theme.ma20 }}>MA20 {q.ma20 ? f1(q.ma20) : '—'}</span>
            </div>
          </div>
          <div className="price-axis price-axis--desktop">
            {q.axis.map((v, i) => (
              <span key={i}>{f1(v)}</span>
            ))}
          </div>
          <div className="time-axis time-axis--desktop">
            {MONTHS.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>
        </div>
        <QuotePanel quote={q} />
      </div>

      {/* indicator row */}
      <div className="d-indicators">
        <div className="d-ind-cell">
          <div className="d-ind-title">成交量</div>
          <SubChart data={data} type="vol" style={{ flex: 1, minHeight: 0, height: 'auto' }} />
        </div>
        <div className="d-ind-cell">
          <div className="d-ind-title">
            MACD <span style={{ color: theme.ma5 }}>DIF</span> <span style={{ color: theme.ma20 }}>DEA</span>
          </div>
          <SubChart data={data} type="macd" style={{ flex: 1, minHeight: 0, height: 'auto' }} />
        </div>
        <div className="d-ind-cell">
          <div className="d-ind-title">RSI(14)</div>
          <SubChart data={data} type="rsi" style={{ flex: 1, minHeight: 0, height: 'auto' }} />
        </div>
      </div>
    </div>
  );
}
