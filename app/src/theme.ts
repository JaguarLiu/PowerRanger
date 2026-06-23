/** Cyber Ice palette — ported from the candle-engine `cyberFlat` theme. */
export const theme = {
  pageBg: '#070d16',
  surface: '#0a1320',
  panel: '#08101c',
  border: '#122236',
  borderSoft: '#0f1c2d',
  accent: '#38c6ff',
  up: '#27b277',
  down: '#df5b5b',
  ma5: '#d9a13a',
  ma20: '#3a8fd4',
  grid: '#16283c',
  text: '#e8f2fb',
  textSoft: '#d4e3f0',
  muted: '#7089a0',
  muted2: '#5d7286',
  muted3: '#516576',
} as const;

export type Theme = typeof theme;

/** Chart-drawing subset, matching the engine's THEME shape. */
export interface ChartTheme {
  chartBg: string;
  up: string;
  down: string;
  ma5: string;
  ma20: string;
  accent: string;
  grid: string;
}

export const chartTheme: ChartTheme = {
  chartBg: theme.surface,
  up: theme.up,
  down: theme.down,
  ma5: theme.ma5,
  ma20: theme.ma20,
  accent: theme.accent,
  grid: theme.grid,
};
