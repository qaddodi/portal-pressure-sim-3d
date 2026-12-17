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
const KEEP = 0.025, FALL = 0.075;
/** The fade where the picture's own edge cuts what is drawn (an organ, a vein, tissue run off the frame), as a fraction of its shorter side: about 9 mm on a plate's figure. Short and the same
 *  on every side, so the cut ends softly and everything else keeps its own crisp edge (owner, 13 Dec 2026 evening, on the proofs: "Some background from the figure is like something we
 *  choose ... Why does it have to bleed"; at 0.2, three times this, every figure melted into a haze a fifth of its width deep, its veins greying out before they reached the edge). */
export const FEATHER = 0.08;
/** A microscope tile's fade where the frame cuts its tissue: twice the usual, so a tissue edge the picture's height long ends softly (17 Dec review, lobule Fig. 1 a, b). */
export const MICRO_FEATHER = 0.16;
/** Where the outline is read: the alpha above this is what is drawn (and the little kept round it). The fade lives in the air between it and the words, never in the outline (notes critique,
 *  13 Dec 2026, rec 2: read at 0.18, far out in the fade, every line beside a figure started at a different place). */
export const EDGE = 0.6;
/** The least of the printed picture's alpha (paperAlpha) that still counts as seen, for the outline. */
const SHOWN = 0.04;
/** The rows and columns of cells at the picture's own edge that are always paper (figureAlpha). */
export const SEAM = 2;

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
export function figureAlpha(px: Pixels, ground: Rgb, feather = FEATHER): Float32Array {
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
  // (only where the printed picture shows (paperAlpha): wherever any of it can be seen, faint at the cut edge too, the words keep out; the outline was once read through the edge's fade, so
  // the words ran over a drawing's last visible millimetres at the frame (owner, 13 Dec evening: "Text bleed into the figure ... No margin"))
  const shown = paperAlpha(w, h, feather), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = shown[i]! > SHOWN ? softer((wash[i]! - 0.05) / 0.55) : 0;
  // (the outermost cells are paper, always: the page stretches this small alpha smoothly over the picture, and a cell at the edge that kept a trace of alpha printed the stage's ground as a thin
  // tinted line along the figure's edge, the seams of the outside reviews, 13 Dec)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < SEAM || y < SEAM || x >= w - SEAM || y >= h - SEAM) out[y * w + x] = 0;
  return out;
}

/** The alpha the page lays on a figure's picture: 1 everywhere but the fade at the picture's own edge (FEATHER), and paper in its outermost cells (SEAM). What is drawn keeps its own
 *  edge, sharp, on paper white (whitenGround turns the stage's ground to the paper first): there is no wash round it, so nothing of the stage's ground or of a drawing's pale edge bleeds into
 *  the page (owner, 13 Dec evening). figureAlpha, which does wash round what is drawn, is only the outline the words are laid against. */
export function paperAlpha(w: number, h: number, edge = FEATHER): Float32Array {
  const feather = Math.max(2, edge * Math.min(w, h)), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x < SEAM || y < SEAM || x >= w - SEAM || y >= h - SEAM) continue;
    // (each side fades on its own and the two multiply, so a corner rounds off softly rather than meeting in a crease; measured from inside the seam, so the fade reaches 0 at it)
    const ex = Math.min(x + 0.5 - SEAM, w - SEAM - x - 0.5) / feather, ey = Math.min(y + 0.5 - SEAM, h - SEAM - y - 0.5) / feather;
    out[y * w + x] = softer(ex) * softer(ey);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// The tile is cropped to its subject (the design lead's ruling, 14 Dec 2026 night, Mohammad's 0 to 5% waste target: the notes' layout measured 8 to 9% of every page as white inside the drawings, the
// stage's air between and round the organs). A figure whose whole drawing lies inside its picture is cut down to the drawing's own box, its names and CROP_MARGIN of that box's shorter side
// round them,
// so the subject fills the tile. Nothing is cut by it (the box holds every drawn cell), so the fade at the frame narrows to WHOLE_FEATHER: it only softens the paper's edge. A picture whose drawing
// touches its frame (the room cuts it, tissue to the frame) is left as it is, with its fade.

