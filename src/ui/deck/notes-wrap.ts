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
export const AIR_MM = 3;
/** The line of the background, pt (the approved magazine samples, 14 Dec: 9.3 pt Fraunces on 13.2 pt; handout.ts BODY). */
export const BODY_LINE_PT = 13.2;
/** The height of one band of the outline, mm: one line of the background, so each line meets one band. */
export const BAND_MM = (BODY_LINE_PT * 25.4) / 72;
/** The words' edge beside a figure is set in whole steps of this, mm, */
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
/** The mark on a figure drawn in the wide frame (figures/blocks.ts WIDE_FRAME, put on by figures/notes-page.ts): a figure of a view that lies across the stage. It spans the sheet as a hero does
 *  wherever its block stands in a part, not only where it opens one: in a column plate (half the measure) it is a band 50 mm tall that its names cannot be read in (Mohammad, 15 Dec: the
 *  sinusoid "squished" in one column). The mark, not a shape: the frame decides what is a panorama and the page prints what it was given. */
export const WIDE_MARK = 'data-wide';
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
/** The least a figure's caption is set wide, mm (about 40 characters of its 8 pt face): beside a small figure it stands in a column at least this wide, under the picture and past its edge,
 *  never in the picture's own 30 mm (17 Dec, the 31 other talks' review, kind L: Meso-Rex Fig. 4, Masld 4, Prehepatic 9, Two lesions 14, Day 9, Ten years 16 had 6 to 9 short lines). */
export const CAP_MIN_MM = 60;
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
  /** the caption's width, mm, where it is set wider than the figure (CAP_MIN_MM); 0 where it is as wide as the figure */
  capW: number;
  /** the stack of floats: from the top, each `h` tall and `w` wide, equal neighbours joined; the last covers the lens key when there is one */
  steps: Step[];
}

/** The height a figure is given on a sheet with `room` mm of height: its share of it. */
export const figShare = (room: number): number => FIG_SHARE * room;

/**
 * The plate of a figure with this outline (`rows`, how far across its width the drawing reaches, down its height) and this shape (`aspect`, width over height) on a page `w` mm wide, with at
 * most `maxH` mm of height for the figure: the figure as large as FIG_W_SHARE of the page and `maxH` allow, and no wider than leaves the words MIN_MEASURE_MM beside its widest line; then
 * one straight edge where the words beside it start, AIR_MM clear of the widest it draws, in whole SNAP_MM steps.
 */
