// The wrap design for the figures of the Lecture notes (owner, 13 Dec 2026: "Mock nicer notes that overlay text on the figures without a harsh transition ... Like text moves around figure and
// no harsh transitions like squares inside it figure"; he picked direction A, Wrap, of /mnt/project-files/notes-design-13dec/). Two pure steps, judged in node over synthetic pictures:
//
// 1. figureAlpha: a figure is drawn on the stage's own ground, so it has a box (the ground's tint against the paper's white). The alpha says where the figure is: 1 on and just around
//    what is drawn, falling to 0 over a soft margin, and to 0 again over a feather at the picture's own edge. The ground far from anything drawn goes to paper, so no square is left.
// 2. wrapRows: where the figure ends on each row, as a fraction of its width (what is drawn and its names), which the notes lay their lines against, line by line (notes-wrap.ts).
//
// The browser's part is only the pixel read (in-app.ts: a small copy of the picture) and the PNG that carries the alpha; the numbers are all here.
import type { Item, Box } from '../../shell/figure-image.ts';
import { figureItems } from '../../shell/figure-image.ts';

/** The width of the grid the picture is judged on, cells: the picture is read as a small copy, and the alpha is a small picture that the page stretches (smoothly) over the figure. */
export const GRID_W = 144;
/** How many rows the figure's outline is kept in (the notes lay their lines against these). */
export const ROWS = 48;
/** A pixel is drawn when any channel differs from the ground by more than this (of 255): a ground's own faint shading is not drawn. */
const DRAWN = 17;
/** The wash around what is drawn (fraction of the grid's width, kept past the drawn pixels, then the soft fall) and the feather at the picture's own edge (fraction of its shorter side).
 *  (owner, 13 Dec 2026, on the first build: "the fade should be more spread out"; at 0.04 and 0.09 an organ cut by the crop ended in a near-straight edge, so both falls are about twice as long) */
const KEEP = 0.025, FALL = 0.075, FEATHER = 0.2;
/** Where the outline is read: the alpha above this is what is drawn (and the little kept round it). The fade lives in the air between it and the words, never in the outline (notes critique,
 *  13 Dec 2026, rec 2: read at 0.18, far out in the fade, every line beside a figure started at a different place). */
export const EDGE = 0.6;

export type Rgb = readonly [number, number, number];
export interface Pixels { data: ArrayLike<number>; w: number; h: number }

/** A CSS colour as the canvas hands it back: #rrggbb, #rgb, rgb() or rgba(); null for anything else. */
export function parseColour(c: string): Rgb | null {
  const s = c.trim();
  let m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) { const v = parseInt(m[1]!, 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [parseInt(m[1]! + m[1]!, 16), parseInt(m[2]! + m[2]!, 16), parseInt(m[3]! + m[3]!, 16)];
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  return m ? [Math.round(Number(m[1])), Math.round(Number(m[2])), Math.round(Number(m[3]))] : null;
}

/** A gentle ease: flat at both ends, so a fade has no visible start or end (Perlin's smootherstep). */
const softer = (t: number): number => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (6 * x - 15) + 10); };

/** A box blur of one radius along rows (`horizontal`) or columns, in place on a copy; the edge counts as the nearest cell. */
function blur(a: Float32Array, w: number, h: number, r: number, horizontal: boolean): Float32Array {
  if (r < 1) return a;
  const out = new Float32Array(a.length), n = 2 * r + 1, len = horizontal ? w : h, lines = horizontal ? h : w;
  for (let l = 0; l < lines; l++) {
    const at = (i: number): number => a[horizontal ? l * w + Math.min(len - 1, Math.max(0, i)) : Math.min(len - 1, Math.max(0, i)) * w + l]!;
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += at(i);
    for (let i = 0; i < len; i++) {
      out[horizontal ? l * w + i : i * w + l] = sum / n;
      sum += at(i + r + 1) - at(i - r);
    }
  }
  return out;
}
/** The largest value within `r` along rows then columns (the drawn pixels grown by `r`). */
function grow(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const pass = (src: Float32Array, horizontal: boolean): Float32Array => {
    const out = new Float32Array(src.length), len = horizontal ? w : h, lines = horizontal ? h : w;
    for (let l = 0; l < lines; l++) for (let i = 0; i < len; i++) {
      let m = 0;
      for (let k = Math.max(0, i - r); k <= Math.min(len - 1, i + r) && !m; k++) m = src[horizontal ? l * w + k : k * w + l]!;
      out[horizontal ? l * w + i : i * w + l] = m;
    }
    return out;
  };
  return pass(pass(a, true), false);
}

