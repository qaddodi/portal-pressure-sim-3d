// The figures' names at a print size (the two outside reviews, 13 Dec: names printed at 2.5 to 3.9 pt, "no label under 8 pt"). The app sets its names in screen pixels for the screen
// it is on, so a Mac's stage printed 100 mm wide prints them at a third of their screen size. svg.ts keeps each name (its words, its value and its unit, a chip's ground) as one group
// with its box; on paper each group is grown about its own middle toward NAME_PT, as far as it can without meeting another name, leaving the figure or reaching the words beside it.
// Pure: node tests it (tests/notes-figures.test.ts); notes-pages.ts reads the printed widths and lays the result on the groups.

/** A name's box on the stage and the size of its smallest letters, in the svg's units. */
export interface NameBox { x: number; y: number; w: number; h: number; f: number }
/** How a name is laid on paper: grown `k` times about its middle, then moved by `dx`, `dy` (svg units). */
export interface Grow { k: number; dx: number; dy: number }

/** The size a name's smallest letters are grown toward on paper, pt (reviews: 8 pt), */
export const NAME_PT = 8;
/** and the most a name is grown (a Mac's stage prints its names at a third of their size). */
export const GROW_MAX = 3;
/** The air kept round a grown name, mm. */
export const NAME_AIR_MM = 0.6;
const PT_MM = 25.4 / 72;

const over = (a: { x: number; y: number; w: number; h: number }, b: typeof a, pad: number): boolean =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

/**
 * Each name's growth on a figure `stage` units big printed at `unitMm` mm a unit. `right(y0, y1)` is how far right a name may reach between those heights (the words' edge beside a plate),
 * the stage's width by default; `left(y0, y1)` how far left (a plate at the right of the page), 0 by default. A name that met another name on the screen is held as it was against
 * that one only; one that cannot grow at all keeps its size.
 */
export function growNames(names: readonly NameBox[], stage: { w: number; h: number }, unitMm: number, right: (y0: number, y1: number) => number = () => stage.w,
  left: (y0: number, y1: number) => number = () => 0): Grow[] {
  if (!(unitMm > 0)) return names.map(() => ({ k: 1, dx: 0, dy: 0 }));
  const pad = NAME_AIR_MM / unitMm;
  const k = names.map((b) => Math.min(GROW_MAX, Math.max(1, (NAME_PT * PT_MM) / (b.f * unitMm))));
  const boxOf = (i: number): { x: number; y: number; w: number; h: number; dx: number; dy: number } => {
    const b = names[i]!, w = b.w * k[i]!, h = b.h * k[i]!, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    let x = cx - w / 2, y = cy - h / 2;
    y = Math.max(0, Math.min(stage.h - h, y));
    const r = Math.min(stage.w, right(y, y + h)), l = Math.max(0, left(y, y + h));
    x = Math.max(l, Math.min(r - w, x));
    return { x, y, w, h, dx: x - (cx - w / 2), dy: y - (cy - h / 2) };
  };
  // (a name too big for its room once moved in is made smaller until it fits)
  const fits = (i: number): boolean => {
    const o = boxOf(i);
    return o.x >= Math.max(0, left(o.y, o.y + o.h)) - 1e-6 && o.y >= -1e-6 && o.x + o.w <= Math.min(stage.w, right(o.y, o.y + o.h)) + 1e-6 && o.y + o.h <= stage.h + 1e-6;
  };
  names.forEach((_, i) => { while (k[i]! > 1 && !fits(i)) k[i] = Math.max(1, k[i]! * 0.95); });
  // (names that did not meet on the screen never meet on paper: both are made smaller, a little at a time, until they clear)
  const was = names.map((a, i) => names.map((b, j) => i !== j && over(a, b, 0)));
  // (the air kept between two names is never more than half what they had on the screen, so names set close can still grow)
  const gap = (a: NameBox, b: NameBox): number => Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));
  const air = names.map((a) => names.map((b) => Math.min(pad, Math.max(0, gap(a, b) / 2))));
  for (let round = 0; round < 60; round++) {
    let moved = false;
    const bs = names.map((_, i) => boxOf(i));
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        if (was[i]![j] || !over(bs[i]!, bs[j]!, air[i]![j]! - 1e-6)) continue;
        for (const m of [i, j]) if (k[m]! > 1) { k[m] = Math.max(1, k[m]! * 0.95); moved = true; }
      }
    }
    if (!moved) break;
  }
  return names.map((_, i) => { const o = boxOf(i); return { k: Math.round(k[i]! * 1000) / 1000, dx: Math.round(o.dx * 10) / 10, dy: Math.round(o.dy * 10) / 10 }; });
}

/** A group's `transform`: grown about its middle, then moved. */
export const growTransform = (b: NameBox, g: Grow): string => {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = (v: number): string => String(Math.round(v * 100) / 100);
  return `translate(${r(g.dx + cx)} ${r(g.dy + cy)}) scale(${g.k}) translate(${r(-cx)} ${r(-cy)})`;
};

/** A name's box as svg.ts keeps it on its group (`data-name`: x y w h f), or null. */
export function parseName(attr: string | null | undefined): NameBox | null {
  const v = (attr ?? '').trim().split(/\s+/).map(Number);
  return v.length === 5 && v.every(Number.isFinite) && v[2]! > 0 && v[3]! > 0 && v[4]! > 0 ? { x: v[0]!, y: v[1]!, w: v[2]!, h: v[3]!, f: v[4]! } : null;
}
