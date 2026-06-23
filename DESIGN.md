# PowerRanger — Design Guideline

**Style:** Cyber Ice · 美股 K 線交易介面
**Stack:** Vite + React + TypeScript · canvas 2D charts · 綠漲紅跌 (green up / red down)

A dark, electric-blue trading interface. Flat 2D candlesticks (no neon glow),
mono numerals, restrained surfaces, one cyan accent. The aesthetic is
"instrument panel": calm near-black backgrounds, data in monospace, and a
single luminous accent reserved for the active/selected state.

Source of truth in code: `app/src/theme.ts` (tokens) and `app/src/styles.css`
(CSS variables + component classes).

---

## 1. Color

### Surfaces (near-black, layered darkest → lightest)
| Token | Hex | Use |
|-------|-----|-----|
| `pageBg` | `#070D16` | App background, outermost frame |
| `panel` | `#08101C` | Top bar, sidebar, indicator cells, mobile blocks |
| `surface` | `#0A1320` | Chart plotting area, device screen |
| `border` | `#122236` | Frame outline / 1px ring on cards |
| `borderSoft` | `#0F1C2D` | Internal dividers, grid gutters |

Layering rule: surfaces sit **on top of** panels which sit on the page bg.
Separate adjacent surfaces with a `borderSoft` hairline, never a shadow.

### Accent & semantic
| Token | Hex | Meaning |
|-------|-----|---------|
| `accent` | `#38C6FF` | Electric blue — **active/selected only** |
| `up` | `#27B277` | 漲 / gain / buy |
| `down` | `#DF5B5B` | 跌 / loss / sell |
| `ma5` | `#D9A13A` | MA5 line · MACD DIF (amber) |
| `ma20` | `#3A8FD4` | MA20 line · MACD DEA (steel blue) |
| `grid` | `#16283C` | Chart grid lines, axis baselines |

### Text
| Token | Hex | Use |
|-------|-----|-----|
| `text` | `#E8F2FB` | Primary price, headings |
| `textSoft` | `#D4E3F0` | Body values, labels |
| `muted` | `#7089A0` | Secondary labels |
| `muted2` | `#5D7286` | Captions, inactive tabs, axis ticks |
| `muted3` | `#516576` | Lowest-emphasis micro labels |

### Accent treatment (the "glow" recipe)
The active state is the only place color intensifies. Always this exact trio:
```
color:        #38C6FF
background:    rgba(56,198,255,0.13)
border:       1px solid rgba(56,198,255,0.40)
box-shadow:   0 0 12px rgba(56,198,255,0.22)   /* primary controls only */
```
Semantic pills use the same shape with the up/down hue:
`rgba(39,178,119,0.12)` bg + `rgba(39,178,119,0.30)` border (and the red equivalent).

**Rules**
- One accent color. Cyan never competes with up/down for attention.
- Up/down hue encodes direction only — never decoration.
- Glow (`box-shadow`) is reserved for the accent on interactive controls; the
  charts themselves are **flat** (no `shadowBlur`).

---

## 2. Typography

Two families, strictly split by role.

| Family | Role | Where |
|--------|------|-------|
| **Space Grotesk** (`--ui`) | UI / labels / buttons | headings, button text, names |
| **JetBrains Mono** (`--mono`) | All numbers & codes | prices, %, OHLC, tickers, axes, tabs |

Loaded via Google Fonts (weights 400/500/600/700) in `index.html`.

### Scale (observed in the views)
| Context | Size / weight |
|---------|---------------|
| Mobile hero price | 36 / 600 mono |
| Desktop price | 22 / 600 mono |
| Section heading | 19–22 / 600 ui |
| Symbol ticker | 17–20 / 600 ui |
| Body value | 12–14 mono |
| Tabs / pills | 11–13 mono |
| Axis ticks | 9–11 mono |
| Eyebrow / panel label | 11–13 mono, `letter-spacing: .16–.22em`, UPPERCASE |

**Rules**
- Any digit a user might read as data is **mono**. No exceptions (this keeps
  columns aligned and reads as an instrument).
- Eyebrows/section labels are uppercase mono with wide tracking.
- Numbers use fixed decimals: price `f2` (2dp), MA/axis `f1` (1dp).
- Signed values use a true minus `−` (U+2212), e.g. `−2.15%`, `+2.29`.

---

