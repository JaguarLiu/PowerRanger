import { useEffect, useState } from 'react';
import { DesktopView } from './views/DesktopView';
import { MobileView } from './views/MobileView';
import { SYMBOLS, type Indicator, type Period } from './data/symbols';
import { theme } from './theme';

function useIsWide(breakpoint = 1024) {
  const [wide, setWide] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= breakpoint : true,
  );
  useEffect(() => {
    const mq = window.matchMedia(`(min-width:${breakpoint}px)`);
    const onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [breakpoint]);
  return wide;
}

export default function App() {
  const wide = useIsWide();
  const [symbolKey, setSymbolKey] = useState<keyof typeof SYMBOLS>('AAPL');
  const [period, setPeriod] = useState<Period>('1D');
  const [indicator, setIndicator] = useState<Indicator>('rsi');

  const symbol = SYMBOLS[symbolKey];

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="eyebrow">
          <span className="dot" />
          NEONTRADE · CYBER ICE
        </div>
        <div className="symbol-switch">
          {Object.keys(SYMBOLS).map((key) => (
            <button
              key={key}
              onClick={() => setSymbolKey(key as keyof typeof SYMBOLS)}
              className={key === symbolKey ? 'tab tab--on' : 'tab'}
            >
              {key}
            </button>
          ))}
        </div>
      </header>

      <main className="app-main">
        {wide ? (
          <DesktopView symbol={symbol} period={period} onPeriod={setPeriod} />
        ) : (
          <MobileView
            symbol={symbol}
            period={period}
            onPeriod={setPeriod}
            indicator={indicator}
            onIndicator={setIndicator}
          />
        )}
      </main>

      <footer className="app-footer" style={{ color: theme.muted2 }}>
        Cyber Ice · 2D K 線 · React + Vite · 綠漲紅跌 · 模擬資料
      </footer>
    </div>
  );
}
