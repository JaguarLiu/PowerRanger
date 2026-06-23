import type { Indicator } from '../data/symbols';

const LABELS: Record<Indicator, string> = { vol: '成交量', macd: 'MACD', rsi: 'RSI' };
const ORDER: Indicator[] = ['vol', 'macd', 'rsi'];

interface Props {
  value: Indicator;
  onChange: (i: Indicator) => void;
}

export function IndicatorTabs({ value, onChange }: Props) {
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      {ORDER.map((ind) => {
        const on = ind === value;
        return (
          <button
            key={ind}
            onClick={() => onChange(ind)}
            className={on ? 'itab itab--on' : 'itab'}
          >
            {LABELS[ind]}
          </button>
        );
      })}
    </div>
  );
}
