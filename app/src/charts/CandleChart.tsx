import type { CSSProperties } from 'react';
import type { Candle } from '../data/candles';
import { chartTheme } from '../theme';
import { drawCandles } from './drawCandles';
import { useCanvas } from './useCanvas';

interface Props {
  data: Candle[];
  style?: CSSProperties;
}

export function CandleChart({ data, style }: Props) {
  const ref = useCanvas((ctx, w, h) => drawCandles(ctx, w, h, data, chartTheme), [data]);
  return <canvas ref={ref} style={{ display: 'block', width: '100%', height: '100%', ...style }} />;
}
