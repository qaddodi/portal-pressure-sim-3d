// The wrap layout of a block with a figure in the Lecture notes (owner, 13 Dec 2026: he picked direction A, Wrap, of /mnt/project-files/notes-design-13dec/; then, on the first build's print
// from his iPhone: "didn't wrap shit ... the fade should be more spread out ... Has to be like a magazine ... Science mag is a good example"; docs/approved/notes-wrap.md).
//
// A block with a figure opens like a feature page in a journal: its kicker and title across the page, then the figure at the left, melted into the paper (no box: figures/wrap.ts), with the block's
// background set down the figure's right on the column grid (the key line across above it, notes critique 13 Dec), each line starting on column 2's edge or borrowing
// where the drawing narrows. Safari ignores `shape-outside` when it prints, so the lines are laid against the outline the
// notes' own way: a stack of left floats, one per band of the figure's height, each as wide as the figure is there. Plain floats print the same in Safari, Chrome and a saved PDF.
//
// The plate is never more than the figure's height: it holds the words that fit beside the figure (the key line, then the background sentence by sentence, then whole questions), and the rest of the
// block (more background, the questions left, what is on screen, the chart, the sources) goes on in the two columns right under it. So every block with a figure wraps, on every sheet, whatever its
// length. (The first build made the whole block the plate and printed it in the columns when it did not fit a sheet whole; on the iPhone print dialog's sheet almost no block did, so nothing wrapped.)
// The words are filled by measuring in the tab (notes-pages.ts); the geometry and the markup are here, pure, and judged in node (tests/notes-wrap.test.ts).
import { ROWS, parseInkAttr, parseWrapAttr } from './figures/wrap.ts';
import { GROW_MAX } from './figures/grow.ts';

/** The gap between the two columns, mm (notes-pages.ts GAP reads it; rec 15: 6 mm, with the hairline down its middle). */
export const COL_GAP_MM = 6;
/** The air between what the figure draws and a line of words, mm (the two outside reviews, 13 Dec: 3 to 4 mm from the visible contour). */
export const AIR_MM = 4.5;
/** The line of the background, pt (the approved magazine samples, 14 Dec: 9.3 pt Fraunces on 13.2 pt; handout.ts BODY). */
export const BODY_LINE_PT = 13.2;
/** The height of one band of the outline, mm: one line of the background, so each line meets one band. */
export const BAND_MM = (BODY_LINE_PT * 25.4) / 72;
/** The words follow the figure's outline line by line (the two outside reviews, 13 Dec: "a vertical wall ... the eye sees a hidden rectangle"), as a journal runs text round a
 *  silhouette: an inward pocket shorter than this many lines is bridged, so no line starts in a notch, */
export const POCKET_LINES = 3;
/** two neighbouring lines start at most this far apart, mm (eased by moving the words away from the drawing, never into it), */
export const EASE_MM = 4;
/** a change under this is not made, mm (the edge is set in whole steps of it), */
export const SNAP_MM = 3;
/** and a line beside the figure keeps at least this measure, mm (about 34 characters of the reading face). */
export const MIN_MEASURE_MM = 52;
/** A line beside a plate's figure is at most this long, mm (a journal's 60 to 75 characters of the reading face): beside a 54 mm figure the words ran 126 mm, about 95 characters
 *  (HVPG Figs. 2 and 3, review item 13, 14 Dec). */
export const MAX_MEASURE_MM = 112;
/** No name on a plate's figure prints under this, pt (review item 31: a figure shrunk to 38% printed its names at 5 pt). */
export const NAME_FLOOR_PT = 6.5;
/** The plate rule (design lead's ruling on items 13 and 31, 14 Dec): a figure beside words is never drawn so narrow that its names, grown as far as names grow (figures/grow.ts GROW_MAX),
 *  print under NAME_FLOOR_PT, nor that the words beside its widest line run past MAX_MEASURE_MM; where both cannot hold, the figure is set in a column at the column's width.
 *  `floorW`: the least width its names allow, mm (FigureRead.floorW). */
export const plateHolds = (figW: number, ext: number, pageW: number, floorW: number): boolean => figW >= floorW - 1e-6 && pageW - ext * figW - AIR_MM <= MAX_MEASURE_MM + 1e-6;
/** A column's width on a page `w` mm wide inside its margins, mm. */
export const colOf = (w: number): number => (w - COL_GAP_MM) / 2;
/** The share of the page's width the figure's box may take: a journal's one-and-a-half-column figure (the two outside reviews, 13 Dec: 118 to 138 mm on Letter). */
export const FIG_W_SHARE = 0.66;
/** The widest the figure's box is made (about 123 mm on Letter, 120 on the iPhone sheet). */
export const figWMax = (w: number, share: number = FIG_W_SHARE): number => share * w;
/** A column plate's figure: half the text width, for a block whose words are few or whose view was printed before, with its words, readings and chart down the second column
 *  (the magazine review, 13 Dec, recs 2 and 4: "size the art to the words", "one hero per view"). */
export const HALF_W_SHARE = 0.5;
/** A part's opening figure (a hero): the full width of the page and up to HERO_SHARE of its height, the words flowing into the paper its outline leaves where that is a line's measure,
 *  and on in the columns under it (owner, 13 Dec 2026 evening: "can make some figures huge that's fine / Some magazines do that!!!", "Please be experimental", "take risks / But it has to
 *  look beautiful"). */
export const HERO_W_SHARE = 1;
export const HERO_SHARE = 0.68;
/** A hero is a wide figure, at least this much wider than it is tall: across the page it leaves no paper beside it (the samples he approved, 14 Dec, set the sinusoid wall so); a figure near
 *  square is set beside its words, as the samples set the lobule (across the page, a hexagon stood between two blank margins, run16). */
