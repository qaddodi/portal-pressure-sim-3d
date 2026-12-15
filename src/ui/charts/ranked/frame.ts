// The ranked chart as a frame: a name, a track from zero, a bar from the ring to the dot, the dot's value beside it and the change at the right. Colours are the look's tokens (the
// same ones the plane uses for its points), sizes are the card's type; every word is measured, so none is cut or shrunk to fit.
import type { ChartCtx } from '../Chart.tsx';
import { measure } from '../measure.ts';
import type { Frame, Shape } from '../scene.ts';
import { changeText, paperChangeText, paperRow, rankedMax, rankedWords, type RankedRow } from './model.ts';

export function rankedFrame(given: readonly RankedRow[], c: ChartCtx): Frame {
  // (on paper every pressure prints whole, each rounded once from the model's own number, the change the difference of the two printed: model.ts paperRow)
  const rows = c.paper ? given.map(paperRow) : given, chg = c.paper ? paperChangeText : changeText, num = (v: number): string => (c.paper ? String(v) : v.toFixed(1));
  const W = Math.max(280, c.w), f = c.type.sm, pal = c.pal;
  const rh = Math.round(f * 2.9), top = Math.round(f * 1.9), bot = Math.round(f * 2.4), gap = Math.round(f * 0.8);
  const nameW = Math.min(W * 0.34, Math.max(0, ...rows.map((r) => measure(r.name, f, 600))) + gap);
  const chgW = Math.min(W * 0.36, Math.max(0, ...rows.map((r) => measure(chg(r), f, 600))) + gap);
  const x0 = nameW, x1 = Math.max(x0 + 60, W - chgW - gap), max = rankedMax(rows);
  const X = (v: number) => x0 + ((x1 - x0) * v) / max;
  const H = top + rows.length * rh + bot;
  const text = pal.tok('text'), mute = pal.tok('text-2'), faint = pal.tok('text-3'), grid = pal.tok('grid'), accent = pal.tok('accent'), surface = pal.tok('surface');
  const shapes: Shape[] = [];
  // (on paper a word on a gridline carries a halo in the ground's colour, so no rule runs through it)
  const halo = c.paper ? { color: surface, w: 3 } : undefined;
  for (let v = 0; v <= max; v += 5) {
    shapes.push({ k: 'line', x1: X(v), y1: top - 6, x2: X(v), y2: top + rows.length * rh, pen: { color: grid, w: 1 } });
    shapes.push({ k: 'text', x: X(v), y: top + rows.length * rh + f * 1.25, s: String(v), size: f, color: mute, anchor: 'middle', baseline: 'alphabetic' });
  }
  shapes.push({ k: 'text', x: x0, y: H - Math.ceil(f * 0.3), s: 'PPG, mmHg', size: f, color: mute, anchor: 'start', baseline: 'alphabetic' });
  const sameFrom = rows.length > 0 && rows.every((r) => r.from === rows[0]!.from);
  if (sameFrom) {
    const x = X(rows[0]!.from);
    shapes.push({ k: 'line', x1: x, y1: top - 6, x2: x, y2: top + rows.length * rh, pen: { color: faint, w: 1.5, dash: [4, 4] } });
    shapes.push({ k: 'text', x, y: top - 12, s: `Before ${num(rows[0]!.from)}`, size: f, weight: 600, color: mute, anchor: 'middle', baseline: 'alphabetic', ...(halo ? { halo } : {}) });
  }
  const r = Math.round(f * 0.5);
  rows.forEach((row, i) => {
    const cy = top + i * rh + rh / 2;
    shapes.push({ k: 'text', x: 0, y: cy, s: row.name, size: f, weight: 600, color: text, anchor: 'start', baseline: 'middle' });
    shapes.push({ k: 'line', x1: X(row.to), y1: cy, x2: X(row.from), y2: cy, pen: { color: pal.alpha(accent, 0.55), w: Math.max(4, Math.round(f * 0.4)), cap: 'round' } });
    shapes.push({ k: 'circle', cx: X(row.from), cy, r, fill: surface, pen: { color: faint, w: 2 } });
    shapes.push({ k: 'circle', cx: X(row.to), cy, r: r + 1, fill: accent });
    shapes.push({ k: 'text', x: X(row.to) - r - 8, y: cy, s: num(row.to), size: f, weight: 600, color: text, anchor: 'end', baseline: 'middle', ...(halo ? { halo } : {}) });
    shapes.push({ k: 'text', x: W, y: cy, s: chg(row), size: f, weight: 600, color: text, anchor: 'end', baseline: 'middle' });
  });
  return { w: W, h: H, shapes, label: rankedWords(given) };
}
