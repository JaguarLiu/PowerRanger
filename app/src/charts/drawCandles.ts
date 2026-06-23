import type { Candle } from '../data/candles';
import { smaArr } from '../data/candles';
import type { ChartTheme } from '../theme';

function polyline(
  ctx: CanvasRenderingContext2D,
  arr: (number | null)[],
  xf: (i: number) => number,
  yf: (v: number) => number | null,
  color: string,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  let started = false;
  arr.forEach((v, i) => {
    if (v == null) {
      started = false;
      return;
    }
    const y = yf(v);
    if (y == null) {
      started = false;
      return;
    }
    const x = xf(i);
    if (!started) {
      ctx.moveTo(x, y);
      started = true;
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();
}

/** Flat 2D candlestick chart with MA5/MA20 overlay. Ported from drawCandles2D. */
export function drawCandles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  data: Candle[],
  TH: ChartTheme,
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = TH.chartBg;
  ctx.fillRect(0, 0, w, h);
  const n = data.length;
  const padL = 8;
  const padR = 46;
  const padT = 16;
  const padB = 22;
  const iw = w - padL - padR;
  const ih = h - padT - padB;

  let lo = Infinity;
  let hi = -Infinity;
  data.forEach((d) => {
    lo = Math.min(lo, d.l);
    hi = Math.max(hi, d.h);
  });
  const pad = (hi - lo) * 0.06;
  lo -= pad;
  hi += pad;

  const xAt = (i: number) => padL + (i + 0.5) * (iw / n);
  const yAt = (p: number) => padT + ih - ((p - lo) / (hi - lo)) * ih;

  ctx.strokeStyle = TH.grid;
  ctx.lineWidth = 1;
  for (let k = 0; k <= 4; k++) {
    const y = padT + (ih / 4) * k;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
  }
  for (let k = 0; k <= 5; k++) {
    const x = padL + (iw / 5) * k;
    ctx.beginPath();
    ctx.moveTo(x, padT);
    ctx.lineTo(x, padT + ih);
    ctx.stroke();
  }

  const bw = Math.max(1.5, (iw / n) * 0.62);
  data.forEach((d, i) => {
    const up = d.c >= d.o;
    const col = up ? TH.up : TH.down;
    const x = xAt(i);
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, yAt(d.h));
    ctx.lineTo(x, yAt(d.l));
    ctx.stroke();
    const yo = yAt(d.o);
    const yc = yAt(d.c);
    const top = Math.min(yo, yc);
    const bh = Math.max(1, Math.abs(yc - yo));
    ctx.fillRect(x - bw / 2, top, bw, bh);
  });

  const closes = data.map((d) => d.c);
  polyline(ctx, smaArr(closes, 20), xAt, (v) => yAt(v), TH.ma20);
  polyline(ctx, smaArr(closes, 5), xAt, (v) => yAt(v), TH.ma5);
}