export const HERO_ASPECT = 1.4;
/** A block whose background is shorter than this many characters is set as a column plate: beside a two-thirds figure its words stopped halfway down (review, fault 2). */
export const SHORT_CHARS = 700;
/** The tallest the figure is made, as a share of the sheet's room (reviews: 48 to 52%). */
export const FIG_SHARE = 0.5;
/** The smallest a figure is made, as a share of the height it would have on a sheet of its own: a plate goes under what a sheet already holds only when its figure can be this large, and a
 *  figure is made smaller than the room allows, down to this, only when that keeps its whole block on the sheet (13 Dec: at 0.72 the iPhone dialog's sheet still sent most blocks' case and
 *  chart to the head of the next sheet). */
export const MIN_FIG_SHARE = 0.6;
/** The smallest a figure is made under the cover on page 1, where the alternative is printing it in a column (page 1 is never the cover alone). */
export const COVER_FIG_SHARE = 0.4;
/** The sizes tried between the largest and MIN_FIG_SHARE, as shares of the largest. */
export const FIG_STEPS = [0.92, 0.84, 0.76, 0.68] as const;
/** The room under the figure for its caption, mm: "Fig. N." and the lens's name on one line, its legend on the next (7 pt). */
export const KEY_MM = 8.5;
/** The width of a caption that is the figure's number alone ("Fig. 12"), mm. */
export const NUM_W_MM = 14;
/** A figure's legend as the notes size it (handout.ts figureHTML: the number, a title and one sentence at 8 pt, then a colour key line): its letters, and whether a key line follows. */
export interface Cap {
  chars: number; row: boolean;
  /** the legend's height as the page measured it, mm, at the figure's width (notes-pages.ts tryPlate): the estimate from its letters is never taken under it */
  mm?: number;
}
/** The width the number takes beside the legend's words, an 8 pt letter's average advance with the space it wraps at, a line's height, the air above the legend, and the key line's height, mm. */
const CAP_ROW_CHARS = 90;
const CAP_NUM_MM = 11, CAP_CHAR_MM = 1.5, CAP_LINE_MM = 3.7, CAP_AIR_MM = 2, CAP_KEY_MM = 4.3;
/** The room a legend takes under a figure `figW` mm wide: its lines, rounded up, and its key line. */
export const captionMm = (c: Cap, figW: number): number =>
  Math.max(KEY_MM, c.mm ?? 0, CAP_AIR_MM + Math.ceil((c.chars * CAP_CHAR_MM) / Math.max(20, figW - CAP_NUM_MM)) * CAP_LINE_MM + (c.row ? CAP_KEY_MM : 0));
/** The narrowest a chart beside a figure is set, as a share of a column's width (handout.ts sets the same floor). */
export const CHART_SHARE = 0.8;
/** The air above a plate's body (under its title) and under it (over the columns that go on), mm: handout.ts sets them, the plate's room counts them. */
export const PLATE_GAP_MM = 6.2;
/** A plate goes on a sheet only when the columns under it keep at least this much room, mm. */
export const FIT_MM = 1;
/** The sheet's own head and foot, mm (the running head from page 2, the copyright line): the room a plate has is the sheet's height less the margins and these. */
export const FURNITURE_MM = 19;

export interface Step { /** mm of height */ h: number; /** mm of left clearance */ w: number }
export interface Plate {
  /** the figure's width and height, mm */
  figW: number; figH: number;
  /** the stack of floats: from the top, each `h` tall and `w` wide, equal neighbours joined; the last covers the lens key when there is one */
  steps: Step[];
}

/** The height a figure is given on a sheet with `room` mm of height: its share of it. */
export const figShare = (room: number): number => FIG_SHARE * room;

/** A step in the words' edge smaller than this, mm, is a real turn of the outline only where the edge keeps going that way for STAIR_LINES lines; */
export const STAIR_MM = 6;
export const STAIR_LINES = 4;
/** The words' edge beside a figure with its stairs taken out: lines that step in and out by a few millimetres (five lines at four indents beside a straight edge, The portal circulation
 *  Fig. 5 and Sites Fig. 1, review item 21, 14 Dec) start at one edge, the widest of them, so the text's edge never zig-zags; a slope that keeps one way for STAIR_LINES lines or more, and a
 *  step of STAIR_MM or more, are the figure's own shape and stay. `shutAt`: an edge that shuts its line (a hero's), never joined to another. */
export function unstair(edge: readonly number[], shutAt = Infinity): number[] {
  const out = [...edge];
  // (the edge cut into pieces that keep one way, each a run of lines; a big step or a shut line ends a piece)
  const pieces: [number, number][] = [];
  let from = 0, dir = 0;
  for (let i = 1; i <= out.length; i++) {
    const d = i < out.length ? out[i]! - out[i - 1]! : 0, s = Math.sign(d);
    const breaks = i === out.length || Math.abs(d) >= STAIR_MM || out[i]! >= shutAt || out[i - 1]! >= shutAt || (s !== 0 && dir !== 0 && s !== dir);
    if (breaks) { pieces.push([from, i]); from = i; dir = 0; } else if (s !== 0) dir = s;
  }
  // (a piece that keeps one way for STAIR_LINES lines and moves is a slope; the pieces between slopes and big steps, together, are set at their widest)
  const slope = ([a, b]: [number, number]): boolean => b - a >= STAIR_LINES && out[a] !== out[b - 1];
  let run: number[] = [];
  const flush = (): void => {
    if (run.length > 1) { const top = Math.max(...run.map((i) => out[i]!)); for (const i of run) out[i] = top; }
    run = [];
  };
  for (let p = 0; p < pieces.length; p++) {
    const [a, b] = pieces[p]!;
    const bigBefore = a > 0 && (Math.abs(out[a]! - out[a - 1]!) >= STAIR_MM || out[a]! >= shutAt || out[a - 1]! >= shutAt);
    if (bigBefore || slope(pieces[p]!) || out[a]! >= shutAt) flush();
    if (slope(pieces[p]!) || out[a]! >= shutAt) continue;
    for (let i = a; i < b; i++) run.push(i);
  }
  flush();
  return out;
}

