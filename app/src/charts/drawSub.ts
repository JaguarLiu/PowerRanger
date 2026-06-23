import type { Candle } from '../data/candles';
import { emaArr, rsiArr } from '../data/candles';
import type { ChartTheme } from '../theme';
import type { Indicator } from '../data/symbols';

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

/** Flat 2D sub-chart: volume / MACD / RSI. Ported from drawSub (flat mode). */
export function drawSub(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  type: Indicator,
  data: Candle[],
  TH: ChartTheme,
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = TH.chartBg;
  ctx.fillRect(0, 0, w, h);
  const n = data.length;
  const padL = 10;
  const padR = 10;
  const padT = 14;
  const padB = 6;
  const iw = w - padL - padR;
  const xAt = (i: number) => padL + (i + 0.5) * (iw / n);
  ctx.font = "9px 'JetBrains Mono', monospace";

  if (type === 'vol') {
    const vols = data.map((d) => d.v);
    const mx = Math.max.apply(null, vols);
    const bw = Math.max(1.5, (iw / n) * 0.58);
    data.forEach((d, i) => {
      const up = d.c >= d.o;
      const bh = (d.v / mx) * (h - padT - padB);
      ctx.fillStyle = up ? TH.up : TH.down;
      ctx.globalAlpha = 0.82;
      ctx.fillRect(xAt(i) - bw / 2, h - padB - bh, bw, bh);
    });
    ctx.globalAlpha = 1;
  } else if (type === 'macd') {
    const closes = data.map((d) => d.c);
    const e12 = emaArr(closes, 12);
    const e26 = emaArr(closes, 26);
    const dif = closes.map((_, i) => e12[i] - e26[i]);
    const dea = emaArr(dif, 9);
    const hist = dif.map((v, i) => v - dea[i]);
    const mx = Math.max.apply(null, dif.concat(dea, hist).map(Math.abs)) || 1;
    const mid = padT + (h - padT - padB) / 2;
    const sc = (h - padT - padB) / 2 / mx;
    ctx.strokeStyle = TH.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, mid);
    ctx.lineTo(w - padR, mid);
    ctx.stroke();
    const bw = Math.max(1.5, (iw / n) * 0.5);
    hist.forEach((v, i) => {
      const up = v >= 0;
      const bh = v * sc;
      ctx.fillStyle = up ? TH.up : TH.down;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(xAt(i) - bw / 2, mid - Math.max(bh, 0), bw, Math.abs(bh));
    });
    ctx.globalAlpha = 1;
    polyline(ctx, dif, xAt, (v) => mid - v * sc, TH.ma5);
    polyline(ctx, dea, xAt, (v) => mid - v * sc, TH.ma20);
  } else {
    const closes = data.map((d) => d.c);
    const rsi = rsiArr(closes, 14);
    const top = padT;
    const bot = h - padB;
    const yAt = (v: number) => bot - (v / 100) * (bot - top);
    [30, 50, 70].forEach((g) => {
      ctx.strokeStyle = TH.grid;
      ctx.setLineDash(g === 50 ? [] : [3, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, yAt(g));
      ctx.lineTo(w - padR, yAt(g));
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.fillStyle = TH.grid;
    ctx.fillText('70', w - padR - 16, yAt(70) - 3);
    ctx.fillText('30', w - padR - 16, yAt(30) - 3);
    polyline(ctx, rsi, xAt, (v) => yAt(v), TH.accent);
  }
}