/** The margin kept round the subject and its names, as a share of the box's shorter side (the design lead: 3%), and the fade left at the frame of a cropped figure (the same, so the ink clears it). */
export const CROP_MARGIN = 0.03, WHOLE_FEATHER = 0.03;
/** A name is padded by this share of its own height on every side before it counts as part of the subject: the notes set every name at 7 pt,
 *  larger than the screen's, and a name grown past its box must find paper. */
export const NAME_PAD = 0.5;
/** A drawing this near the frame (cells of the GRID_W copy) touches it: the picture is cut there, so it keeps its fade and is not cropped. */
export const CROP_TOUCH = SEAM + 1;
/** A crop that keeps more than this share of the picture is not worth the re-draw. */
export const CROP_WORTH = 0.92;

/** The box of the drawn cells of a picture (anything that differs from the ground, as figureAlpha reads it) as fractions of its size, rounded outward to whole cells; null when nothing is drawn. */
export function inkBox(px: Pixels, ground: Rgb): Rect | null {
  const { w, h, data } = px;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (Math.max(Math.abs(data[i]! - ground[0]), Math.abs(data[i + 1]! - ground[1]), Math.abs(data[i + 2]! - ground[2])) > DRAWN && (data[i + 3] ?? 255) > 8) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : [x0 / w, y0 / h, (x1 + 1) / w, (y1 + 1) / h];
}

/** The crop of a picture w by h cells that holds its drawing (`ink`, fractions) and its names (`names`, fractions, each padded by NAME_PAD of its height) with CROP_MARGIN of the box's shorter side
 *  round them, as fractions of the picture; null when the drawing touches the frame, when a name lies off the picture, or when the crop would keep CROP_WORTH of the picture or more. The box is
 *  never smaller than the drawing and never beyond the picture. The share of the crop the subject and its names fill is 1 / (1 + 2 x CROP_MARGIN)² at the least, 0.89
 *  (the test holds it above 0.85). */
export function inkCrop(ink: Rect | null, names: readonly Rect[], w: number, h: number): Rect | null {
  if (!ink || !(w > 0) || !(h > 0)) return null;
  const [ix0, iy0, ix1, iy1] = ink;
  if (ix0 * w < CROP_TOUCH || iy0 * h < CROP_TOUCH || (1 - ix1) * w < CROP_TOUCH || (1 - iy1) * h < CROP_TOUCH) return null;
  let x0 = ix0, y0 = iy0, x1 = ix1, y1 = iy1;
  for (const [nx0, ny0, nx1, ny1] of names) {
    if (nx1 <= 0 || ny1 <= 0 || nx0 >= 1 || ny0 >= 1) return null;
    const pad = (ny1 - ny0) * NAME_PAD;
    x0 = Math.min(x0, nx0 - pad * (h / w)); x1 = Math.max(x1, nx1 + pad * (h / w));
    y0 = Math.min(y0, ny0 - pad); y1 = Math.max(y1, ny1 + pad);
  }
  // (a name's padding may reach past the picture: the box stops at the picture's edge, and the crop is then the picture on that side)
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1);
  const bw = (x1 - x0) * w, bh = (y1 - y0) * h, m = CROP_MARGIN * Math.min(bw, bh);
  const c: Rect = [Math.max(0, x0 - m / w), Math.max(0, y0 - m / h), Math.min(1, x1 + m / w), Math.min(1, y1 + m / h)];
  return (c[2] - c[0]) * (c[3] - c[1]) >= CROP_WORTH ? null : c;
}

/** The share of the band just inside a picture's edge that must be drawn for the figure to print as a plate: a picture filled to its edges with tissue (the sinusoidal wall, a lobule seen
 *  close), which has no outline of its own to cut out. */
export const PLATE_COVER = 0.85;
/** Whether a picture fills its frame (PLATE_COVER of the cells just inside its edge are drawn, against the ground): it then prints whole as a plate with the app's rounded corners, never cut
 *  out or faded, since a fade round tissue that fills the frame left a blotched soft-edged square (owner, 13 Dec evening: "Why does it have to bleed"). */