/**
 * The plate of a figure with this outline (`rows`, how far across its width the drawing reaches, down its height) and this shape (`aspect`, width over height) on a page `w` mm wide, with at
 * most `maxH` mm of height for the figure: the figure as large as FIG_W_SHARE of the page and `maxH` allow, and no wider than leaves the words MIN_MEASURE_MM beside its widest line; then, a line
 * of the background a band, where the words beside it start: AIR_MM clear of what the figure draws on that line, pockets shorter than POCKET_LINES bridged, neighbours eased to EASE_MM apart,
 * in whole SNAP_MM steps.
 */
export function plateOf(rows: readonly number[], aspect: number, w: number, maxH: number, key: boolean | number = false, share: number = FIG_W_SHARE, cap: Cap | null = null): Plate {
  // (a hero, the full width: a band its outline leaves too narrow for a line's measure is shut, the words go under it; any other figure leaves every band a measure)
  const hero = share >= HERO_W_SHARE, ext = Math.max(0, ...rows), far = hero ? w : w - MIN_MEASURE_MM;
  const figW = Math.max(30, Math.min(figWMax(w, share), maxH * aspect, ext > 0 && !hero ? (far - AIR_MM) / ext : Infinity));
  const figH = figW / aspect, n = Math.max(1, Math.ceil(figH / BAND_MM - 1e-9));
  // (each line: the widest of its band's rows and the row each side of them, so a name standing out of the outline is never cut across)
  const e: number[] = [];
  for (let b = 0; b < n; b++) {
    const y0 = b * BAND_MM, y1 = Math.min(figH, (b + 1) * BAND_MM);
    const r0 = Math.min(rows.length - 1, Math.floor((y0 / figH) * rows.length)), r1 = Math.min(rows.length - 1, Math.max(r0, Math.ceil((y1 / figH) * rows.length) - 1));
    e.push(Math.max(...rows.slice(Math.max(0, r0 - 1), r1 + 2)) * figW + AIR_MM);
  }
  // (the caption under the figure, its number and lens key (`key`: true, or the caption's width in mm), is kept clear too: one more line)
  // (a lens key's caption runs the figure's width, its key at the right: the samples' caption, 14 Dec)
  const keyW = key === true ? figW : key || 0;
  if (keyW) e.push(Math.min(figW, keyW) + AIR_MM);
  // (the legend's own height: lines of 8 pt words, then its key line)
  const keyH = cap && keyW ? captionMm(cap, figW) : KEY_MM;
  // (an inward pocket shorter than POCKET_LINES is bridged: each line takes the least of the widest line within POCKET_LINES - 1 above and the widest within as many below it)
  const k = POCKET_LINES - 1, at = (i: number): number => e[Math.max(0, Math.min(e.length - 1, i))]!;
  const shut = e.map((v, i) => Math.max(v, Math.min(Math.max(...Array.from({ length: k + 1 }, (_, j) => at(i - j))), Math.max(...Array.from({ length: k + 1 }, (_, j) => at(i + j))))));
  // (eased: a line starts at most EASE_MM from its neighbours, by moving the words away from the drawing; then set in whole SNAP_MM steps, never past the far edge)
  for (let i = 1; i < shut.length; i++) shut[i] = Math.max(shut[i]!, shut[i - 1]! - EASE_MM);
  for (let i = shut.length - 2; i >= 0; i--) shut[i] = Math.max(shut[i]!, shut[i + 1]! - EASE_MM);
  const snap = (v: number): number => { const x = Math.min(Math.ceil(v / SNAP_MM - 1e-9) * SNAP_MM, far); return hero && w - x < MIN_MEASURE_MM ? w : x; };
  // (the stairs taken out, then eased again: a run set at its widest stands at most EASE_MM from the lines beside it, the words moved away from the drawing, never into it)
  const flat = unstair(shut.map(snap), hero ? w : Infinity);
  for (let i = 1; i < flat.length; i++) if (flat[i]! < w && flat[i - 1]! < w) flat[i] = Math.max(flat[i]!, flat[i - 1]! - EASE_MM);
  for (let i = flat.length - 2; i >= 0; i--) if (flat[i]! < w && flat[i + 1]! < w) flat[i] = Math.max(flat[i]!, flat[i + 1]! - EASE_MM);
  const edge = flat.map(snap);
  const steps: Step[] = [];
  edge.forEach((x, i) => {
    const h = i < n ? Math.min(figH, (i + 1) * BAND_MM) - i * BAND_MM : keyH, last = steps.at(-1);
    if (last && Math.abs(last.w - x) < 1e-6) last.h += h; else steps.push({ h, w: Math.round(x * 100) / 100 });
  });
  return { figW, figH, steps };
}

/** What the sheet gives a plate: the page's width inside its margins and the height inside them less the head and foot, mm. */
export const roomOf = (box: { w: number; h: number; pad: readonly [number, number, number] }): { w: number; h: number } =>
  ({ w: box.w - 2 * box.pad[1], h: box.h - box.pad[0] - box.pad[2] - FURNITURE_MM });

const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
const has = (e: Element, cls: string): boolean => e.classList.contains(cls);
const first = (es: HTMLElement[], cls: string): HTMLElement | undefined => es.find((e) => has(e, cls));
/** The initial beside a figure: the lines it stands in, and the room it takes from them when its letter's own width is not known, mm (notes critique 13 Dec, rec 7). */
export const DC_LINES = 3, DC_MM = 12.5;
/** The initial's size, pt (the display face's capital from the first line's cap height to the third line's baseline, at the face's 93 in 100 size-adjust), and the height of the box it stands in
 *  in the columns, never taller than its three lines, so the fourth line starts at the paragraph's edge (handout.ts sets both). */
export const DC_PT = 51.6, DC_BOX_PT = 36;
/** Each capital's advance at DC_PT in the notes' display face, semibold, mm (measured in Chromium, 14 Dec): the room an initial takes is its own letter's, so a wide M never runs into its
 *  words and a narrow I never stands off from them (run16: a fixed 9.5 mm let the P overlap its line). */
