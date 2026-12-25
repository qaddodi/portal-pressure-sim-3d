// The painter the capture shares (ui/capture/capture-dom.ts): items read off the screen (figure-image.ts `Item`: boxes, paths, lines, words) drawn on one flat canvas, once, on a tap,
// never per frame. Save figure and its own reader were taken out (review 4 Dec, E-24: no menu had held it since 1 Dec); the capture is the one picture of the figure.
import type { Item, Paint } from './figure-image.ts';

const gradient = (g: CanvasRenderingContext2D, p: Exclude<Paint, string>, x: number, y: number, w: number, h: number): CanvasGradient => {
  const a = (p.angle * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), len = Math.abs(w * dx) + Math.abs(h * dy), cx = x + w / 2, cy = y + h / 2;
  const grad = g.createLinearGradient(cx - (dx * len) / 2, cy - (dy * len) / 2, cx + (dx * len) / 2, cy + (dy * len) / 2);
  for (const [at, c] of p.stops) { try { grad.addColorStop(Math.max(0, Math.min(1, at)), c); } catch { /* a colour the canvas will not read */ } }
  return grad;
};
const rounded = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); if (r > 0 && g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };

/** Draws the items on `g`, whose transform already maps CSS px (the stage's corner is the origin) onto the picture. */
export function paintItems(g: CanvasRenderingContext2D, items: Item[]): void {
  g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  for (const i of items) {
    g.save();
    g.globalAlpha = i.alpha;
    if (i.clip) { g.translate(i.clip.x, i.clip.y); g.clip(new Path2D(i.clip.d)); g.translate(-i.clip.x, -i.clip.y); }
    if (i.k === 'box') {
      rounded(g, i.x, i.y, i.w, i.h, i.r);
      if (i.fill) { g.fillStyle = typeof i.fill === 'string' ? i.fill : gradient(g, i.fill, i.x, i.y, i.w, i.h); g.fill(); }
      if (i.bw > 0) { rounded(g, i.x + i.bw / 2, i.y + i.bw / 2, i.w - i.bw, i.h - i.bw, Math.max(0, i.r - i.bw / 2)); g.strokeStyle = i.bc; g.lineWidth = i.bw; g.stroke(); }
    } else if (i.k === 'path') {
      g.transform(...i.m);
      const p = new Path2D(i.d);
      if (i.fill) { g.fillStyle = i.fill; g.fill(p); }
      if (i.stroke && i.sw > 0) { g.strokeStyle = i.stroke; g.lineWidth = i.sw; g.lineJoin = i.join as CanvasLineJoin; g.lineCap = i.cap as CanvasLineCap; g.stroke(p); }
    } else if (i.k === 'line') {
      g.strokeStyle = i.color; g.lineWidth = i.w; g.beginPath(); g.moveTo(i.x1, i.y1); g.lineTo(i.x2, i.y2); g.stroke();
    } else {
      g.font = i.font;
      if (i.spacing) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${i.spacing}px`;
      if (i.rot) { const cx = i.x + i.w / 2; g.translate(cx, i.y); g.rotate(i.rot); g.translate(-cx, -i.y); }
      // (a CSS or SVG text stroke of width W is centred on the letter edge and laid under the fill, so W/2 shows outside the letters.
      // A canvas stroke is centred the same way, so it takes W as it stands: 2W drew a halo twice as thick as the live app's)
      if (i.haloW > 0 && i.halo) { g.strokeStyle = i.halo; g.lineWidth = i.haloW; g.strokeText(i.text, i.x, i.y); }
      g.fillStyle = i.fill; g.fillText(i.text, i.x, i.y);
    }
    g.restore();
  }
}