export function isPlate(px: Pixels, ground: Rgb): boolean {
  const { w, h, data } = px, band = SEAM + 4;
  let all = 0, hit = 0;
  for (let y = SEAM; y < h - SEAM; y++) for (let x = SEAM; x < w - SEAM; x++) {
    if (x >= band && y >= band && x < w - band && y < h - band) continue;
    const i = (y * w + x) * 4;
    all++;
    if (Math.max(Math.abs(data[i]! - ground[0]), Math.abs(data[i + 1]! - ground[1]), Math.abs(data[i + 2]! - ground[2])) > DRAWN) hit++;
  }
  return all > 0 && hit / all >= PLATE_COVER;
}

/** The share of the band just inside a picture's edge that must lie within FIELD_TOL of one colour for the picture to be a drawing laid on a stained field (the trichrome stain's pink), and how
 *  near, of 255. A tissue plate has the cells, a lumen and membranes in its band, so it never has one colour. */
export const FIELD_SHARE = 0.8, FIELD_TOL = 36;
/** The colour of the field a plate's drawing lies on (the median of the band just inside the picture's edge), or null when the band is not one colour: a plate of tissue to its frame. */
export function fieldColour(px: Pixels): Rgb | null {
  const { w, h, data } = px, band = SEAM + 4, cells: number[] = [];
  for (let y = SEAM; y < h - SEAM; y++) for (let x = SEAM; x < w - SEAM; x++) {
    if (x >= band && y >= band && x < w - band && y < h - band) continue;
    cells.push((y * w + x) * 4);
  }
  if (!cells.length) return null;
  const mid = (c: number): number => cells.map((i) => data[i + c]!).sort((a, b) => a - b)[cells.length >> 1]!;
  const med: Rgb = [mid(0), mid(1), mid(2)];
  let near = 0;
  for (const i of cells) if (Math.max(Math.abs(data[i]! - med[0]), Math.abs(data[i + 1]! - med[1]), Math.abs(data[i + 2]! - med[2])) <= FIELD_TOL) near++;
  return near / cells.length >= FIELD_SHARE ? med : null;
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

/** Where the figure begins on each band, read from its right edge: 1 less the left-most place with alpha over EDGE or covered by a name (0 where the band holds nothing). The notes lay a figure
 *  set at the right of the page against these, as they lay one at the left against wrapRows: the same numbers, mirrored. */
export function wrapRowsLeft(alpha: Float32Array, w: number, h: number, names: readonly Rect[] = [], rows = ROWS): number[] {
  const flip = new Float32Array(alpha.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) flip[y * w + x] = alpha[y * w + (w - 1 - x)]!;
  return wrapRows(flip, w, h, names.map(([x0, y0, x1, y1]) => [1 - x1, y0, 1 - x0, y1] as const), rows);
}

/** The outline kept on the SVG (`data-wrap`, and `data-wrap-l` read from the right edge) and read back by the notes. */
export const wrapAttr = (rows: readonly number[]): string => rows.join(',');
export function parseWrapAttr(s: string | null | undefined): number[] | null {
  if (!s || !/^[\d.]+(,[\d.]+)*$/.test(s)) return null;
  const rows = s.split(',').map(Number);
  return rows.length >= 8 && rows.every((v) => v >= 0 && v <= 1) && rows.some((v) => v > 0) ? rows : null;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// The figure's own ground on paper (owner, 14 Dec 2026, on the magazine samples: "Some regression in terms of lobule I see the bleed of its background" and "nothing should bleed background
// like that"). A drawing that stands as one island on the stage's ground (the lobule's hexagon) carries a wash, a glow and faint streaks of that ground round it, which the fade at the
// picture's edge does not reach: it is cut to its own shape. A scene (organs to the frame, faded at the frame by design) keeps its fade. Both are then judged (groundFaults).

/** The width the island is cut at, cells: the cut is kept at this size (the GRID_W alpha is six times coarser, and a cut held at that size blurs the shape's edge back into a halo). */
export const ISLAND_W = 480;
/** A pixel is strong ink when a channel differs from the ground by more than this (of 255): the drawing's own lines and fills, never its wash. */
export const CORE_INK = 90;
/** A pixel is seen at all when a channel differs from the ground by more than this. */
export const SEEN_INK = 12;
/** A drawing is an island when the filled outline of its strong ink holds this share of all its seen pixels (the lobule 0.94; the anatomy scenes 0.24 to 0.29). */
export const ISLAND_SHARE = 0.6;
/** How far off the ground a pixel is to be firm ink, not neighbour wash (50 at its darkest on a lobule's streaks),
 *  and the share of the firm ink that may lie outside the drawing's core. */
export const WASH_INK = 64, WASH_STRAY = 0.02;

const inkOf = (data: ArrayLike<number>, i: number, ground: Rgb): number =>
  Math.max(Math.abs(data[i * 4]! - ground[0]), Math.abs(data[i * 4 + 1]! - ground[1]), Math.abs(data[i * 4 + 2]! - ground[2]));

/** The cells not reached from the picture's edge through cells that are 0: `a` with every hole filled. */
function filled(a: Float32Array, w: number, h: number): Float32Array {
  const out = new Float32Array(a.length).fill(1), stack: number[] = [];
  const seed = (x: number, y: number): void => { const i = y * w + x; if (out[i] === 1 && !a[i]) { out[i] = 0; stack.push(i); } };
  for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
  for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
  while (stack.length) {
    const i = stack.pop()!, x = i % w, y = (i - x) / w;
    if (x > 0) seed(x - 1, y); if (x < w - 1) seed(x + 1, y); if (y > 0) seed(x, y - 1); if (y < h - 1) seed(x, y + 1);
  }
  return out;
}
/** `a` shrunk by `r`: the cells whose whole neighbourhood is set. */
function shrink(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const inv = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) inv[i] = a[i] ? 0 : 1;
  const g = grow(inv, w, h, r), out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = g[i] ? 0 : 1;
  return out;
}

/** How much a pixel is a tract's pale collagen collar on `ground` (0..1), by hue alone, so a faint fibre end counts as its body does: green's fall below blue's over red's fall below blue's
 *  is 0.55 to 0.7 for the collagen and 0.37 for the stage's grey-brown wash and streaks (measured on Treatment Fig. 16). */
export function collagenHue(data: ArrayLike<number>, i: number, ground: Rgb): number {
  const vr = ground[0] - data[i * 4]!, vg = ground[1] - data[i * 4 + 1]!, vb = ground[2] - data[i * 4 + 2]!, span = vb - vr;
  if (span < 3) return 0;
  return softer(((vb - vg) / span - 0.45) / 0.07) * softer((span - 3) / 5);
}

/** The core of a drawing: its strong ink and, with `collar`, its collagen collar at any strength, closed over small gaps (`close` cells) and with its holes filled. */
export function inkCore(px: Pixels, ground: Rgb, close = 3, collar = false): Float32Array {
  const { w, h, data } = px, strong = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) strong[i] = inkOf(data, i, ground) > CORE_INK || (collar && collagenHue(data, i, ground) > 0.5) ? 1 : 0;
  return filled(shrink(grow(strong, w, h, close), w, h, close), w, h);
}