const DC_ADV_MM: Readonly<Record<string, number>> = {
  A: 11.6, B: 11.5, C: 11.4, D: 12.9, E: 10.7, F: 9.8, G: 12.4, H: 13.7, I: 6.4, J: 7.7, K: 12.7, L: 10.1, M: 14.8,
  N: 12.3, O: 13, P: 11.3, Q: 13.1, R: 12.1, S: 10, T: 11.2, U: 12, V: 11.3, W: 16.9, X: 11.7, Y: 11.1, Z: 10.3,
};
/** The air between the initial and its words, mm. */
export const DC_GAP_MM = 1.2;
/** The room an initial takes from its three lines, mm: its letter's advance and the air after it. */
export const dcRoom = (letter: string): number => (DC_ADV_MM[letter.toUpperCase()] ?? DC_MM - DC_GAP_MM) + DC_GAP_MM;
const make = (from: Element, tag: string, cls: string): HTMLElement => { const e = from.ownerDocument.createElement(tag); e.className = cls; return e; };
const copy = <T extends HTMLElement>(e: T): T => e.cloneNode(true) as T;

/** The figure of a block (the first `figure.fig` in its top), its svg and the outline it carries, or null: a block with none, or with a figure the wrap design did not draw, is not a plate. */
export interface FigureRead {
  fig: HTMLElement; rows: number[]; left: number[] | null; aspect: number; own: number; key: boolean | number; cap: Cap | null; again: boolean;
  /** a figure group of panels (figures/group.ts) */
  group: boolean;
  /** the least width its names allow, mm: at any narrower, a name grown as far as names grow prints under NAME_FLOOR_PT (0: no names) */
  floorW: number;
  /** the side of its drawing its names stand on (nameSide), null where they stand on both or it names nothing */
  names: 'l' | 'r' | null;
}
/** Names that stand more than this many times on one side of the drawing as on the other are on that side (nameSide): the side with more of them faces the margin. */
export const NAME_SIDE_RATIO = 1;
/**
 * The side of a stage `svg`'s drawing its names stand on, by their area (figures/svg.ts data-name: x y w h f), each name in a column beside the drawing on its column's side
 * (names-dom.ts data-col): 'r' when more of them stand right of the drawing's middle than left of it (NAME_SIDE_RATIO), 'l' the other way, else null. A plate sets its figure on that
 * side, its words on the other, so the names face the margin and never the words (owner, 15 Dec: "lobule with labels on right then text on left not on right").
 */
export function nameSide(svg: Element | undefined): 'l' | 'r' | null {
  if (!svg) return null;
  const vb = /^(-?[\d.]+) -?[\d.]+ ([\d.]+) [\d.]+$/.exec(svg.getAttribute('viewBox') ?? '');
  const im = kids(svg).find((e) => e.tagName.toLowerCase() === 'image'), iw = Number(im?.getAttribute('width'));
  const mid = im && iw > 0 ? Number(im.getAttribute('x') ?? 0) + iw / 2 : vb ? Number(vb[1]) + Number(vb[2]) / 2 : NaN;
  if (!Number.isFinite(mid)) return null;
  let l = 0, r = 0;
  for (const g of kids(svg)) {
    const b = (g.getAttribute('data-name') ?? '').split(' ').map(Number), col = (g.getAttribute('data-col') ?? '').split(' ')[0];
    if (b.length < 4 || !(b[2]! > 0 && b[3]! > 0)) continue;
    const a = b[2]! * b[3]!, right = col === 'r' || col === 'l' ? col === 'r' : b[0]! + b[2]! / 2 > mid;
    if (right) r += a; else l += a;
  }
  return r > NAME_SIDE_RATIO * l ? 'r' : l > NAME_SIDE_RATIO * r ? 'l' : null;
}
/** The least width a stage `svg` may print at, mm, so that its smallest name (figures/svg.ts data-name: x y w h f, grown as far as names grow) stays at NAME_FLOOR_PT; 0 when it names nothing. */
const svgFloorW = (svg: HTMLElement): number => {
  const vb = /^-?[\d.]+ -?[\d.]+ ([\d.]+) ([\d.]+)$/.exec(svg.getAttribute('viewBox') ?? ''), stageW = vb ? Number(vb[1]) : 0;
  const fs = kids(svg).map((g) => Number((g.getAttribute('data-name') ?? '').split(' ')[4])).filter((f) => f > 0);
  return fs.length && stageW > 0 ? (NAME_FLOOR_PT * (25.4 / 72) * stageW) / (Math.min(...fs) * GROW_MAX) : 0;
};
/** A group's least width, mm: where its most crowded panel (each a share `data-pw` of the group's width) keeps its names at NAME_FLOOR_PT; 0 when no panel names anything. */
const groupFloorW = (fig: HTMLElement): number => {
  const all = (e: HTMLElement): HTMLElement[] => kids(e).flatMap((k) => [k, ...all(k)]);
  const pw = Number(fig.getAttribute('data-pw')) || 1;
  return Math.max(0, ...all(fig).filter((e) => e.tagName.toLowerCase() === 'svg').map(svgFloorW)) / pw;
};
export function figureOf(sec: HTMLElement): FigureRead | null {
  const top = first(kids(sec), 'top');
  const fig = top ? first(kids(top), 'fig') : undefined;
  if (!fig) return null;
  // (a figure group, panels a, b, c under one caption (figures/group.ts): one picture the shape of its grid, which no outline cuts: the words go under it, or beside it where the sheet
  // gives it less than the page's width; its caption is as tall as handout.ts says, `data-cap-mm`)
  if (has(fig, 'group')) {
    const ar = Number(fig.getAttribute('data-aspect')), chars = Number(fig.getAttribute('data-cap-chars')), keys = Number(fig.getAttribute('data-cap-keys')) || 0;
    // (its caption is sized as any caption is, from its letters: the legend of the panels, and a line more for each lens key after the first, which the key row's height does not cover)
    const cap: Cap = { chars: Math.max(1, chars || 0) + CAP_ROW_CHARS * Math.max(0, keys - 1), row: keys > 0 };
    return ar > 0.3 && ar < 6 ? { fig, rows: Array(ROWS).fill(1), left: null, aspect: ar, own: ar, key: true, cap, again: false, group: true, floorW: groupFloorW(fig), names: null } : null;
  }
  const pic = first(kids(fig), 'fig-pic'), svg = pic ? kids(pic)[0] : undefined;
  if (svg) trimEmpty(svg);
  const rows = parseWrapAttr(svg?.getAttribute('data-wrap')), vb = /^-?[\d.]+ -?[\d.]+ ([\d.]+) ([\d.]+)$/.exec(svg?.getAttribute('viewBox') ?? '');
  const aspect = vb ? Number(vb[1]) / Number(vb[2]) : 0;
  if (!rows || !(aspect > 0.3 && aspect < 4)) return null;
  // (a caption with a lens key, as wide as a key; one that is the figure's number alone, narrow)
  const cap = first(kids(fig), 'fig-key');
  const key = !cap ? false : kids(cap).some((k) => has(k, 'fk-name')) ? true : NUM_W_MM;
  // (the picture's own shape, without the columns of names set beside it (figures/names-dom.ts columnNames): a near-square drawing with a column is not a wide view)
  const im = svg ? kids(svg).find((e) => e.tagName.toLowerCase() === 'image') : undefined, iw = Number(im?.getAttribute('width')), ih = Number(im?.getAttribute('height'));
  const own = iw > 0 && ih > 0 ? iw / ih : aspect;
  const chars = (cap?.textContent ?? '').length, row = kids(fig).some((k) => has(k, 'fig-scale'));
  // (each name's smallest letters, px of the stage (figures/svg.ts data-name: x y w h f), against the stage's width: at width W mm a name prints at f * W / stageW * GROW_MAX in mm)
  const stageW = vb ? Number(vb[1]) : 0;
  const fs = svg ? kids(svg).map((g) => Number((g.getAttribute('data-name') ?? '').split(' ')[4])).filter((f) => f > 0) : [];
  const floorW = fs.length && stageW > 0 ? (NAME_FLOOR_PT * (25.4 / 72) * stageW) / (Math.min(...fs) * GROW_MAX) : 0;
  return { fig, rows, left: parseWrapAttr(svg?.getAttribute('data-wrap-l')), aspect, own, key, cap: chars > 0 ? { chars, row } : null, again: svg?.getAttribute('data-again') != null, group: false,
    floorW, names: nameSide(svg) };
}

