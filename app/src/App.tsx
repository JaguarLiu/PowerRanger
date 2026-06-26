import { MoversView } from './views/MoversView';
import { theme } from './theme';

// ─────────────────────────────────────────────────────────────────────────────
// NOTE: The app is intentionally board-only for now — it renders just the
// Top-100 movers ranking (1D/5D/10D/20D). The K-line views (desktop + mobile),
// symbol switching, and the K線/漲幅榜 toggle are commented out below and will
// be restored once the K-line is wired to real data (/api/candles).
// ─────────────────────────────────────────────────────────────────────────────
//
// import { useEffect, useState } from 'react';
// import { DesktopView } from './views/DesktopView';
// import { MobileView } from './views/MobileView';
// import { SYMBOLS, type Indicator, type Period, type SymbolDef } from './data/symbols';
//
// function useIsWide(breakpoint = 1024) {
//   const [wide, setWide] = useState(
//     typeof window !== 'undefined' ? window.innerWidth >= breakpoint : true,
//   );
//   useEffect(() => {
//     const mq = window.matchMedia(`(min-width:${breakpoint}px)`);
//     const onChange = () => setWide(mq.matches);
//     mq.addEventListener('change', onChange);
//     return () => mq.removeEventListener('change', onChange);
//   }, [breakpoint]);
//   return wide;
// }
//
// type View = 'kline' | 'movers';

export default function App() {
  // --- K-line state (restore with the views above) ---
  // const wide = useIsWide();
  // const [view, setView] = useState<View>('movers');
  // const [symbol, setSymbol] = useState<SymbolDef>(SYMBOLS.AAPL);
  // const [period, setPeriod] = useState<Period>('1D');
  // const [indicator, setIndicator] = useState<Indicator>('rsi');

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="eyebrow">
          <span className="dot" />
          POWERRANGER
        </div>
        {/* --- K線/漲幅榜 toggle + symbol switch (restore later) ---
        <div className="symbol-switch">
          <div className="view-switch">
            <button onClick={() => setView('kline')} className={view === 'kline' ? 'tab tab--on' : 'tab'}>K 線</button>
            <button onClick={() => setView('movers')} className={view === 'movers' ? 'tab tab--on' : 'tab'}>漲幅榜</button>
          </div>
          {view === 'kline' && (
            <div className="symbol-switch">
              {Object.values(SYMBOLS).map((s) => (
                <button
                  key={s.ticker}
                  onClick={() => setSymbol(s)}
                  className={s.ticker === symbol.ticker ? 'tab tab--on' : 'tab'}
                >
                  {s.ticker}
                </button>
              ))}
            </div>
          )}
        </div>
        */}
      </header>

      <main className="app-main">
        <MoversView />

        {/* --- K-line views (restore once wired to /api/candles) ---
        {view === 'movers' ? (
          <MoversView onPick={(s) => { setSymbol(s); setView('kline'); }} />
        ) : wide ? (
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
        */}
      </main>

      <footer className="app-footer" style={{ color: theme.muted2 }}>
        Powered by 醬瓜
      </footer>
    </div>
  );
}