/** An island drawing's own shape as a soft alpha at the picture's size (its core, one cell more, a one-cell feather), without the fade at the picture's edge; null when the picture is a scene. */
export function islandSoft(px: Pixels, ground: Rgb, collar = false, wash = false): Float32Array | null {
  // (an island is judged on its strong ink alone: a scene's tan organs and ascites read as collar, and counting them made the scene an island, its pale organs cut away)
  const { w, h, data } = px, strong = inkCore(px, ground), whole = collar || wash ? inkCore(px, ground, 3, true) : strong, core = collar ? whole : strong;
  let seen = 0, inside = 0, firm = 0, firmIn = 0;
  for (let i = 0; i < w * h; i++) {
    const ink = inkOf(data, i, ground);
    if (ink > SEEN_INK) { seen++; if (strong[i]) inside++; }
    if (wash && ink > WASH_INK) { firm++; if (whole[i]) firmIn++; }
  }
  // (a lobule's neighbour tissue is a pale wash that can outweigh the drawing: an island when only wash lies outside it)
  const washOnly = wash && firm > 0 && firmIn >= (1 - WASH_STRAY) * firm;
  if (!seen || (inside < ISLAND_SHARE * seen && !washOnly)) return null;
  return blur(blur(grow(core, w, h, 1), w, h, 1, true), w, h, 1, false);
}