/** The width a strip is laid out at, px (about twice a column's): a tracing whose card keeps its height when it is wider (a beat-by-beat record, a pressure profile, a reading, a flow
 *  bar) is drawn again at this width, and the page may set it across both columns under its words, as a textbook sets a tracing (notes-pages.ts stripOf; Day 4, 14 Dec: a short section
 *  left its tracing alone in one column beside blank paper). Its words print at the size they print at in a column: 880 px across 186 mm is a column's 420 px across 89. */
export const STRIP_W = 880;

/** The fewest empty rows of a figure's outline, top or foot, that are cut off it (trimEmpty). */
export const TRIM_ROWS = 3;
/**
 * Cuts off a figure the rows at its top and foot that its own outline finds empty (nothing drawn, no name), so no blank band stands in the figure's box beside the words (HVPG 1, 14 Dec:
 * the top third of the catheter's route was paper, and the words stepped in beside it). The svg's viewBox, height and outline are cut together, once: a figure already trimmed has
 * no empty row left at either end.
 */
export function trimEmpty(svg: Element): void {
  const r = parseWrapAttr(svg.getAttribute('data-wrap')), l = parseWrapAttr(svg.getAttribute('data-wrap-l'));
  const vb = /^(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)$/.exec(svg.getAttribute('viewBox') ?? '');
  if (!r || !vb) return;
  const blank = (i: number): boolean => r[i]! <= 0.01 && (!l || (l[i] ?? 0) <= 0.01);
  const [x, y, w, h] = vb.slice(1).map(Number) as [number, number, number, number], n = r.length;
  let a = 0, b = n;
  while (a < b && blank(a)) a++;
  while (b > a && blank(b - 1)) b--;
  // (never into a row that holds ink the coarse outline missed (a faint atrium at a figure's top, Sites 12 and 15 on iPhone, 14 Dec) or a name: the ink grid and every text's
  // height bound the cut, and a row of air is kept above and below what is drawn)
  const ink = parseInkAttr(svg.getAttribute('data-ink'));
  if (ink) {
    const rowsInk = Array.from({ length: ink.h }, (_, j) => ink.grid.subarray(j * ink.w, (j + 1) * ink.w).some((v) => v > 0));
    const i0 = rowsInk.indexOf(true), i1 = rowsInk.lastIndexOf(true);
    if (i0 >= 0) { a = Math.min(a, Math.floor((i0 / ink.h) * n)); b = Math.max(b, Math.ceil(((i1 + 1) / ink.h) * n)); }
  }
  const ys = textYs(svg).map((t) => ((t - y) / h) * n);
  if (ys.length) { a = Math.min(a, Math.floor(Math.min(...ys)) - 1); b = Math.max(b, Math.ceil(Math.max(...ys)) + 1); }
  a = Math.max(0, a - 1);
  b = Math.min(n, b + 1);
  const top = a >= TRIM_ROWS ? a : 0, foot = n - b >= TRIM_ROWS ? n - b : 0;
  // (and its sides: the air left and right of what it draws, its names and its ink, cut to TRIM_SIDE of its width (design lead rule 4, 15 Dec: "the figure is a small picture inside a much
  // larger white box", circulation p2 on his phone): the outline is read again against the narrower box)
  const rows = r.slice(top, n - foot), lefts = l?.slice(top, n - foot) ?? null;
  let x0 = 1, x1 = 0;
  rows.forEach((v, i) => { if (v > 0.01) x1 = Math.max(x1, v); const lv = lefts?.[i] ?? 0; if (lv > 0.01) x0 = Math.min(x0, 1 - lv); });
  // (only a figure that carries both outlines: the reach of each row from either edge is what is read again against the narrower box)
  if (!lefts) { x0 = 0; x1 = 1; }
  if (ink) {
    const cols = Array.from({ length: ink.w }, (_, i) => Array.from({ length: ink.h }, (_, j) => ink.grid[j * ink.w + i]!).some((v) => v > 0));
    const c0 = cols.indexOf(true), c1 = cols.lastIndexOf(true);
    if (c0 >= 0) { x0 = Math.min(x0, c0 / ink.w); x1 = Math.max(x1, (c1 + 1) / ink.w); }
  }
  if (lefts) for (const [nx, nw] of nameXs(svg)) { x0 = Math.min(x0, (nx - x) / w); x1 = Math.max(x1, (nx + nw - x) / w); }
  x0 = Math.max(0, x0 - TRIM_SIDE);
  x1 = Math.min(1, x1 + TRIM_SIDE);
  const cutL = x0 >= 2 * TRIM_SIDE ? x0 : 0, cutR = 1 - x1 >= 2 * TRIM_SIDE ? 1 - x1 : 0;
  if (!top && !foot && !cutL && !cutR) return;
  const y1 = y + (h * top) / n, h1 = (h * (n - top - foot)) / n, xa = x + w * cutL, w1 = w * (1 - cutL - cutR), k = 1 - cutL - cutR;
  const sides = cutL > 0 || cutR > 0;
  svg.setAttribute('viewBox', `${sides ? xa.toFixed(2) : x} ${y1.toFixed(2)} ${sides ? w1.toFixed(2) : w} ${h1.toFixed(2)}`);
  if (svg.getAttribute('height')) svg.setAttribute('height', h1.toFixed(2));
  if (sides && svg.getAttribute('width')) svg.setAttribute('width', w1.toFixed(2));
  // (each row's reach from the box's left (data-wrap) and from its right (data-wrap-l), measured again from the cut edges; an empty row stays empty)
  const fit = (v: number, cut: number): number => (v > 0.01 ? Math.min(1, Math.max(0, (v - cut) / k)) : 0);
  svg.setAttribute('data-wrap', (sides ? rows.map((v) => +fit(v, cutL).toFixed(4)) : rows).join(','));
  if (lefts) svg.setAttribute('data-wrap-l', (sides ? lefts.map((v) => +fit(v, cutR).toFixed(4)) : lefts).join(','));
}

