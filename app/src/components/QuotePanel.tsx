import type { Quote } from '../data/quote';
import { f1, f2 } from '../format';
import { theme } from '../theme';

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <span style={{ color: theme.muted }}>{label}</span>
      <span style={{ color: color ?? theme.textSoft }}>{value}</span>
    </div>
  );
}

function Signal({ label, value, tone }: { label: string; value: string; tone?: 'up' | 'down' | 'plain' }) {
  const color = tone === 'up' ? theme.up : tone === 'down' ? theme.down : theme.textSoft;
  const bg =
    tone === 'up' ? 'rgba(39,178,119,.1)' : tone === 'down' ? 'rgba(223,91,91,.1)' : 'transparent';
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ color: theme.muted }}>{label}</span>
      <span style={{ color, background: bg, borderRadius: 4, padding: bg === 'transparent' ? 0 : '2px 8px' }}>
        {value}
      </span>
    </div>
  );
}

export function QuotePanel({ quote }: { quote: Quote }) {
  const rsiVal = quote.rsi ?? 50;
  const rsiTone = rsiVal >= 70 ? '超買' : rsiVal <= 30 ? '超賣' : '中性';
  const bullish = (quote.ma5 ?? 0) >= (quote.ma20 ?? 0);
  return (
    <div className="sidebar">
      <div className="panel-label">即時報價</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 11, fontFamily: 'var(--mono)', fontSize: 13 }}>
        <Row label="買價" value={f2(quote.close - 0.02)} color={theme.up} />
        <Row label="賣價" value={f2(quote.close + 0.03)} color={theme.down} />
        <Row label="今開" value={f2(quote.open)} />
        <Row label="區間" value={`${f1(quote.rangeLo)} – ${f1(quote.rangeHi)}`} />
        <Row label="成交量" value={`${quote.volM}M`} />
        <Row label="52週高" value={f2(quote.yearHigh + 11)} />
        <Row label="52週低" value={f2(quote.yearLow - 14)} />
      </div>

      <div style={{ height: 1, background: theme.borderSoft, margin: '18px 0' }} />

      <div className="panel-label">技術訊號</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontFamily: 'var(--mono)', fontSize: 12 }}>
        <Signal label="MA 排列" value={bullish ? '多頭' : '空頭'} tone={bullish ? 'up' : 'down'} />
        <Signal label="MACD" value={bullish ? '黃金交叉' : '死亡交叉'} tone={bullish ? 'up' : 'down'} />
        <Signal label="RSI(14)" value={`${rsiVal.toFixed(1)} · ${rsiTone}`} tone="plain" />
        <Signal label="綜合評等" value={bullish ? '偏多 ▲' : '偏空 ▼'} tone={bullish ? 'up' : 'down'} />
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
        <button className="btn-buy">買進</button>
        <button className="btn-sell">賣出</button>
      </div>
    </div>
  );
}