/** A drawing on a stained field (the trichrome's lobule on one flat field) is cut to its own shape only when that shape is over a third of the picture and hardly touches its frame:
 *  the sinusoid's tissue plate has a one-colour band too, but runs into the frame (area 0.31, contact 0.12, against 0.38 to 0.61 and 0 to 0.06; Sites 5's whole lobule is 0.38 and 0). */
export const STAIN_AREA = 0.35, STAIN_CONTACT = 0.08;
/** The field a plate's drawing lies on and the drawing's own soft shape on it (as islandSoft, with the field as the ground),
 *  or null when the picture is tissue to its frame, not a drawing on a field. */
export function stainCut(px: Pixels): { field: Rgb; soft: Float32Array } | null {
  const field = fieldColour(px);
  if (!field) return null;
  const soft = islandSoft(px, field);
  if (!soft) return null;
  const { w, h } = px;
  let area = 0, rim = 0, hit = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const on = soft[y * w + x]! > 0.5;
    if (on) area++;
    if (x < SEAM || y < SEAM || x >= w - SEAM || y >= h - SEAM) { rim++; if (on) hit++; }
  }
  return area / (w * h) >= STAIN_AREA && hit / rim <= STAIN_CONTACT ? { field, soft } : null;
}

/** The alpha of an island drawing cut to its own shape (islandSoft times the fade at the picture's edge), or null when the picture is a scene. This is the outline the words are laid against;
 *  the picture itself is cut with bakedAlpha. */
export function islandAlpha(px: Pixels, ground: Rgb): Float32Array | null {
  const soft = islandSoft(px, ground);
  return soft ? edged(soft, px.w, px.h) : null;
}
/** `soft` (w x h) times the fade at the picture's own edge, as a new array. */
export function edged(soft: Float32Array, w: number, h: number, feather = FEATHER): Float32Array {
  const edge = paperAlpha(w, h, feather), out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = soft[i]! * edge[i]!;
  return out;
}

/** How many device pixels the edge of a cut island is spread over when it is baked into the picture: a clean antialiased edge, not the soft ramp of the coarse copy it was found on. */
export const CUT_PX = 1.6;
/** The coarse copy's shape is smoothed by two box blurs of this radius (cells) before it is sharpened: the stairs of its cells, a thin spur of the drawing's streaks and a ragged edge of a faint
 *  halo (the schistosomal collagen ring) round off, and the hexagon's corners and the tract's bulbs, several cells across, keep their shape. */
export const CUT_SMOOTH = 3;

/** `src` (sw x sh) read at w x h cells with bilinear weights (cell centres on cell centres, the edge held). */
export function upsample(src: Float32Array, sw: number, sh: number, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(sh - 1, Math.max(0, ((y + 0.5) * sh) / h - 0.5)), y0 = Math.floor(fy), y1 = Math.min(sh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(sw - 1, Math.max(0, ((x + 0.5) * sw) / w - 0.5)), x0 = Math.floor(fx), x1 = Math.min(sw - 1, x0 + 1), tx = fx - x0;
      const top = src[y0 * sw + x0]! * (1 - tx) + src[y0 * sw + x1]! * tx, bot = src[y1 * sw + x0]! * (1 - tx) + src[y1 * sw + x1]! * tx;
      out[y * w + x] = top * (1 - ty) + bot * ty;
    }
  }
  return out;
}