/** The air kept each side of what a figure draws when its sides are cut (trimEmpty), as a share of its width: about 2 mm at a plate's size. */
export const TRIM_SIDE = 0.02;
/** The left edge and width of each name an svg sets (figures/svg.ts data-name: x y w h f), in its own units. */
function nameXs(svg: Element): [number, number][] {
  return Array.from(svg.children ?? []).map((g) => (g.getAttribute('data-name') ?? '').split(' ').map(Number)).filter((b) => b.length >= 4 && b[2]! > 0).map((b) => [b[0]!, b[2]!]);
}

/** The heights of every text an svg draws (its names), in its own units. */
function textYs(e: Element): number[] {
  const own = e.tagName.toLowerCase() === 'text' ? [Number(e.getAttribute('y'))].filter(Number.isFinite) : [];
  return [...own, ...Array.from(e.children ?? []).flatMap((k) => textYs(k))];
}

/** A block with a figure, taken apart for its plate: kept whole so a plate can be made again for another sheet. Every piece is the section's own (a copy of it): nothing is said twice and no number
 *  is made here. */
export interface Story {
  /** the section the block was (its copy): the pieces that go on in the columns are styled as its fragments */
  sec: HTMLElement;
  head: HTMLElement[]; fig: HTMLElement; rows: number[]; aspect: number; key: boolean | number; cap: Cap | null;
  /** the least width its names allow, mm (FigureRead.floorW, plateHolds) */
  floorW: number;
  /** the outline read from the figure's right edge (figures/wrap.ts wrapRowsLeft), for a plate set at the right of the page; null where the figure carries none */
  left: number[] | null;
  /** the side of the drawing its names stand on (nameSide): the plate sets the figure there, the words on the other side */
  names: 'l' | 'r' | null;
  /** a column plate (HALF_W_SHARE): its words are short, or its view was printed before (handout.ts marks the figure's svg `data-again`); never the opening block */
  half: boolean;
  /** the block's key line, set as the plate's standfirst */
  line: HTMLElement | null;
  /** the block's equations, centred under the key line, across (handout.ts eqsHTML) */
  eqs?: HTMLElement | null;
  /** the background, a paragraph each; the empty shell a paragraph is printed in */
  paras: string[]; say: HTMLElement | null;
  /** its first paragraph opens the notes' words (handout.ts `lead`: set with a drop cap) */
  lead: boolean;
  /** it opens a part of the talk (its kicker) with a wide view (HERO_ASPECT) not printed before, and is not the opening block: its figure is a hero (HERO_W_SHARE) */
  hero: boolean;
  /** its figure is a group of panels (figures/group.ts): the page's width, never a column plate */
  group: boolean;
  /** the questions, whole */
  asks: HTMLElement[];
  /** what is on screen, the chart (or each of a slide's many pictures), then the sources: they print in the columns under the plate */
  after: HTMLElement[];
}

