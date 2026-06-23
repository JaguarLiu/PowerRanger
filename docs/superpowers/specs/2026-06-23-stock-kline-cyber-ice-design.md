# NeonTrade — Stock K-Line (Cyber Ice) Design

**Date:** 2026-06-23
**Source:** Imported Claude Design project "Stock K-line UI Design" → `Stock K-Line.dc.html`
**Status:** Approved

## Goal

Implement the imported `Stock K-Line.dc.html` design as a real, runnable
**Vite + React + TypeScript** application: a US-stock K-line trading interface
in the "Cyber Ice" visual style (electric-blue accent on near-black,
green-up / red-down per US convention — 綠漲紅跌).

The app must faithfully reproduce the style guide's **desktop** and **mobile**
layouts, with working flat-2D candlestick charts (MA5/MA20 overlay) and
switchable Volume / MACD / RSI sub-charts driven by deterministic mock data.

## Location

All frontend code lives under `app/` at the repo root (`app/src/...`,
`app/package.json`, `app/vite.config.ts`). The repo root keeps only
`docs/`, the original imported design reference, and top-level git files.

## Stack

- Vite + React 18 + TypeScript
- Plain CSS with CSS custom properties for design tokens (no UI framework)
- Custom `<canvas>` 2D rendering ported from the design's `candle-engine.js`
  (no charting library, no three.js / 3D mode)
- Fonts: Space Grotesk (UI) + JetBrains Mono (numbers), via Google Fonts
- Vitest for unit tests
- Mock data only (deterministic seeded generator); **no live API**

## Design tokens (Cyber Ice)

| Token | Value |
|-------|-------|
| Page background | `#070d16` |
| Surface / chart bg | `#0a1320` |
| Panel bg | `#08101c` |
| Border | `#122236` / `#0f1c2d` |
| Accent (electric blue) | `#38c6ff` |
| Up (漲) | `#27b277` |
| Down (跌) | `#df5b5b` |
| MA5 | `#d9a13a` |
| MA20 | `#3a8fd4` |
| Text primary | `#e8f2fb` / `#d4e3f0` |
| Text muted | `#7089a0` / `#5d7286` / `#516576` |

## Architecture (small, focused units)

```
app/
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  src/
    main.tsx
    App.tsx                 # responsive: desktop >=1024px, mobile below
    theme.ts                # token object + injected CSS variables
    styles.css              # base + tokens + responsive layout
    data/
      candles.ts            # mulberry, genData, emaArr, rsiArr (pure)
      candles.test.ts       # Vitest unit tests
      symbols.ts            # preset symbols -> {seed, n, bias, meta}
    charts/
      drawCandles.ts        # pure: main candles + MA5/MA20 (flat 2D)
      drawSub.ts            # pure: vol / macd / rsi sub-charts (flat 2D)
      useCanvas.ts          # DPR scaling + ResizeObserver redraw hook
      CandleChart.tsx       # React wrapper over drawCandles
      SubChart.tsx          # React wrapper over drawSub
    components/
      Header.tsx            # symbol, price, change, period tabs (desktop)
      PeriodTabs.tsx        # 1D 1W 1M 3M 1Y ALL
      QuotePanel.tsx        # 即時報價 + 技術訊號 + 買進/賣出 (desktop sidebar)
      IndicatorTabs.tsx     # mobile 成交量/MACD/RSI switch
      StatsRow.tsx          # 開盤/最高/最低/成交量 cells
      MobileFrame.tsx       # 390x844 notch device frame + status bar
    views/
      DesktopView.tsx       # 1280x800 trading layout
      MobileView.tsx        # 390x844 mobile trading layout
```

### Pure data layer (`data/candles.ts`)
Direct port of the design's functions:
- `mulberry(seed)` — seeded PRNG
- `genData(n, seed, bias)` — deterministic OHLCV array `{o,h,l,c,v}[]`
- `emaArr(vals, p)` — EMA series (for MACD)
- `rsiArr(closes, p)` — Wilder RSI series (nulls before warmup)

These are pure and the primary unit-test target.

### Chart drawing (`charts/drawCandles.ts`, `charts/drawSub.ts`)
Ported from `drawCandles2D` and `drawSub` in `candle-engine.js`, **flat mode
only** (no `shadowBlur` glow). Take `(canvas, data, theme)` /
`(canvas, type, data, theme)`. `drawSub` supports `'vol' | 'macd' | 'rsi'`.
Internal MA5/MA20 computed inline as in the source.

### React chart wrappers
`useCanvas(draw)` returns a ref; on mount and on every `ResizeObserver`
callback it sets canvas pixel size to `clientSize * min(dpr,2)` and calls
`draw(ctx, w, h)`. `CandleChart`/`SubChart` pass their pure draw fn plus
`{data, theme, type}` so a data/period change triggers a redraw.

## State & data flow

Local React state only (no store):
- `symbol` — preset (TSLA, AAPL, …) → maps to `{seed, n, bias, name, exchange,
  price, change, ...}` in `symbols.ts`
- `period` — `1D | 1W | 1M | 3M | 1Y | ALL` (adjusts `n` / `seed` so each
  period yields a stable, visually distinct series like the mockup)
- `indicator` — `vol | macd | rsi` (mobile sub-chart + desktop default)

Series are memoized: `genData` is called once per `{seed,n,bias}` key and cached.

## Views

- **DesktopView** — 1280×800 frame: top bar (logo NEONTRADE, symbol AAPL,
  price, change pill, period tabs); main row = candle chart (with O/H/L/C +
  MA labels, right price axis, bottom month axis) + 300px right sidebar
  (即時報價 list, 技術訊號, 買進/賣出 buttons); bottom = 3-up indicator row
  (成交量 / MACD / RSI) each a `SubChart`.
- **MobileView** — 390×844 notch frame: status bar (9:41), symbol header
  (TSLA, ★), big price + change pill, period tabs, candle chart with overlays,
  indicator tab block (成交量/MACD/RSI) + one `SubChart`, 4-up stats grid.
- **App** chooses layout responsively via CSS (`@media (min-width:1024px)`),
  defaulting to desktop on wide screens and mobile below.

## Faithfulness criteria

- Colors, fonts, spacing, and border radii match the style guide.
- 綠漲紅跌 (green up / red down) throughout.
- Candles are flat 2D (no neon glow), MA5/MA20 polylines overlaid.
- Period tabs and indicator tabs are interactive and restyle on selection
  using the accent treatment (`rgba(56,198,255,.13)` bg, accent border).
- Buy/Sell buttons styled per design (solid green / outlined red).

## Testing

- **Vitest** unit tests (`data/candles.test.ts`):
  - `genData` is deterministic for a fixed seed and returns `n` valid OHLC
    bars (`h >= max(o,c)`, `l <= min(o,c)`, `v > 0`).
  - `emaArr` length and monotonic-smoothing sanity on a known series.
  - `rsiArr` emits `null` before warmup index `p`, then values in `[0,100]`.
- Charts verified visually by running the dev server (run skill).

## Out of scope

- Live market data / API integration
- three.js 3D candle mode
- Real order execution / account state
- The style-guide token-swatch reference page (it was the design's own legend)
- Multiple themes (only `cyberFlat` / Cyber Ice)