/** The alpha that is baked into a figure's pixels at its full size (w x h), so the picture reaches the paper already on white and no mask is laid over it (a mask is rasterised, at the
 *  resolution of its own small image, wherever a page is printed to PDF, and its edge came out as a soft band several pixels wide): an island's own shape, found on a coarse copy (`soft`, sw x sh,
 *  islandSoft), is sharpened to an edge CUT_PX wide at this size, times the fade at the picture's own edge; any other figure wears the fade alone. */
export function bakedAlpha(soft: { data: Float32Array; w: number; h: number } | null, w: number, h: number, feather = FEATHER, keep?: Float32Array): Float32Array {
  const edge = paperAlpha(w, h, feather);
  if (!soft) return edge;
  let a = soft.data;
  for (let k = 0; k < 2; k++) a = blur(blur(a, soft.w, soft.h, CUT_SMOOTH, true), soft.w, soft.h, CUT_SMOOTH, false);
  const up = upsample(a, soft.w, soft.h, w, h);
  // (the smoothed copy crosses 0.5 at the cut with a slope of about 1 / (2 x CUT_SMOOTH + 1.5) per cell: stretched so the edge spans CUT_PX device pixels)
  const k = ((2 * CUT_SMOOTH + 1.5) * w) / soft.w / CUT_PX;
  // (`keep`: the collagen collar's own weight at full size, so its fibre ends keep their own fade past the cut and are never chopped by it)
  for (let i = 0; i < w * h; i++) up[i] = Math.max(softer((up[i]! - 0.5) * k + 0.5), keep ? keep[i]! : 0) * edge[i]!;
  return up;
}

/** The collagen collar's weight at every pixel of a picture (collagenHue on `ground`), for bakedAlpha's `keep`. */
export function collagenKeep(px: Pixels, ground: Rgb): Float32Array {
  const out = new Float32Array(px.w * px.h);
  for (let i = 0; i < out.length; i++) out[i] = collagenHue(px.data, i, ground);
  return out;
}

/** What the page shows of a figure as plain colours: its print pixels laid on paper under `alpha` (w x h, the same size as `px`). */
export function onPaper(px: Pixels, alpha: Float32Array): Uint8ClampedArray {
  const out = new Uint8ClampedArray(px.w * px.h * 4);
  for (let i = 0; i < px.w * px.h; i++) {
    const a = alpha[i]!;
    for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round(255 + (px.data[i * 4 + c]! - 255) * a);
    out[i * 4 + 3] = 255;
  }
  return out;
}

/** Tint a pixel may keep and still be paper, of 255; the share of an island's seen ink that may lie past its own shape; the band at a scene's frame (share of each side) and the share of it
 *  that may be tinted; how dark a pixel is near-black, and the share of the seen ink that may be near-black (a vessel the renderer failed to colour: 14 Dec, every mixed vein printed black). */
export const PAPER_TINT = 6, ISLAND_BLEED = 0.002, RING = 0.015, RING_TINT = 0.01, NEAR_BLACK = 50, BLACK_SHARE = 0.004;
/** A near-black area counts only where it is wider than 2 x BLACK_THICK + 1 cells (the lobule's dark outlines and nuclei are thinner: they were named as black vessels on every microscope figure). */
export const BLACK_THICK = 2;

/** What is wrong with a figure as it prints (`shown`: onPaper's pixels, w x h): the stage's ground bleeding round an island, a scene whose frame does not fade to paper, or near-black areas.
 *  An empty list for a figure that prints clean. `plate` figures print whole in their rounded frame and are judged only for near-black. */