/** Where the figure is, 0 to 1 a cell: what is drawn (anything that differs from the ground), a soft margin round it, and a feather at the picture's edge. Row by row, w x h cells. */
export function figureAlpha(px: Pixels, ground: Rgb): Float32Array {
  const { w, h, data } = px, n = w * h;
  const drawn = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const d = Math.max(Math.abs(data[i * 4]! - ground[0]), Math.abs(data[i * 4 + 1]! - ground[1]), Math.abs(data[i * 4 + 2]! - ground[2]));
    drawn[i] = d > DRAWN && (data[i * 4 + 3] ?? 255) > 8 ? 1 : 0;
  }
  const keep = Math.max(1, Math.round(w * KEEP)), fall = Math.max(1, Math.round(w * FALL));
  // (grown by `keep`, then blurred twice over `fall` each way: 1 inside and just outside what is drawn, 0 a little past it, a smooth slope between)
  let wash = grow(drawn, w, h, keep);
  for (let k = 0; k < 2; k++) wash = blur(blur(wash, w, h, fall, true), w, h, fall, false);
  const feather = Math.max(2, FEATHER * Math.min(w, h)), out = new Float32Array(n);
  // (the picture's own edge fades along each side on its own and the two multiply, so a corner rounds off softly rather than meeting in a crease)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ex = Math.min(x + 0.5, w - x - 0.5) / feather, ey = Math.min(y + 0.5, h - y - 0.5) / feather;
    out[y * w + x] = softer((wash[y * w + x]! - 0.05) / 0.55) * softer(ex) * softer(ey);
  }
  return out;
}

/** How close to the ground a pixel is still ground, of 255 (it turns to paper white), and how far it is when its own colour is back in full (notes critique 13 Dec, rec 8). */
export const GROUND_WHITE = 6, GROUND_FULL = 28;

/** The print copy's pixels with the stage's ground turned to paper white, in place: a pixel within GROUND_WHITE of the ground is white, its own colour comes back smoothly by GROUND_FULL.
 *  The fade then softens only the drawing's cut edges, never a beige halo of the stage's ground round each figure, which ended in a soft rectangle (critique rec 8). */
export function whitenGround(data: { length: number; [i: number]: number }, ground: Rgb): void {
  const span = GROUND_FULL - GROUND_WHITE;
  for (let i = 0; i + 3 < data.length; i += 4) {
    const d = Math.max(Math.abs(data[i]! - ground[0]), Math.abs(data[i + 1]! - ground[1]), Math.abs(data[i + 2]! - ground[2]));
    if (d >= GROUND_FULL) continue;
    const t = d <= GROUND_WHITE ? 0 : softer((d - GROUND_WHITE) / span);
    for (let c = 0; c < 3; c++) data[i + c] = Math.round(255 + (data[i + c]! - 255) * t);
  }
}

/** A name on the figure, as a fraction of the picture: its left, top, right and bottom. */
export type Rect = readonly [number, number, number, number];

/** The names that stand on the figure, as rectangles in the picture's own 0..1 (their text's width, and the height of their type). A rotated name is kept as its whole bounding box. */
export function nameRects(items: Item[], stage: Box): Rect[] {
  const out: Rect[] = [];
  for (const i of figureItems(items, stage)) {
    if (i.k !== 'text' || !i.text.trim()) continue;
    const hgt = Number(/([\d.]+)px/.exec(i.font)?.[1] ?? 12) * 1.1;
    const x0 = i.x - stage.x, y0 = i.y - stage.y - hgt / 2;
    const pts = i.rot ? [[0, 0], [i.w, 0], [i.w, hgt], [0, hgt]].map(([a, b]) => [x0 + a! * Math.cos(i.rot) - b! * Math.sin(i.rot), y0 + a! * Math.sin(i.rot) + b! * Math.cos(i.rot)] as const) : null;
    const xs = pts ? pts.map((p) => p[0]) : [x0, x0 + i.w], ys = pts ? pts.map((p) => p[1]) : [y0, y0 + hgt];
    out.push([Math.min(...xs) / stage.w, Math.min(...ys) / stage.h, Math.max(...xs) / stage.w, Math.max(...ys) / stage.h]);
  }
  return out;
}

/** Where the figure ends on each of `rows` bands down its height: the right-most place with alpha over EDGE, or covered by a name, as a fraction of its width (0 where the band holds nothing). */
export function wrapRows(alpha: Float32Array, w: number, h: number, names: readonly Rect[] = [], rows = ROWS): number[] {
  const out: number[] = [];
  for (let r = 0; r < rows; r++) {
    const y0 = Math.floor((r / rows) * h), y1 = Math.max(y0 + 1, Math.ceil(((r + 1) / rows) * h));
    let right = -1;
    for (let y = y0; y < y1 && y < h; y++) for (let x = w - 1; x > right; x--) if (alpha[y * w + x]! > EDGE) { right = x; break; }
    let end = right < 0 ? 0 : (right + 1) / w;
    for (const [nx0, ny0, nx1, ny1] of names) if (ny1 > r / rows && ny0 < (r + 1) / rows && nx1 > 0 && nx0 < 1) end = Math.max(end, Math.min(1, nx1));
    out.push(Math.round(end * 100) / 100);
  }
  return out;
}

/** The outline kept on the SVG (`data-wrap`) and read back by the notes. */
export const wrapAttr = (rows: readonly number[]): string => rows.join(',');
export function parseWrapAttr(s: string | null | undefined): number[] | null {
  if (!s || !/^[\d.]+(,[\d.]+)*$/.test(s)) return null;
  const rows = s.split(',').map(Number);
  return rows.length >= 8 && rows.every((v) => v >= 0 && v <= 1) && rows.some((v) => v > 0) ? rows : null;
}
