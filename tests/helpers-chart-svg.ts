// The reading of a printed chart's markup, shared by the label checks (tests/notes-chart-labels.test.ts, tests/notes-chart-names.test.ts): every word's box, every rule, every guide line.
import { measure } from '../src/ui/charts/measure.ts';

export interface Box { x0: number; y0: number; x1: number; y1: number; s: string; halo: boolean }
export const num = (a: string, k: string): number => Number(new RegExp(`(?:^|\\s)${k}="([-\\d.]+)"`).exec(a)?.[1]);
export const str = (a: string, k: string): string | undefined => new RegExp(`(?:^|\\s)${k}="([^"]*)"`).exec(a)?.[1];
export const unesc = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

/**
 * The boxes of a picture's words, a halo's twin (same words, same place, drawn with a stroke) counted once,
 * a word turned a quarter (the unit up an axis) as its box on its side, another turn skipped.
 */
export function wordBoxes(svg: string): Box[] {
  const out: Box[] = [], seen = new Map<string, Box>();
  for (const m of svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
    const a = m[1]!, s = unesc(m[2]!), size = num(a, 'font-size'), x = num(a, 'x'), y = num(a, 'y');
    // (a word at no opacity is not on the page: a reading the card fades in when it is shown)
    if (/ (?:fill-)?opacity="0"/.test(` ${a}`)) continue;
    // (a word set in mathematical italics has no measure here: its glyphs are the equation's own)
    if (/[\u{1D400}-\u{1D7FF}]/u.test(s)) continue;
    if (!s.trim() || !Number.isFinite(x) || !Number.isFinite(y)) continue;
    const turn = /transform="rotate\((-?[\d.]+) /.exec(a)?.[1];
    // (a word turned up an axis, the unit: its em box stands on its side, reading up from its place when it starts there, and the gutter's axis numbers must clear it: gastric varices Fig. 4, 15 Dec)
    if (turn && Math.abs(Math.abs(Number(turn)) - 90) < 0.5) {
      const w = measure(s, size, Number(str(a, 'font-weight') ?? 500)), an = str(a, 'text-anchor') ?? 'start', up = Number(turn) < 0;
      const along0 = an === 'middle' ? -w / 2 : an === 'end' ? -w : 0;
      const [y0, y1] = up ? [y - (along0 + w), y - along0] : [y + along0, y + along0 + w];
      out.push({ x0: x - 0.5 * size, x1: x + 0.5 * size, y0, y1, s, halo: false });
      continue;
    }
    if (/ transform="[^"]*rotate/.test(` ${a}`)) continue;
    const key = `${x}|${y}|${s}`;
    // (a word with a halo is two texts, the first drawn with a stroke in the ground's colour: the halo breaks any line behind the word, so a rule behind such a word does not strike it)
    if (seen.has(key)) { if (/ stroke="/.test(` ${a}`)) seen.get(key)!.halo = true; continue; }
    const w = measure(s, size, Number(str(a, 'font-weight') ?? 500)), an = str(a, 'text-anchor') ?? 'start', x0 = an === 'end' ? x - w : an === 'middle' ? x - w / 2 : x;
    const mid = str(a, 'dominant-baseline') === 'central' || str(a, 'dominant-baseline') === 'middle';
    // (the ink of a line of type: its cap height and its descender, not the em box: a line's box is 0.72 above its baseline and 0.2 below)
    const box: Box = { x0, x1: x0 + w, y0: mid ? y - 0.36 * size : y - 0.72 * size, y1: mid ? y + 0.36 * size : y + 0.2 * size, s, halo: / stroke="/.test(` ${a}`) };
    seen.set(key, box);
    out.push(box);
  }
  return out;
}
/** The straight rules of a picture: its lines, and its rects thin enough to be rules (a gridline drawn as a one-pixel box). */
export function ruleSegs(svg: string): { x0: number; y0: number; x1: number; y1: number; dashed?: boolean }[] {
  const out: { x0: number; y0: number; x1: number; y1: number; dashed?: boolean }[] = [];
  // (a thick line is a bar or a band, not a rule: a rule is a hairline)
  for (const m of svg.matchAll(/<line ([^>]*)\/>/g)) {
    if (num(m[1]!, 'stroke-width') > 2.5) continue;
    out.push({ x0: num(m[1]!, 'x1'), y0: num(m[1]!, 'y1'), x1: num(m[1]!, 'x2'), y1: num(m[1]!, 'y2'), dashed: !!str(m[1]!, 'stroke-dasharray') });
  }
  for (const m of svg.matchAll(/<rect ([^>]*)\/>/g)) {
    const x = num(m[1]!, 'x'), y = num(m[1]!, 'y'), w = num(m[1]!, 'width'), h = num(m[1]!, 'height');
    if (w >= 8 && h <= 1.6) out.push({ x0: x, y0: y + h / 2, x1: x + w, y1: y + h / 2 });
    else if (h >= 8 && w <= 1.6) out.push({ x0: x + w / 2, y0: y, x1: x + w / 2, y1: y + h });
  }
  return out.filter((r) => [r.x0, r.y0, r.x1, r.y1].every(Number.isFinite));
}
/** The guide lines drawn as paths: an open path that is dashed or a hairline (a threshold, a drop line, a leader), as its straight pieces. A solid data line is not one. */
export function guideSegs(svg: string): { x0: number; y0: number; x1: number; y1: number }[] {
  const out: { x0: number; y0: number; x1: number; y1: number }[] = [];
  for (const m of svg.matchAll(/<path ([^>]*)\/>/g)) {
    const a = m[1]!, d = str(a, 'd') ?? '';
    if (/Z$/.test(d) || (str(a, 'fill') ?? 'none') !== 'none') continue;
    if (!(str(a, 'stroke-dasharray') || num(a, 'stroke-width') <= 1.2)) continue;
    const pts = [...d.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((q) => [Number(q[1]), Number(q[2])] as const);
    for (let i = 1; i < pts.length; i++) out.push({ x0: pts[i - 1]![0], y0: pts[i - 1]![1], x1: pts[i]![0], y1: pts[i]![1] });
  }
  return out;
}
/** Whether a straight piece passes through a word's box: it enters and leaves it (neither end inside), so a leader that ends at a word is not through it. */
export function strikes(r: { x0: number; y0: number; x1: number; y1: number }, b: Box): boolean {
  const inside = (x: number, y: number): boolean => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1;
  if (inside(r.x0, r.y0) || inside(r.x1, r.y1)) return false;
  // the piece clipped to the box shrunk by a pixel (Liang-Barsky)
  const bx0 = b.x0 + 1, bx1 = b.x1 - 1, by0 = b.y0 + 1, by1 = b.y1 - 1, dx = r.x1 - r.x0, dy = r.y1 - r.y0;
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, r.x0 - bx0], [dx, bx1 - r.x0], [-dy, r.y0 - by0], [dy, by1 - r.y0]] as const) {
    if (p === 0) { if (q < 0) return false; } else { const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); }
  }
  return t0 < t1 - 1e-6;
}
export const overlap = (a: Box, b: Box, pad = 0): boolean => a.x0 < b.x1 - pad && b.x0 < a.x1 - pad && a.y0 < b.y1 - pad && b.y0 < a.y1 - pad;
/** Whether a straight rule goes through a word's box, its ends past the box's edge (a rule that ends at a word, as a leader, is not through it). */
export function crosses(r: { x0: number; y0: number; x1: number; y1: number }, b: Box): boolean {
  const horiz = Math.abs(r.y1 - r.y0) < 0.5, vert = Math.abs(r.x1 - r.x0) < 0.5;
  // (a rule within a sliver of the box's top or bottom edge is touching the type's ascent or descent room, not through the letters)
  const m = 1 + 0.15 * (b.y1 - b.y0);
  if (horiz) return r.y0 > b.y0 + m && r.y0 < b.y1 - m && Math.min(r.x0, r.x1) < b.x0 + 1 && Math.max(r.x0, r.x1) > b.x1 - 1;
  if (vert) return r.x0 > b.x0 + 1 && r.x0 < b.x1 - 1 && Math.min(r.y0, r.y1) < b.y0 + 1 && Math.max(r.y0, r.y1) > b.y1 - 1;
  return false;
}

