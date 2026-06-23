import type { CSSProperties } from 'react';
import type { Candle } from '../data/candles';
import type { Indicator } from '../data/symbols';
import { chartTheme } from '../theme';
import { drawSub } from './drawSub';
import { useCanvas } from './useCanvas';

interface Props {
  data: Candle[];
  type: Indicator;
  style?: CSSProperties;
}

export function SubChart({ data, type, style }: Props) {
  const ref = useCanvas((ctx, w, h) => drawSub(ctx, w, h, type, data, chartTheme), [data, type]);
  return <canvas ref={ref} style={{ display: 'block', width: '100%', height: '100%', ...style }} />;
}
