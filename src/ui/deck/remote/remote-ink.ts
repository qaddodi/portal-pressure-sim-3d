// The pen of the iPhone remote (docs/approved/lecture-remote.md): strokes on a clear canvas, drawn as they arrive. The computer lays it over the talk, the phone over its picture.
import { clock, type TimerId } from '../../../clock/frame.ts';

const FADE_MS = 240;   // lint-ok motion-literal: the wait for the stylesheet's own fade (--d-small) before the strokes are thrown away

export interface Ink {
  /** A point of a stroke, in the canvas's own CSS px; `start` begins one. */
  point(x: number, y: number, start: boolean): void;
  /** Fades the strokes out. */
  clear(): void;
}

export function createInk(canvas: HTMLCanvasElement, size: () => { width: number; height: number }): Ink {
  let x = 0, y = 0, any = false, wiping: TimerId | null = null;
  const wipe = (): void => {
    clock.cancel(wiping); wiping = null; any = false;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    canvas.style.opacity = '';
  };
  return {
    point(px, py, start) {
      if (wiping !== null) wipe();
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      // (the canvas is sized when a first stroke lands on it, and again if the screen has changed since)
      const s = size(), dpr = window.devicePixelRatio || 1, w = Math.round(s.width * dpr), h = Math.round(s.height * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; any = false; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // (the pen is set up as a stroke starts; the context keeps it for the stroke's other points)
      if (start || !any) {
        ctx.lineCap = ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(2.5, s.height * 0.007);
        const red = getComputedStyle(canvas).getPropertyValue('--laser');   // lint-ok layout-read: once a stroke, on a message, never per frame
        ctx.strokeStyle = ctx.fillStyle = red;
      }
      ctx.beginPath();
      if (start || !any) { ctx.arc(px, py, ctx.lineWidth / 2, 0, 2 * Math.PI); ctx.fill(); } else { ctx.moveTo(x, y); ctx.lineTo(px, py); ctx.stroke(); }
      x = px; y = py; any = true;
    },
    clear() {
      if (!any || wiping !== null) return;
      canvas.style.opacity = '0';
      wiping = clock.afterReal(wipe, FADE_MS, 'remote-ink');
    },
  };
}