/** The straight pieces of a picture's data lines: open, unfilled paths drawn 1.8 px or heavier with three points or more (a curve, a trace, a course; not a leader, a guide or a bracket). */
export function dataSegs(svg: string): { x0: number; y0: number; x1: number; y1: number }[] {
  const out: { x0: number; y0: number; x1: number; y1: number }[] = [];
  for (const m of svg.matchAll(/<path ([^>]*)\/>/g)) {
    const a = m[1]!, d = str(a, 'd') ?? '';
    if (/Z$/.test(d) || (str(a, 'fill') ?? 'none') !== 'none' || !(num(a, 'stroke-width') >= 1.8) || str(a, 'stroke-dasharray')) continue;
    const pts = [...d.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((q) => [Number(q[1]), Number(q[2])] as const);
    if (pts.length < 3) continue;
    for (let i = 1; i < pts.length; i++) out.push({ x0: pts[i - 1]![0], y0: pts[i - 1]![1], x1: pts[i]![0], y1: pts[i]![1] });
  }
  return out;
}
/** Whether a straight piece enters a word's box, an end inside it or not (the box shrunk by a pixel): a data line on a word. */
export function touches(r: { x0: number; y0: number; x1: number; y1: number }, b: Box): boolean {
  const bx0 = b.x0 + 1, bx1 = b.x1 - 1, by0 = b.y0 + 1, by1 = b.y1 - 1, dx = r.x1 - r.x0, dy = r.y1 - r.y0;
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, r.x0 - bx0], [dx, bx1 - r.x0], [-dy, r.y0 - by0], [dy, by1 - r.y0]] as const) {
    if (p === 0) { if (q < 0) return false; } else { const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); }
  }
  return t0 <= t1;
}

/** A printed chart and the taller drawings it carries for the page to choose (`data-tall`, notes-charts.ts: the same chart drawn taller, its words kept): every one is a chart on paper and is judged. */
export function withTall(svg: string): string[] {
  const m = /^<svg data-tall="([^"]*)"/.exec(svg);
  if (!m) return [svg];
  try {
    const alts = JSON.parse(unesc(m[1]!)) as unknown;
    return [svg, ...(Array.isArray(alts) ? alts.filter((a): a is string => typeof a === 'string') : [])];
  } catch { return [svg]; }
}
