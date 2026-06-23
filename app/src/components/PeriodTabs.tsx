import { PERIODS, type Period } from '../data/symbols';

interface Props {
  value: Period;
  onChange: (p: Period) => void;
  size?: 'sm' | 'md';
}

export function PeriodTabs({ value, onChange, size = 'md' }: Props) {
  const pad = size === 'sm' ? '5px 11px' : '6px 13px';
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      {PERIODS.map((p) => {
        const on = p === value;
        return (
          <button
            key={p}
            onClick={() => onChange(p)}
            className={on ? 'tab tab--on' : 'tab'}
            style={{ padding: pad }}
          >
            {p}
          </button>
        );
      })}
    </div>
  );
}