/** The story of a block's section (a copy: the caller keeps the section for the columns), or null when the block is not a plate (no wrap figure). */
export function storyOf(sec: HTMLElement): Story | null {
  const f = figureOf(sec);
  const parts = kids(sec), top = first(parts, 'top');
  if (!f || !top) return null;
  const t = kids(top), sayEl = first(parts, 'say');
  const many = parts.filter((p) => has(p, 'pic') && has(p, 'many'));
  const ps = sayEl ? kids(sayEl).filter((p) => !has(p, 'lbl')) : [];
  const paras = ps.map((p) => p.textContent ?? '').filter((x) => x.trim()), lead = !!ps[0] && has(ps[0], 'lead');
  const hero = !lead && !f.again && f.own >= HERO_ASPECT && t.some((e) => has(e, 'kick'));
  return {
    sec, fig: f.fig, rows: f.rows, left: f.left, names: f.names, aspect: f.aspect, key: f.key, cap: f.cap, floorW: f.floorW,
    // (the opening figure, under the cover, is never a column plate: page 1 opens with the figure first, its words beside it)
    half: !f.group && !lead && !hero && (f.again || paras.join(' ').length < SHORT_CHARS),
    hero, group: f.group,
    head: t.filter((e) => has(e, 'kick') || e.tagName.toLowerCase() === 'h2'),
    line: first(t, 'line-say') ?? null,
    eqs: first(t, 'eqs') ?? null,
    paras,
    lead,
    say: sayEl ? (sayEl.cloneNode(false) as HTMLElement) : null,
    asks: parts.filter((e) => has(e, 'ask')),
    after: [...t.filter((e) => has(e, 'screen') || (has(e, 'pic') && !has(e, 'many'))), ...many, ...parts.filter((e) => has(e, 'src'))],
  };
}

/** A paragraph of the background in its shell, as the columns print one (`cont` when it goes on from a sentence the plate printed). */
export function paraEl(s: Story, text: string, cont = false, lead = false): HTMLElement {
  const shell = s.say ? (s.say.cloneNode(false) as HTMLElement) : make(s.sec, 'div', 'say');
  const p = make(s.sec, 'p', lead ? 'lead' : '');
  p.textContent = text;
  shell.append(p);
  if (cont) shell.classList.add('cont');
  return shell;
}

/** The plate's elements for a story at a figure size: the section (`slide plate`), its head (the kicker and title across), its body (the figure at the left, out of the flow and behind the
 *  words, as tall as `--fh`), and the words' box beside it with the floats in it (the key line goes in the head, across). The background and the questions are added by the one who measures (fill). */
export function plateEls(s: Story, g: Plate, side: 'l' | 'r' = 'l'): { plate: HTMLElement; head: HTMLElement; body: HTMLElement; text: HTMLElement } {
  const plate = make(s.sec, 'section', `${s.sec.className} plate${side === 'r' ? ' at-r' : ''}`), head = make(s.sec, 'div', 'plate-head');
  // (the key line across, under the title, before the figure: it never wraps round it, rec 2)
  head.append(...s.head.map(copy), ...(s.line ? [copy(s.line)] : []), ...(s.eqs ? [copy(s.eqs)] : []));
  const body = make(s.sec, 'div', 'plate-body'), text = make(s.sec, 'div', 'plate-text');
  body.style.setProperty('--fw', `${g.figW.toFixed(2)}mm`);
  body.style.setProperty('--fh', `${g.steps.reduce((a, x) => a + x.h, 0).toFixed(2)}mm`);
  // (a float a run of lines, cut where the first three lines end, so an initial can widen those alone: fill, rec 7)
  const cut = DC_LINES * BAND_MM;
  let at = 0;
  const runs = g.steps.flatMap((st) => {
    const top = at;
    at += st.h;
    return top < cut - 1e-6 && at > cut + 1e-6 ? [{ w: st.w, h: cut - top, dc: true }, { w: st.w, h: at - cut, dc: false }] : [{ ...st, dc: top < cut - 1e-6 }];
  });
  // (the initial's three lines start together, at the farthest of them, so the letter stands square beside all three)
  // (and the letter never stands left of where the lines under it start: set at the paragraph's edge, it is never beside empty paper; the lines under it may reach further in, where the figure
  // narrows, as the samples he approved set it (14 Dec; he circled an initial standing out beside blank paper, run16))
  const below = runs.find((r) => !r.dc)?.w ?? 0;
  const dcW = Math.max(0, below, ...runs.filter((r) => r.dc).map((r) => r.w));
  if (s.lead && side === 'l') for (const r of runs) if (r.dc) r.w = dcW;
  // (a float a line: each as tall as a line of the words, in the words' own unit, so a line meets exactly one float and never takes the next one's width for a hair of rounding (run16: the
  // fourth line stood indented under the initial); only the figure's last part line and its caption's band are set in mm)
  for (const st of runs) {
    let t = st.h;
    while (t > 1e-3) {
      const line = t > BAND_MM - 1e-3, h = line ? BAND_MM : t;
      const sp = make(s.sec, 'div', side === 'r' ? 'plate-sp r' : 'plate-sp');
      sp.setAttribute('data-w', String(st.w));
      sp.setAttribute('data-h', h.toFixed(3));
      if (st.dc && side === 'l') sp.setAttribute('data-dc-line', '');
      sp.style.setProperty('width', `${st.w}mm`); sp.style.setProperty('height', line ? `${BODY_LINE_PT}pt` : `${h.toFixed(3)}mm`);
      text.append(sp);
      t -= h;
    }
  }
  body.append(copy(s.fig), text);
  plate.append(head, body);
  return { plate, head, body, text };
}