export function groundFaults(shown: Pixels, opts: { island: boolean; plate?: boolean; feather?: number }): string[] {
  const { w, h, data } = shown, white: Rgb = [255, 255, 255], out: string[] = [];
  let seen = 0;
  for (let i = 0; i < w * h; i++) if (inkOf(data, i, white) > PAPER_TINT) seen++;
  if (!seen) return out;
  if (opts.island && !opts.plate) {
    const near = grow(inkCore(shown, white), w, h, Math.max(2, Math.round(w * 0.006)));
    // (the fade at the picture's own frame is the design where a drawing runs off it, so it is not a bleed: only what lies past the shape inside that band counts)
    const band = Math.ceil((opts.feather ?? FEATHER) * Math.min(w, h)) + SEAM;
    let bad = 0;
    for (let y = band; y < h - band; y++) for (let x = band; x < w - band; x++) if (!near[y * w + x] && inkOf(data, y * w + x, white) > PAPER_TINT) bad++;
    if (bad > ISLAND_BLEED * seen) out.push(`the ground bleeds round the drawing (${((bad / seen) * 100).toFixed(1)}% of its ink lies past its shape)`);
  } else if (!opts.plate) {
    const rw = Math.max(2, Math.round(w * RING)), rh = Math.max(2, Math.round(h * RING));
    let all = 0, bad = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (x >= rw && y >= rh && x < w - rw && y < h - rh) continue;
      all++;
      if (inkOf(data, y * w + x, white) > PAPER_TINT) bad++;
    }
    if (bad > RING_TINT * all) out.push(`the frame does not fade to paper (${((bad / all) * 100).toFixed(1)}% of its edge is tinted)`);
  }
  // (an area, not a line: a drawing's own dark outlines and nuclei are a few cells thick at most, a vein drawn black is wider than BLACK_THICK cells and survives the shrink)
  const dark = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) dark[i] = Math.max(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!) < NEAR_BLACK ? 1 : 0;
  const thick = shrink(dark, w, h, BLACK_THICK);
  let black = 0;
  for (let i = 0; i < w * h; i++) if (thick[i]) black++;
  if (black > BLACK_SHARE * seen) out.push(`near-black areas (${((black / seen) * 100).toFixed(1)}% of the ink): a vessel drawn without its color`);
  return out;
}

// Where a name may not stand (owner's rule, 13 Dec: names never sit on vessel strokes): the ink of the picture, a coarse grid kept on the SVG (`data-ink`) that the notes read when
// they grow the names (grow.ts). A vessel stroke is saturated or dark; a pale vessel (the lilac veins, the pale IVC) is neither, so a cell is also ink when its colour stands apart
// from the tissue round it: its hue far from the hue of the coloured cells near it, or its tint far from the tint of everything drawn near it. A wide organ's shading and the fade
// of its edge to paper keep their hue and tint, so they stay free.
/** The width of the ink grid, cells. */
export const INK_W = 160;
/** A cell is strong ink when its channels spread more than this (of 255), or their mean is below INK_DARK. */
export const INK_CHROMA = 70, INK_DARK = 80;
/** The neighbourhood a cell is judged against (cells each way), the least tint that has a hue, the hue gap and the tint gap that make a cell ink, and how solid a cell must be
 *  (its darkest channel this far below white) for its tint alone to count. */
export const INK_NEAR = 10, INK_HUED = 12, INK_HUE_GAP = 45, INK_TINT_GAP = 20, INK_SOLID = 70;

/** The median of the first `n` values of `v` (reordered in place). */
function median(v: Float32Array, n: number): number {
  let lo = 0, hi = n - 1;
  const k = n >> 1;
  while (lo < hi) {
    const p = v[(lo + hi) >> 1]!;
    let i = lo, j = hi;
    while (i <= j) {
      while (v[i]! < p) i++;
      while (v[j]! > p) j--;
      if (i <= j) { const t = v[i]!; v[i] = v[j]!; v[j] = t; i++; j--; }
    }
    if (k <= j) hi = j; else if (k >= i) lo = i; else break;
  }
  return v[k]!;
}

/** The ink grid of `px` (1 where a name may not stand), row by row. Cells under `shown` (the print alpha, same size) below 0.12 are not ink: they do not print. `paper` is the
 *  colour under the drawing (white once the print copy's ground is paper), so a cell no further from it than SEEN_INK is not drawn. */