## 3. Spacing, radius, layout

- **Radii:** pills/tabs `6–9px` · cards/panels `12px` · desktop frame `16px` ·
  mobile device `46px` (screen `38px`).
- **Frames:** desktop trading surface is `1280×800`; mobile device is
  `390×844` with a `118×26` notch.
- **App padding:** `clamp(16px, 4vw, 48px)`.
- **Gaps:** tab groups `6px`; stat/data rows `9–14px`; major sections `26–40px`.
- **Dividers:** 1px `borderSoft`; grid cells are separated by a 1px gap over a
  `borderSoft` background (hairline grid), not borders.

### Responsive
Single responsive app, switched at **1024px**:
- ≥1024px → **DesktopView** (chart + 300px quote/signal sidebar + 3-up indicator row).
- <1024px → **MobileView** (notched device: header → price → period tabs →
  chart → indicator block → 4-up stat grid).

---

## 4. Components

### Tabs (`.tab`, period selector)
Mono, transparent by default (`muted2`), accent treatment when `--on`.
`transition: all .12s ease`; hover lifts text to `textSoft`.

### Indicator tabs (`.itab`, 成交量/MACD/RSI)
Smaller variant of `.tab` (11px, `4px 12px`, radius 6) — no box-shadow glow.

### Buttons
| | Style |
|--|-------|
| **買進 / Buy** (`.btn-buy`) | solid `up` fill, text `#042016`, no border |
| **賣出 / Sell** (`.btn-sell`) | `rgba(223,91,91,.08)` fill, `rgba(223,91,91,.5)` border, `down` text |
Both: 600 weight UI font, radius 9, `flex:1` so they pair evenly.

### Pills
- **Change pill:** mono, 1px hued border + `.12` hued fill, radius 6. Hue follows direction.
- **Signal chip:** label + value, `.10` hued fill, radius 4, tight `2px 8px`.

### Cards / panels
`panel` bg, 1px `border`, radius 12, padding ~18px. Header = uppercase mono
`muted2` label with `.16em` tracking.

### Status accents
Brand dot: `7–9px` cyan circle with `box-shadow: 0 0 10px accent` — the one
decorative glow allowed in chrome.

---

## 5. Charts (canvas, flat 2D)

Pure draw functions in `app/src/charts/`; React wrappers handle DPR scaling and
`ResizeObserver` redraw via `useCanvas`.

- **Candles:** body = open→close rect in up/down hue; wick = high→low 1px line.
  Body width ≈ 62% of column. No glow.
- **Overlays:** MA20 then MA5 polylines (`1.6px`, round joins), drawn over candles.
- **Grid:** `grid` color, 4 horizontal × 5 vertical divisions.
- **Padding:** main chart `L8 R46 T16 B22` (right gutter reserves the price axis).
- **Sub-charts:**
  - 成交量 — bars in up/down hue at `0.82` alpha.
  - MACD — histogram (up/down) + DIF (`ma5`) / DEA (`ma20`) lines around a zero baseline.
  - RSI(14) — accent line with dashed 30/70 guides and a solid 50 midline.
- **Axes:** price ticks right-aligned mono `muted2`; time axis bottom
  (desktop: 月份, mobile: 週).

**Chart rules**
- Flat only in this app — the `shadowBlur` glow path stays off (`flat` mode).
- Color encodes direction, never identity. MA lines are the exception and own
  amber/steel so they read apart from up/down.
- All numeric labels overlaid on charts are mono and `pointer-events:none`.

---

## 6. Voice & locale

- Interface language: Traditional Chinese (zh-Hant); tickers/codes Latin mono.
- Convention is **US-market 綠漲紅跌** (green up, red down) — deliberately
  opposite the CN/TW convention. Keep it consistent everywhere.
- Tone: terse, instrument-like. Labels are 2–4 characters (開盤 / 最高 / 成交量).

---

## 7. Do / Don't

**Do**
- Reserve cyan for the single active element on screen.
- Keep every datum in JetBrains Mono with fixed decimals.
- Layer surfaces with hairline `borderSoft` dividers.
- Keep candles and bars flat; let the accent be the only light source.

**Don't**
- Add a second accent hue or use cyan for non-interactive decoration.
- Put glow on charts, body text, or resting (unselected) controls.
- Mix up/down hues into anything that isn't directional data.
- Set prices/percentages in the UI font.