/** Splits a paragraph between sentences, as a journal column breaks it. */
export const sentencesOf = (text: string): string[] => text.split(/(?<=[.?!])\s+(?=[A-Z(“"])/);

/**
 * Fills the words' box of a plate with what fits beside the figure: what is on screen (the case, the readings: each whole), then the background paragraph by paragraph and then sentence by
 * sentence, then whole questions, then the chart and the sources (each whole), while `over()` (the body grown past the figure's height) stays false (`drop` takes a tried piece off again:
 * notes-pages.ts owns the one place a laid node is taken off). Returns what is left for the columns, in that order: what is on screen left, the rest of the background (its first piece `cont`
 * when a paragraph was broken), the questions left, then the chart and the sources left.
 */
export function fill(s: Story, text: HTMLElement, over: () => boolean, drop: (e: HTMLElement) => void): HTMLElement[] {
  const rest: HTMLElement[] = [];
  let full = false;
  // (whole pieces in order, each only whole and only while it fits: the words' box is never left half empty beside the figure while the block goes on under it, and nothing is put out of
  // its order; a chart that does not fit at the measure beside the figure is tried at its narrowest, four fifths of a column (handout.ts), so it is shorter: the samples' chart beside its figure)
  const whole = (es: HTMLElement[]): number => {
    let k = 0;
    for (; k < es.length && !full; k++) {
      const q = copy(es[k]!);
      text.append(q);
      if (over() && has(q, 'pic')) q.style.setProperty('width', `calc(var(--col) * ${CHART_SHARE})`);
      if (over()) { drop(q); full = true; break; }
    }
    return k;
  };
  // (what the slide shows in words, the case and its readings, opens the words beside the figure, under the key line, as it does in the columns (notes-pdf-layout.md: title, key line, what is on
  // the slide, then the background and the questions). Put after them, the case printed under the block's question, its answer before the patient it is about (Sites 3, 14 Dec).
  // The opening block keeps its initial on the article's first words: its case follows its background, still before any question)
  // (one that does not fit beside the figure waits for the columns without closing the words' box: the background still fills beside the figure, and the questions and the chart wait with it,
  // so the case still comes before its question. Closing the box left the paper beside every plate blank, 35 to 45% of the page (Sites 2, 3, 4 and 7, 14 Dec))
  const screens = s.after.filter((e) => has(e, 'screen')), others = s.after.filter((e) => !has(e, 'screen'));
  let waits = false;
  // (what is on screen goes beside the figure a piece at a time, the case, its readings, its lab table, in order: taken whole, the case and its tables were taller than the room left
  // beside the figure, so all of it waited and the paper there stood blank, 40 to 70 mm beside the opening plate (design lead ruling A3, 14 Dec). The pieces that fit stay; the rest
  // goes on in the columns, in its order)
  const onScreen = (): void => {
    for (const e of screens) {
      if (full || waits) { rest.push(copy(e)); continue; }
      const q = copy(e);
      text.append(q);
      if (!over()) continue;
      const pieces = kids(q);
      for (const k of pieces) drop(k);
      let n = 0;
      for (; n < pieces.length; n++) {
        q.append(pieces[n]!);
        if (over()) { drop(pieces[n]!); break; }
      }
      waits = true;
      if (n === 0) { drop(q); rest.push(copy(e)); continue; }
      const left = e.cloneNode(false) as HTMLElement;
      left.classList.add('cont');
      left.append(...pieces.slice(n));
      if (left.children.length) rest.push(left);
    }
  };
  if (!s.lead) onScreen();
  const say = s.say ? (s.say.cloneNode(false) as HTMLElement) : make(s.sec, 'div', 'say');
  text.append(say);
  // (the first paragraph keeps its drop cap when it opens the notes' words, a head of it too; the rest of it, going on, has none)
  const p = (t: string, lead = false): HTMLElement => { const e = make(s.sec, 'p', lead ? 'lead' : ''); e.textContent = t; return e; };
  // (the opening paragraph beside the figure opens with a real initial three lines deep: the first three lines' floats are widened by its room, and the letter is set at the first line's
  // start over them, drawn by the plate (a float cannot rise above the floats that trace the figure, so a floated cap took the words under it: notes critique 13 Dec, rec 7))
  const letter = s.lead ? /^[A-Za-z]/.exec(s.paras[0] ?? '')?.[0] ?? '' : '';
  const sps = ([...text.children] as HTMLElement[]).filter((k) => k.classList.contains('plate-sp') && k.getAttribute('data-dc-line') != null);
  const initial = (on: boolean): void => {
    for (const sp of sps) sp.style.setProperty('width', `${(Number(sp.getAttribute('data-w')) + (on ? dcRoom(letter) : 0)).toFixed(2)}mm`);
    const body = text.parentElement;
    if (!body) return;
    if (on) { body.setAttribute('data-dc', letter); body.style.setProperty('--dc-x', `${Number(sps[0]?.getAttribute('data-w') ?? 0)}mm`); }
    else { body.removeAttribute('data-dc'); body.style.removeProperty('--dc-x'); }
  };
  if (letter && sps.length) initial(true);
  let i = 0;
  for (; i < s.paras.length && !full; i++) {
    const lead = s.lead && i === 0, para = p(s.paras[i]!, lead);
    say.append(para);
    if (!over()) continue;
    drop(para);
    // (the longest run of the paragraph's sentences that fits beside the figure stays; the rest starts the columns)
    const said = sentencesOf(s.paras[i]!);
    let lo = 0, hi = said.length - 1;
    while (lo < hi) {
      const k = Math.ceil((lo + hi) / 2), head = p(said.slice(0, k).join(' '), lead);
      say.append(head);
      if (over()) hi = k - 1; else lo = k;
      drop(head);
    }
    if (lo > 0) { say.append(p(said.slice(0, lo).join(' '), lead)); rest.push(paraEl(s, said.slice(lo).join(' '), true)); } else rest.push(paraEl(s, s.paras[i]!, false, lead));
    full = true;
  }
  for (; i < s.paras.length; i++) rest.push(paraEl(s, s.paras[i]!, false, s.lead && i === 0));
  // (no part of the opening paragraph stayed beside the figure: no initial in the plate; the paragraph keeps its drop cap in the columns)
  if (letter && !([...say.children] as HTMLElement[]).some((k) => k.classList.contains('lead'))) initial(false);
  if (!say.children.length) drop(say);
  if (s.lead) onScreen();
  // (then whole questions, and then the chart and the sources, in order; none of them beside the figure while the case they follow waits for the columns)
  const blocked = waits && !full;
  if (waits) full = true;
  const a = whole(s.asks);
  rest.push(...s.asks.slice(a).map(copy));
  const b = full ? 0 : whole(others);
  const left = others.slice(b);
  // (page 1's running order is no part of the block: it stands beside the opening figure where it fits, even while the block's case waits for the columns, rather than go on overleaf
  // (design lead ruling A3, 14 Dec: "In this chapter" on page 2 with the paper beside Fig. 1 blank))
  const r = blocked ? left.findIndex((e) => has(e, 'rail')) : -1;
  if (r >= 0) { full = false; if (whole([left[r]!]) === 1) left.splice(r, 1); }
  rest.push(...left.map(copy));
  return rest;
}