export function plateOf(
  rows: readonly number[], aspect: number, w: number, maxH: number, key: boolean | number = false, share: number = FIG_W_SHARE, cap: Cap | null = null, inset = 0, across = false,
): Plate {
  // (a hero, the full width: a band its outline leaves too narrow for a line's measure is shut, the words go under it; any other figure leaves every band a measure)
  const hero = share >= HERO_W_SHARE, ext = Math.max(0, ...rows), far = hero ? w : w - MIN_MEASURE_MM;
  const figW = Math.max(30, Math.min(figWMax(w, share), maxH * aspect, ext > 0 && !hero ? (far - AIR_MM) / ext : Infinity,
    // (a caption or key as wide as the figure never reaches past where the words must stop: its box would lie over their last lines, Sites p5 Fig. 10, 17 Dec)
    key === true && !hero ? far - AIR_MM : Infinity));
  const figH = figW / aspect;
  // (the words beside the figure keep one straight edge, AIR_MM clear of the widest that the figure draws and names, down its height and its caption's: a rectangle, never a staircase
  // that follows its contour line by line (design lead, 15 Dec, from his Circulation p3: "the text follows the figure's diagonal edge", review item 21))
  const keyW = key === true ? figW : key || 0;
  // (a named caption under a small figure is set as wide as CAP_MIN_MM, where the room beside it keeps the words their measure: the figure's own step is as it was, the caption's band a step wider;
  // not on a figure that bleeds, whose caption is set in from its bled side)
  const capW = key === true && !hero && !inset && figW < CAP_MIN_MM - 1 ? Math.min(CAP_MIN_MM, far - AIR_MM) : 0;
  const keyH = cap && keyW ? captionMm(cap, (capW > figW ? capW : figW) - inset) : KEY_MM;
  const x0 = Math.max(ext * figW, Math.min(figW, keyW)) + AIR_MM;
  const x = Math.min(Math.ceil(x0 / SNAP_MM - 1e-9) * SNAP_MM, far), edge = hero && w - x < MIN_MEASURE_MM ? w : x;
  const wide = capW > figW + 1 ? Math.min(Math.ceil((capW + AIR_MM) / SNAP_MM - 1e-9) * SNAP_MM, far) : 0;
  // (a caption across the page under the plate (Try.capAcross): the words beside the figure keep its height alone, the caption's rows leave the stack)
  if (across && key === true && !hero) return { figW, figH, capW: 0, steps: [{ h: figH, w: Math.round(edge * 100) / 100 }] };
  const steps: Step[] = wide > edge + 0.5
    ? [{ h: figH, w: Math.round(edge * 100) / 100 }, { h: keyH, w: Math.round(wide * 100) / 100 }]
    : [{ h: figH + (keyW ? keyH : 0), w: Math.round(edge * 100) / 100 }];
  return { figW, figH, capW: wide > edge + 0.5 ? capW : 0, steps };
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
  fig: HTMLElement; rows: number[]; left: number[] | null; aspect: number; own: number; wide: boolean; key: boolean | number; cap: Cap | null; again: boolean;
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
/** Whether a figure was drawn in the wide frame (WIDE_MARK on its svg). */
export function isWideFig(fig: HTMLElement): boolean {
  const pic = first(kids(fig), 'fig-pic'), svg = pic ? kids(pic)[0] : undefined;
  return !!svg && svg.getAttribute(WIDE_MARK) != null;
}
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
    const read: FigureRead = { fig, rows: Array(ROWS).fill(1), left: null, aspect: ar, own: ar, wide: false, key: true, cap, again: false, group: true, floorW: groupFloorW(fig), names: null };
    return ar > 0.3 && ar < 6 ? read : null;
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
  const wide = !!svg && svg.getAttribute(WIDE_MARK) != null;
  const again = svg?.getAttribute('data-again') != null;
  return { fig, rows, left: parseWrapAttr(svg?.getAttribute('data-wrap-l')), aspect, own, wide, key, cap: chars > 0 ? { chars, row } : null, again, group: false,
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
  const f = svgFacts(svg);
  const cut = f ? cutAttrs(f, extentOf(f)) : null;
  if (!cut) return;
  for (const [k, v] of Object.entries(cut)) if (v != null && (k === 'viewBox' || k.startsWith('data-') || svg.getAttribute(k))) svg.setAttribute(k, v);
}

/** What a figure says of its own extent: its view, its outline read from its left (`r`, data-wrap) and from its right (`l`, data-wrap-l), its strong ink, each name's left edge and width,
 *  and the height of every text it sets, all in its own units. */
export interface SvgFacts {
  vb: [number, number, number, number]; r: number[]; l: number[] | null; ink: ReturnType<typeof parseInkAttr>; names: [number, number][]; ys: number[];
}
/** A figure element's facts, or null where it carries no outline or view. */
export function svgFacts(svg: Element): SvgFacts | null {
  const r = parseWrapAttr(svg.getAttribute('data-wrap')), vb = /^(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)$/.exec(svg.getAttribute('viewBox') ?? '');
  if (!r || !vb) return null;
  return { vb: vb.slice(1).map(Number) as SvgFacts['vb'], r, l: parseWrapAttr(svg.getAttribute('data-wrap-l')), ink: parseInkAttr(svg.getAttribute('data-ink')), names: nameXs(svg),
    ys: textYs(svg) };
}
/** Where a figure's drawing and names lie: rows [a, b) of its outline and the share [x0, x1] of its width, with the air trimEmpty keeps round them (a row each way, TRIM_SIDE each side,
 *  the room each name may grow into on paper). */
export interface Extent { a: number; b: number; x0: number; x1: number }
export function extentOf(f: SvgFacts): Extent {
  const { r, l, ink } = f, [, y, w, h] = f.vb, x = f.vb[0], n = r.length;
  const blank = (i: number): boolean => r[i]! <= 0.01 && (!l || (l[i] ?? 0) <= 0.01);
  let a = 0, b = n;
  while (a < b && blank(a)) a++;
  while (b > a && blank(b - 1)) b--;
  // (never into a row that holds ink the coarse outline missed (a faint atrium at a figure's top, Sites 12 and 15 on iPhone, 14 Dec) or a name: the ink grid and every text's
  // height bound the cut, and a row of air is kept above and below what is drawn)
  if (ink) {
    const rowsInk = Array.from({ length: ink.h }, (_, j) => ink.grid.subarray(j * ink.w, (j + 1) * ink.w).some((v) => v > 0));
    const i0 = rowsInk.indexOf(true), i1 = rowsInk.lastIndexOf(true);
    if (i0 >= 0) { a = Math.min(a, Math.floor((i0 / ink.h) * n)); b = Math.max(b, Math.ceil(((i1 + 1) / ink.h) * n)); }
  }
  const ys = f.ys.map((t) => ((t - y) / h) * n);
  if (ys.length) { a = Math.min(a, Math.floor(Math.min(...ys)) - 1); b = Math.max(b, Math.ceil(Math.max(...ys)) + 1); }
  a = Math.max(0, a - 1);
  b = Math.min(n, b + 1);
  // (and its sides: the air left and right of what it draws, its names and its ink, cut to TRIM_SIDE of its width (design lead rule 4, 15 Dec: "the figure is a small picture inside a much
  // larger white box", circulation p2 on his phone): read on the rows kept)
  let x0 = 1, x1 = 0;
  for (let i = a; i < b; i++) { if (r[i]! > 0.01) x1 = Math.max(x1, r[i]!); const lv = l?.[i] ?? 0; if (lv > 0.01) x0 = Math.min(x0, 1 - lv); }
  // (only a figure that carries both outlines: the reach of each row from either edge is what is read again against the narrower box)
  if (!l) return { a, b, x0: 0, x1: 1 };
  if (ink) {
    const cols = Array.from({ length: ink.w }, (_, i) => Array.from({ length: ink.h }, (_, j) => ink.grid[j * ink.w + i]!).some((v) => v > 0));
    const c0 = cols.indexOf(true), c1 = cols.lastIndexOf(true);
    if (c0 >= 0) { x0 = Math.min(x0, c0 / ink.w); x1 = Math.max(x1, (c1 + 1) / ink.w); }
  }
  // (a name keeps the room it may grow into on paper, GROW_MAX times its stage size: cut to its stage box, a grown name at the page's edge was cut off, Circulation Fig. 1. A name grows
  // about its middle (grow.ts growTransform), so each side gains half the extra width; the whole extra width each side kept two name-widths of paper beside an edge name, Circulation Fig. 3's
  // 19 mm at its right, 15 Dec)
  const grow = (nw: number): number => ((GROW_MAX - 1) / 2) * nw;
  for (const [nx, nw] of f.names) { x0 = Math.min(x0, (nx - grow(nw) - x) / w); x1 = Math.max(x1, (nx + nw + grow(nw) - x) / w); }
  return { a, b, x0: Math.max(0, x0 - TRIM_SIDE), x1: Math.min(1, x1 + TRIM_SIDE) };
}
/** The extent that holds every one of `es`: the panels of a group share one stage and one scale, so they are cut as one (figures/group-crop.ts). */
export const unionExtent = (es: readonly Extent[]): Extent =>
  ({ a: Math.min(...es.map((e) => e.a)), b: Math.max(...es.map((e) => e.b)), x0: Math.min(...es.map((e) => e.x0)), x1: Math.max(...es.map((e) => e.x1)) });
/** A figure's attributes once cut to `e` (TRIM_ROWS of empty rows or more at its top or foot, 2 x TRIM_SIDE of its width or more at a side): its view, its size and its outline, read again
 *  from the cut edges; null when nothing is cut. */
export function cutAttrs(f: SvgFacts, e: Extent): Record<'viewBox' | 'height' | 'data-wrap', string> & Record<'width' | 'data-wrap-l', string | null> | null {
  const { r, l } = f, [x, y, w, h] = f.vb, n = r.length;
  const top = e.a >= TRIM_ROWS ? e.a : 0, foot = n - e.b >= TRIM_ROWS ? n - e.b : 0;
  const cutL = e.x0 >= 2 * TRIM_SIDE ? e.x0 : 0, cutR = 1 - e.x1 >= 2 * TRIM_SIDE ? 1 - e.x1 : 0;
  if (!top && !foot && !cutL && !cutR) return null;
  const rows = r.slice(top, n - foot), lefts = l?.slice(top, n - foot) ?? null;
  const y1 = y + (h * top) / n, h1 = (h * (n - top - foot)) / n, xa = x + w * cutL, w1 = w * (1 - cutL - cutR), k = 1 - cutL - cutR;
  const sides = cutL > 0 || cutR > 0;
  // (each row's reach from the box's left (data-wrap) and from its right (data-wrap-l), measured again from the cut edges; an empty row stays empty)
  const fit = (v: number, cut: number): number => (v > 0.01 ? Math.min(1, Math.max(0, (v - cut) / k)) : 0);
  return {
    viewBox: `${sides ? xa.toFixed(2) : x} ${y1.toFixed(2)} ${sides ? w1.toFixed(2) : w} ${h1.toFixed(2)}`, height: h1.toFixed(2), width: sides ? w1.toFixed(2) : null,
    'data-wrap': (sides ? rows.map((v) => +fit(v, cutL).toFixed(4)) : rows).join(','),
    'data-wrap-l': lefts ? (sides ? lefts.map((v) => +fit(v, cutR).toFixed(4)) : lefts).join(',') : null,
  };
}

/** The air kept each side of what a figure draws when its sides are cut (trimEmpty), as a share of its width: about 2 mm at a plate's size. */
export const TRIM_SIDE = 0.02;
/** The left edge and width of each name an svg sets (figures/svg.ts data-name: x y w h f), in its own units. */
function nameXs(svg: Element): [number, number][] {
  return Array.from(svg.children ?? []).map((g) => (g.getAttribute('data-name') ?? '').split(' ').map(Number)).filter((b) => b.length >= 4 && b[2]! > 0).map((b) => [b[0]!, b[2]!]);
}

/** The least clear paper kept between a printer's edge and anything a figure draws, mm: a home printer cannot print into the outer 5 mm (its dead band). */
export const SAFE_EDGE_MM = 5;
/** The outer margin of the notes' sheet, mm (notes-pages.ts MARGINS, left and right; tests/notes-bleed.test.ts keeps the two equal). */
export const OUTER_MARGIN_MM = 15;
/** How far a plate figure's box runs past the type area at its bled side, mm: into the margin, never nearer the paper's edge than SAFE_EDGE_MM. */
export const BLEED_MAX_MM = OUTER_MARGIN_MM - SAFE_EDGE_MM;
/** The clear paper kept between what a figure draws or names and the edge of its bled strip, mm. */
export const BLEED_AIR_MM = 1;
/** A bleed under this is not worth a figure's box running into the margin. */
export const BLEED_MIN_MM = 2;
/**
 * The share of a figure's width that is free at its `side` ('l' or 'r') of anything the figure draws or says: its strong ink (`data-ink`), its outline (`data-wrap` read from the left, `data-wrap-l`
 * from the right: where it draws anything, the organ's tissue included, though not the fade round it, which is under EDGE) and its names, each grown as far as names grow (as extentOf reads
 * them). -1 where the figure does not say (no ink grid, no outline at that side, no view): it never bleeds.
 */
export function freeEdge(svg: Element | undefined, side: 'l' | 'r', what: 'all' | 'names' = 'all'): number {
  if (!svg) return -1;
  const vb = /^(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)$/.exec(svg.getAttribute('viewBox') ?? ''), ink = parseInkAttr(svg.getAttribute('data-ink'));
  if (!vb || !ink) return -1;
  const x = Number(vb[1]), w = Number(vb[3]);
  let x0 = 1, x1 = 0;
  const cols = Array.from({ length: ink.w }, (_, i) => Array.from({ length: ink.h }, (_, j) => ink.grid[j * ink.w + i]!).some((v) => v > 0));
  const c0 = cols.indexOf(true), c1 = cols.lastIndexOf(true);
  if (c0 >= 0 && what === 'all') { x0 = c0 / ink.w; x1 = (c1 + 1) / ink.w; }
  if (what === 'all') {
    // (the outline of the whole drawing, pale tissue too: a bled strip never cuts an organ, only the fade round it)
    const r = parseWrapAttr(svg.getAttribute('data-wrap')), l = parseWrapAttr(svg.getAttribute('data-wrap-l'));
    const own = side === 'l' ? l : r;
    if (!own) return -1;
    for (const v of own) if (v > 0.01) { if (side === 'l') x0 = Math.min(x0, 1 - v); else x1 = Math.max(x1, v); }
  }
  for (const [nx, nw] of nameXs(svg)) { const g = (GROW_MAX - 1) * nw; x0 = Math.min(x0, (nx - g - x) / w); x1 = Math.max(x1, (nx + nw + g - x) / w); }
  if (x1 < x0) return what === 'names' ? 1 : -1;
  return Math.max(0, Math.min(1, side === 'l' ? x0 : 1 - x1));
}
/**
 * How far, mm, a figure of width `figW` (its box, the bled strip included) may run past the type area at its outer side: no further than the strip of it that is free of what it draws and names
 * (`free`, freeEdge, less BLEED_AIR_MM), and no further than BLEED_MAX_MM, which keeps SAFE_EDGE_MM of paper round it. A bled strip carries no label and no organ, only paper and the fade.
 */
export function bleedRoom(free: number, figW: number): number {
  if (!(free >= 0) || !(figW > 0)) return 0;
  const room = Math.min(BLEED_MAX_MM, free * figW - BLEED_AIR_MM);
  return room >= BLEED_MIN_MM ? room : 0;
}
/**
 * How far, mm, a plate's figure runs past the type area at its outer side (owner, 15 Dec 2026: "perfect letter magazine style looks w huge figures that bleed outside the paper when needed"; 17 Dec:
 * only where the strip is empty): its box is wider by that and its outer part lies in the margin, the words beside it keeping their measure. `w0` is the width the figure has without a bleed; the
 * bleed widens it, so the strip is free where `free * (w0 + b) - air >= b`. A figure that says nothing of where it draws never bleeds. plateEls asks again with the width the figure ends up at.
 */
export function bleedOf(free: number, w0: number): number {
  if (!(free >= 0) || !(w0 > 0) || free >= 1) return free >= 1 && w0 > 0 ? BLEED_MAX_MM : 0;
  return bleedRoom(free, w0 + Math.min(BLEED_MAX_MM, Math.max(0, (free * w0 - BLEED_AIR_MM) / (1 - free))));
}
/** How far a column figure in the first or last column may grow past its column into the outer margin and off the paper, mm: the plates' bleed. A figure that does sets `data-bleed` (mm) and
 *  `data-bleed-side` (l or r) on its `figure.fig`, so its names are kept inside the type area (notes-pages.ts bledCut); its caption keeps the column. */
export const COLUMN_BLEED_MM = BLEED_MAX_MM;

/** The first svg in an element, or in its descendants. */
function svgIn(e: Element): Element | undefined {
  if (e.tagName.toLowerCase() === 'svg') return e;
  for (const k of Array.from(e.children)) { const f = svgIn(k); if (f) return f; }
  return undefined;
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
  /** the initial raised in its line, never drawn by the plate (the words beside the figure open with the objectives, notes-pages.ts aims-side): the talk keeps its one initial (L7) */
  raised?: boolean;
  /** it opens a part of the talk (its kicker) with a wide view (HERO_ASPECT), or its figure was drawn in the wide frame (WIDE_MARK), not printed before,
   *  and is not the opening block: its figure is a hero (HERO_W_SHARE) */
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
  const hero = !lead && !f.again && f.own >= HERO_ASPECT && (t.some((e) => has(e, 'kick')) || f.wide);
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
export function plateEls(
  s: Story, g: Plate, side: 'l' | 'r' = 'l', bleedAsked = 0, sideHead = false, across: false | 'foot' | 'text' = false,
): { plate: HTMLElement; head: HTMLElement; body: HTMLElement; text: HTMLElement; cap: HTMLElement | null } {
  // (the bleed is judged again against the width the figure ends up at: its bled strip is free of what it draws, or it does not bleed, so no label or organ is ever cut by the margin)
  const bleed = bleedAsked > 0 ? Math.min(bleedAsked, bleedRoom(freeEdge(svgIn(s.fig), side), g.figW)) : 0;
  const plate = make(s.sec, 'section', `${s.sec.className} plate${side === 'r' ? ' at-r' : ''}`), head = make(s.sec, 'div', 'plate-head');
  // (the key line across, under the title, before the figure: it never wraps round it, rec 2)
  const line = s.line ? copy(s.line) : null;
  head.append(...s.head.map(copy), ...(line ? [line] : []), ...(s.eqs ? [copy(s.eqs)] : []));
  const body = make(s.sec, 'div', 'plate-body'), text = make(s.sec, 'div', 'plate-text');
  body.style.setProperty('--fw', `${g.figW.toFixed(2)}mm`);
  // (a caption wider than its figure: the plate's CSS sets it that wide, under the picture and past its edge)
  if (g.capW > g.figW && bleed === 0) { body.style.setProperty('--cw', `${g.capW.toFixed(2)}mm`); body.setAttribute('data-cw', ''); }
  // (a figure that bleeds: its box runs `bleed` mm past the type area at its outer side, and the words keep the measure they had, so each float is that much shorter from the plate's own edge)
  if (bleed > 0) { body.style.setProperty('--bl', `${bleed.toFixed(2)}mm`); body.setAttribute('data-bleed', bleed.toFixed(2)); }
  body.style.setProperty('--fh', `${g.steps.reduce((a, x) => a + x.h, 0).toFixed(2)}mm`);
  // (a float a run of lines, cut where the first three lines end, so an initial can widen those alone: fill, rec 7)
  const cut = DC_LINES * BAND_MM;
  let at = 0;
  const runs = g.steps.map((st) => ({ ...st, w: Math.max(0, Math.round((st.w - bleed) * 100) / 100) })).flatMap((st) => {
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
  // (`across`: the figure keeps its picture, its caption and keys stand as a row of their own across the plate's foot)
  const fig = copy(s.fig), capRow = across ? copy(s.fig) : null;
  if (capRow) {
    const [pics, rest] = [kids(fig).filter((k) => has(k, 'fig-pic')), kids(capRow).filter((k) => !has(k, 'fig-pic'))];
    fig.replaceChildren(...pics); capRow.replaceChildren(...rest);
    capRow.classList.add('cap-row');
  }
  body.append(fig, text);
  // (`sideHead`: the title and its key line are set in the words' column, beside the figure, which then starts at the plate's top: the figure rises by the head's height, magazine style)
  if (sideHead) { text.append(head); plate.append(body); } else plate.append(head, body);
  if (capRow && across === 'foot') plate.append(capRow);
  return { plate, head, body, text, cap: across === 'text' ? capRow : null };
}

/** How finely a chart beside a plate's figure is sized between its narrowest and a column: a share of a column. */
const CHART_STEP = 0.01;
/**
 * A chart laid beside a plate's figure that overflows the figure's height is set as wide as the room allows, between its narrowest (CHART_SHARE of a column, handout.ts) and a column: found by
 * halving, never the narrowest at once (Sites 1, 15 Dec: the pressure chart stood at four fifths of the column, indented from the words above it, with 9 mm of paper over it, when most of the
 * column fitted). Leaves the chart at its narrowest when even that overflows (the caller drops it).
 */
export function chartWidest(q: HTMLElement, over: () => boolean): void {
  const at = (share: number): void => q.style.setProperty('width', `calc(var(--col) * ${share})`);
  at(CHART_SHARE);
  if (over()) return;
  let lo = CHART_SHARE, hi = 1;
  at(hi);
  if (!over()) return;
  while (hi - lo > CHART_STEP) {
    const mid = (lo + hi) / 2;
    at(mid);
    if (over()) hi = mid; else lo = mid;
  }
  at(lo);
}

/** The abbreviations a sentence never ends on, though a capital may follow them ("Dr. Patel", "e.g. TIPS", "vs. HVPG"). "Fig." and "No." before a number need none: glue holds them
 *  with a no-break space, which is never a break. */
const ABBR = /(?:^|[\s(])(?:Drs?|Prof|vs|e\.g|i\.e|et al|approx|cf)\.$/i;
/** Splits a paragraph between sentences, as a journal column breaks it: after a full stop, a question or an exclamation mark, and the closing quote or bracket that goes with it, at an
 *  ordinary space (never a no-break space, which glue set to hold "Fig. 3" or "12 mmHg"), before a capital, an opening quote or bracket, or a number; never after an abbreviation.
 *  The pieces joined with one space give the paragraph back (Journal Notes review, 15 Dec). */
export const sentencesOf = (text: string): string[] => {
  const out: string[] = [];
  let at = 0;
  for (const m of text.matchAll(/([.?!][”"’)]*) +(?=[A-Z(“"0-9])/g)) {
    const end = m.index + m[1]!.length;
    if (ABBR.test(text.slice(at, end))) continue;
    out.push(text.slice(at, end));
    at = m.index + m[0].length;
  }
  out.push(text.slice(at));
  return out;
};

/** A sentence shorter than this, characters, is a widow when it stands alone at a column's foot or head (about two lines of a column). */
export const WIDOW_CHARS = 120;
/** Three lines of a column, characters: what a break between words must keep here over a break between sentences; the piece it keeps is more than two lines,
 *  WIDOW_CHARS (design lead ruling, 14 Dec pm). */
export const LINES_CHARS = 180;
/** Two lines of a column, characters: the least under a heading at a column's foot or in each piece of a split answer (owner, 17 Dec). */
export const HEAD_CHARS = 75;

/**
 * Where a paragraph breaks when only part of it fits (`fits`, whether a head of it does): between sentences, the most that fit, less the last when that would leave one short sentence
 * (under WIDOW_CHARS) to go on alone, and none when what stays is one short sentence; or between words, at an ordinary space, where that keeps LINES_CHARS more than the sentences can and
 * leaves WIDOW_CHARS or more on each side, never just after a sign ("≥ 10") (design lead ruling, 14 Dec pm).
 * The stay and the go-on, or null where no break keeps the ruling: the whole paragraph goes on.
 * One rule for every place a paragraph breaks: beside a plate's figure (fill) as at a column's foot. `widows` false where nothing stands alone: the words beside a plate run straight on
 * into the columns under it, so its sentences keep as many as fit (with the widow rules there, 15 Dec, endoscopy's opening plate gave up a sentence and left 19 mm of its columns blank).
 */
export function breakToFit(text: string, fits: (head: string) => boolean, widows = true): [string, string] | null {
  const most = (bits: readonly string[]): number => {
    let lo = 0, hi = bits.length - 1;
    while (lo < hi) {
      const k = Math.ceil((lo + hi) / 2);
      if (fits(bits.slice(0, k).join(' '))) lo = k; else hi = k - 1;
    }
    return lo;
  };
  // (never after a comparison or a sign set apart from its number: "HVPG ≥ | 10" would end a line on the sign)
  const said = sentencesOf(text), words = text.split(/(?<![<>≤≥=±≈~]) /);
  let k = said.length > 1 ? most(said) : 0;
  if (widows && k > 1 && said.length - k === 1 && said.at(-1)!.length < WIDOW_CHARS) k--;
  if (widows && k === 1 && said[0]!.length < WIDOW_CHARS) k = 0;
  if (widows && k > 0 && said.length - k === 1 && said.at(-1)!.length < WIDOW_CHARS) k = 0;
  const sHead = said.slice(0, k).join(' ');
  const w = words.length > 1 ? most(words) : 0, wHead = words.slice(0, w).join(' '), wTail = words.slice(w).join(' ');
  if (wHead.length > WIDOW_CHARS && wTail.length >= WIDOW_CHARS && wHead.length >= sHead.length + LINES_CHARS) return [wHead, wTail];
  return k > 0 ? [sHead, said.slice(k).join(' ')] : null;
}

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
      // (a Sources line keeps with the line before it (design lead, 15 Dec, L3): it never opens the words beside a figure)
      if (has(es[k]!, 'src') && !kids(text).some((x) => !has(x, 'plate-sp'))) { full = true; break; }
      const q = copy(es[k]!);
      text.append(q);
      if (over() && has(q, 'pic')) chartWidest(q, over);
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
  const letter = s.lead && !s.raised ? /^[A-Za-z]/.exec(s.paras[0] ?? '')?.[0] ?? '' : '';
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
    // (what fits of the paragraph beside the figure stays, broken as a column breaks it (breakToFit: between sentences, or between words where one long sentence would leave the paper
    // beside the figure blank); the rest starts the columns)
    const cut = breakToFit(s.paras[i]!, (head) => { const e = p(head, lead); say.append(e); const no = over(); drop(e); return !no; }, false);
    if (cut) { say.append(p(cut[0], lead)); rest.push(paraEl(s, cut[1], true)); } else rest.push(paraEl(s, s.paras[i]!, false, lead));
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
  // (a Sources line keeps with the line before it (L3): when it is the first thing left for the columns, it would head the column under the plate alone, so the last piece laid beside
  // the figure goes on with it: the last paragraph whole, or the last question, chart or case; never the running order)
  const back = rest[0] && has(rest[0], 'src') ? kids(text).filter((k) => !has(k, 'plate-sp')).at(-1) : undefined;
  if (back && has(back, 'say')) {
    const last = kids(back).at(-1), n = s.paras.length - 1;
    if (last && n >= 0 && last.textContent === s.paras[n]) {
      drop(last);
      rest.unshift(paraEl(s, s.paras[n]!, false, s.lead && n === 0));
      if (!back.children.length) drop(back);
      if (letter && !kids(say).some((k) => has(k, 'lead'))) initial(false);
    }
  } else if (back && !has(back, 'rail')) {
    drop(back);
    back.style.removeProperty('width');
    rest.unshift(back);
  }
  return rest;
}