export function inkGrid(px: Pixels, shown?: Float32Array, paper: readonly [number, number, number] = [255, 255, 255]): Uint8Array {
  const { w, h, data } = px, n = w * h, out = new Uint8Array(n), seen = new Uint8Array(n);
  // (two opponent axes, red against green and yellow against blue: a shade of one tint keeps its direction, white mixed in shortens it)
  const ra = new Float32Array(n), yb = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = data[i * 4]!, g = data[i * 4 + 1]!, b = data[i * 4 + 2]!;
    ra[i] = r - g; yb[i] = (r + g) / 2 - b;
    if (shown && shown[i]! < 0.12) continue;
    if (Math.max(Math.abs(r - paper[0]), Math.abs(g - paper[1]), Math.abs(b - paper[2])) <= SEEN_INK) continue;
    seen[i] = 1;
    out[i] = Math.max(r, g, b) - Math.min(r, g, b) > INK_CHROMA || (r + g + b) / 3 < INK_DARK ? 1 : 0;
  }
  const side = 2 * INK_NEAR + 1, a1 = new Float32Array(side * side), a2 = new Float32Array(side * side), h1 = new Float32Array(side * side), h2 = new Float32Array(side * side);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!seen[i] || out[i]) continue;
    const hued = Math.hypot(ra[i]!, yb[i]!) >= INK_HUED;
    let na = 0, nh = 0;
    for (let yy = Math.max(0, y - INK_NEAR); yy <= Math.min(h - 1, y + INK_NEAR); yy++) for (let xx = Math.max(0, x - INK_NEAR); xx <= Math.min(w - 1, x + INK_NEAR); xx++) {
      const j = yy * w + xx;
      if (!seen[j]) continue;
      a1[na] = ra[j]!; a2[na++] = yb[j]!;
      if (hued && Math.hypot(ra[j]!, yb[j]!) >= INK_HUED) { h1[nh] = ra[j]!; h2[nh++] = yb[j]!; }
    }
    if (hued && nh) {
      const gap = Math.abs((((Math.atan2(yb[i]!, ra[i]!) - Math.atan2(median(h2, nh), median(h1, nh))) * 180) / Math.PI + 540) % 360 - 180);
      if (gap > INK_HUE_GAP) { out[i] = 1; continue; }
    }
    const solid = 255 - Math.min(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!) >= INK_SOLID;
    if (solid && Math.hypot(ra[i]! - median(a1, na), yb[i]! - median(a2, na)) > INK_TINT_GAP) out[i] = 1;
  }
  return out;
}
/**
 * An island drawing's whole body counts as ink for the names (owner, 14 Dec 2026: names to clear ground): the lobule's tissue between its vessels is not clear ground, only the paper round
 * the hexagon is. `soft` is the island's own shape (islandSoft, `sw` x `sh` cells); every cell of the grid it covers is set. Returns a new grid.
 */
export function inkWithBody(grid: Uint8Array, w: number, h: number, soft: Float32Array, sw: number, sh: number): Uint8Array {
  const out = Uint8Array.from(grid);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(sh - 1, Math.floor(((y + 0.5) / h) * sh));
    for (let x = 0; x < w; x++) if (soft[sy * sw + Math.min(sw - 1, Math.floor(((x + 0.5) / w) * sw))]! > 0.5) out[y * w + x] = 1;
  }
  return out;
}
/** The grid as the SVG keeps it: "w,h," then the cells as base64 bits (8 a byte, row by row). */
export function inkAttr(grid: Uint8Array, w: number, h: number): string {
  const bytes = new Uint8Array(Math.ceil((w * h) / 8));
  for (let i = 0; i < w * h; i++) if (grid[i]) bytes[i >> 3]! |= 1 << (i & 7);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return `${w},${h},${btoa(s)}`;
}
export function parseInkAttr(s: string | null | undefined): { w: number; h: number; grid: Uint8Array } | null {
  const m = s ? /^(\d+),(\d+),([A-Za-z0-9+/=]*)$/.exec(s) : null;
  if (!m) return null;
  const w = Number(m[1]), h = Number(m[2]), bin = atob(m[3]!), grid = new Uint8Array(w * h);
  if (bin.length < Math.ceil((w * h) / 8)) return null;
  for (let i = 0; i < w * h; i++) grid[i] = (bin.charCodeAt(i >> 3) >> (i & 7)) & 1;
  return { w, h, grid };
}
