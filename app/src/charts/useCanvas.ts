import { useEffect, useRef } from 'react';

type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/**
 * Wires a canvas ref to a draw fn: handles devicePixelRatio scaling and
 * redraws on mount, on every dependency change, and on element resize.
 */
export function useCanvas(draw: DrawFn, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  // Keep latest draw without re-subscribing the ResizeObserver each render.
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 300;
      const h = canvas.clientHeight || 110;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRef.current(ctx, w, h);
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return ref;
}
