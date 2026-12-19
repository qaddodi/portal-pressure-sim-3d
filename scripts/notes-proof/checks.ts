// The printed Lecture notes judged page by page against the owner's rules (13 and 14 Dec 2026), as plain numbers: the proof (scripts/notes-proof.mjs) reads each laid sheet in a browser
// and hands these functions its pixels and boxes, so every rule is judged here, in node-tested code (tests/notes-checks.test.ts), and the same way on every page of every talk.
//   1. No word stands within WORD_AIR_MM of a figure's ink (the printed picture as it shows through its mask, its leaders and names) or of any of its names.
//   2. No blank stands in the type area as large as HOLE_W_MM x HOLE_MM (about three lines), measured with the figures and charts painted solid, except after the talk's last block.
//   3. No figure bleeds its ground or prints black veins: the capture names each such fault on the figure (`data-faults`, figures/wrap.ts groundFaults).
//   4. No name sits on a vessel stroke: the cells of the figure's strong-ink grid (`data-ink`, wrap.ts inkGrid) under each name as the page lays it.
//   5. An initial never stands beside empty space: the lines beside it start right after the letter, and there are as many as it is deep.
import { HOLE_MM } from '../../src/ui/deck/notes-pages.ts';
import { parseInkAttr } from '../../src/ui/deck/figures/wrap.ts';

/** A box, mm (or cells), from its left and top to its right and bottom. */
export interface Rect { x0: number; y0: number; x1: number; y1: number }

/** Rule 1: the least room between a word and a figure's ink or names, mm. */
export const WORD_AIR_MM = 4;
/** Rule 1: a pixel of the printed figure is ink when, laid on paper, a channel differs from paper white by more than this (of 255): a faint wash nobody sees on paper is not. */
export const INK_SEEN = 12;
/** Rule 2: the white rectangle that is a hole, mm: 45 mm wide and three body lines tall (the samples' check, /tmp design harness blank.py; notes-pages.ts HOLE_MM). */
export const HOLE_W_MM = 45, HOLE_H_MM = HOLE_MM;
/** Rule 2: a pixel of the render is paper when every channel is at least this. */
export const PAPER_WHITE = 250;
/** Rule 4: a name sits on a stroke when this many cells of strong ink or more lie under its letters (a cell is a 160th of the figure's width: one cell is the edge of an outline). */
export const NAME_INK_CELLS = 3;
/** Rule 5: the most air between an initial and a line beside it, mm (the letter's own margin is about 1.4 mm), and how deep the initial is, lines. */
export const DC_AIR_MM = 2.5, DC_DEPTH = 3;
/** The least size, pt, an algorithm's 12 px words print at: the notes' caption size and over (notes-type.ts TYPE.note is 8 pt; 17 Dec review kind H: flowcharts at 5 to 6 pt). */
export const ALGO_MIN_PT = 8;

/** The straight-line gap between two boxes, 0 when they touch or overlap. */
export function rectGap(a: Rect, b: Rect): number {
  const dx = Math.max(0, a.x0 - b.x1, b.x0 - a.x1), dy = Math.max(0, a.y0 - b.y1, b.y0 - a.y1);
  return Math.hypot(dx, dy);
}

/** Rule 1: which pixels of a picture (RGBA, laid on white by their alpha) are ink. */
export function inkMask(rgba: ArrayLike<number>, w: number, h: number, seen = INK_SEEN): Uint8Array {
  const out = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = (rgba[i * 4 + 3] ?? 255) / 255;
    if (a <= 0) continue;
    let d = 0;
    for (let c = 0; c < 3; c++) d = Math.max(d, (255 - rgba[i * 4 + c]!) * a);
    if (d > seen) out[i] = 1;
  }
  return out;
}

/** The running sums of a 0/1 grid, (w + 1) x (h + 1), so any box's count is four reads. */
export function sums(mask: ArrayLike<number>, w: number, h: number): Uint32Array {
  const s = new Uint32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) { row += mask[y * w + x] ? 1 : 0; s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1]! + row; }
  }
  return s;
}
/** How many set cells lie in cells [x0, x1) x [y0, y1) (clipped to the grid). */
export function countIn(s: Uint32Array, w: number, h: number, x0: number, y0: number, x1: number, y1: number): number {
  const a = Math.max(0, Math.min(w, Math.floor(x0))), b = Math.max(0, Math.min(h, Math.floor(y0)));
  const c = Math.max(0, Math.min(w, Math.ceil(x1))), d = Math.max(0, Math.min(h, Math.ceil(y1)));
  if (c <= a || d <= b) return 0;
  const W = w + 1;
  return s[d * W + c]! - s[b * W + c]! - s[d * W + a]! + s[b * W + a]!;
}

/** Rule 14: the clear paper kept at each side of the sheet, mm: a home printer cannot print into the outer 5 mm (notes-wrap.ts SAFE_EDGE_MM, the most a figure's bleed may reach). */
export const EDGE_SAFE_MM = 5;
/** Rule 14: the fewest ink cells in the printer's dead band that count as a fault (a stray anti-aliased cell is not one). */
export const EDGE_MIN_CELLS = 3;
/**
 * Rule 14 (kind B of the 17 Dec core review: figures cut by the paper's edge): no drawing or label prints in the outer `safe` mm of the paper, left or right. `mask` is a figure's ink as it prints
 * (inkMask, `w` x `h` cells of 1/`cpm` mm), `box` where the figure stands on the sheet (mm from its top left) and `paperW` the sheet's width. Returns the ink's box in the dead band, or null.
 */
export function edgeInk(mask: ArrayLike<number>, w: number, h: number, box: Rect, cpm: number, paperW: number, safe = EDGE_SAFE_MM): { at: Rect; cells: number } | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!mask[y * w + x]) continue;
    const sx = box.x0 + (x + 0.5) / cpm;
    if (sx >= safe && sx <= paperW - safe) continue;
    n++; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, box.y0 + y / cpm); y1 = Math.max(y1, box.y0 + (y + 1) / cpm);
  }
  return n >= EDGE_MIN_CELLS ? { at: { x0, y0, x1, y1 }, cells: n } : null;
}

/** Rule 1: the nearest ink cell to a box (in cells), looked for no farther than `reach` cells; its distance (from the cell's middle to the box) and where it is, or null when none is that near. */
export function nearestInk(mask: Uint8Array, s: Uint32Array, w: number, h: number, box: Rect, reach: number): { d: number; x: number; y: number } | null {
  if (!countIn(s, w, h, box.x0 - reach, box.y0 - reach, box.x1 + reach, box.y1 + reach)) return null;
  let best: { d: number; x: number; y: number } | null = null;
  const x0 = Math.max(0, Math.floor(box.x0 - reach)), x1 = Math.min(w, Math.ceil(box.x1 + reach));
  const y0 = Math.max(0, Math.floor(box.y0 - reach)), y1 = Math.min(h, Math.ceil(box.y1 + reach));
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!mask[y * w + x]) continue;
      const d = rectGap(box, { x0: x + 0.5, y0: y + 0.5, x1: x + 0.5, y1: y + 0.5 });
      if (d <= reach && (!best || d < best.d)) best = { d, x: x + 0.5, y: y + 0.5 };
    }
  }
  return best;
}

/**
 * Rule 2: the holes in a render: every place a `win` box (cells) of paper fits inside `area` (cells), with the cells of `held` counted as not paper (what is exempt: after the talk's last
 * block). `paper` is 1 for a paper cell. Places side by side over the same rows join into one blank rectangle (all paper); rectangles that overlap are one hole, given as its largest
 * rectangle (never the box round an L of blanks, which would take in the words between), largest first.
 */
export function holes(paper: Uint8Array, w: number, h: number, area: Rect, win: { w: number; h: number }, held: readonly Rect[] = []): Rect[] {
  const ax0 = Math.max(0, Math.round(area.x0)), ax1 = Math.min(w, Math.round(area.x1)), ay0 = Math.max(0, Math.round(area.y0)), ay1 = Math.min(h, Math.round(area.y1));
  const ww = Math.max(1, Math.round(win.w)), wh = Math.max(1, Math.round(win.h)), aw = ax1 - ax0;
  if (aw < ww || ay1 - ay0 < wh) return [];
  const isHeld = (x: number, y: number): boolean => held.some((r) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1);
  // (each row's run of paper to the right of each cell)
  const run = new Uint16Array(aw * (ay1 - ay0));
  for (let y = ay0; y < ay1; y++) {
    let r = 0;
    for (let x = ax1 - 1; x >= ax0; x--) {
      r = paper[y * w + x] && !isHeld(x + 0.5, y + 0.5) ? r + 1 : 0;
      run[(y - ay0) * aw + (x - ax0)] = Math.min(65535, r);
    }
  }
  const found: Rect[] = [];
  for (let x = 0; x + ww <= aw; x++) {
    let start = -1;
    for (let y = 0; y <= ay1 - ay0; y++) {
      const ok = y < ay1 - ay0 && run[y * aw + x]! >= ww;
      if (ok && start < 0) start = y;
      if (!ok && start >= 0) {
        if (y - start >= wh) found.push({ x0: ax0 + x, y0: ay0 + start, x1: ax0 + x + ww, y1: ay0 + y });
        start = -1;
      }
    }
  }
  return largestOfEach(joined(found));
}
const area = (r: Rect): number => (r.x1 - r.x0) * (r.y1 - r.y0);
/** Places over the same rows that touch or overlap side by side, joined: each result is all paper. */
function joined(rs: readonly Rect[]): Rect[] {
  const out: Rect[] = [];
  for (const r of [...rs].sort((a, b) => a.y0 - b.y0 || a.y1 - b.y1 || a.x0 - b.x0)) {
    const last = out[out.length - 1];
    if (last && last.y0 === r.y0 && last.y1 === r.y1 && r.x0 <= last.x1) last.x1 = Math.max(last.x1, r.x1); else out.push({ ...r });
  }
  return out;
}
/** Rectangles that overlap (directly or through others) as one hole each: its largest rectangle, largest first. */
function largestOfEach(rs: readonly Rect[]): Rect[] {
  const up = rs.map((_, i) => i), root = (i: number): number => (up[i] === i ? i : (up[i] = root(up[i]!)));
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i]!, b = rs[j]!;
    if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) up[root(i)] = root(j);
  }
  const best = new Map<number, Rect>();
  rs.forEach((r, i) => { const k = root(i), b = best.get(k); if (!b || area(r) > area(b)) best.set(k, r); });
  return [...best.values()].sort((a, b) => area(b) - area(a));
}

/**
 * Rule 2: what is exempt on the talk's last sheet: the room after its last block. `cols` are the columns' spans across the type area (left to right) and `content` every drawn box on the
 * sheet; the last block ends in the right-most column that holds anything, so the room under it there, and under the last thing in each column to its right, is not a hole. Columns to its left
 * are not exempt (a short left column beside a full right one is a hole).
 */
export function afterLast(cols: readonly { x0: number; x1: number }[], content: readonly Rect[], bottom: number): Rect[] {
  const lows = cols.map((c) => Math.max(-Infinity, ...content.filter((r) => r.x0 < c.x1 - 0.5 && r.x1 > c.x0 + 0.5).map((r) => r.y1)));
  let last = -1;
  lows.forEach((y, i) => { if (y > -Infinity) last = i; });
  if (last < 0) return [];
  // (a column right of the last block that holds nothing at all is exempt whole)
  return cols.flatMap((c, i) => (i < last ? [] : [{ x0: c.x0, y0: lows[i]!, x1: c.x1, y1: bottom }]));
}

/** Rule 3: what the capture found wrong with a figure as it prints (its svg's `data-faults`), one fault each; none for a clean figure. */
export function figureFaults(svg: string): string[] {
  const m = /<svg\b[^>]*\sdata-faults="([^"]*)"/.exec(svg);
  return m ? m[1]!.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').split('; ').filter(Boolean) : [];
}

/** Rule 4: the cells of a figure's strong-ink grid (`data-ink`) under a name's letters, `box` as shares of the figure (0..1): how many, of how many the box covers. Null without a grid. */
export function nameInk(ink: string | null | undefined, box: Rect): { cells: number; of: number } | null {
  const g = parseInkAttr(ink);
  if (!g) return null;
  let cells = 0, of = 0;
  for (let y = 0; y < g.h; y++) {
    const cy = (y + 0.5) / g.h;
    if (cy < box.y0 || cy > box.y1) continue;
    for (let x = 0; x < g.w; x++) {
      const cx = (x + 0.5) / g.w;
      if (cx < box.x0 || cx > box.x1) continue;
      of++;
      if (g.grid[y * g.w + x]) cells++;
    }
  }
  return { cells, of };
}

/** Client rects of a run of text gathered into lines (rects whose middles share a height within `tol`), each line the box round its rects, top to bottom. */
export function linesOf(rects: readonly Rect[], tol = 0.8): Rect[] {
  const out: Rect[] = [];
  for (const r of [...rects].filter((q) => q.x1 - q.x0 > 0.05).sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)) {
    const mid = (r.y0 + r.y1) / 2, l = out.find((q) => Math.abs((q.y0 + q.y1) / 2 - mid) < tol);
    if (l) { l.x0 = Math.min(l.x0, r.x0); l.x1 = Math.max(l.x1, r.x1); l.y0 = Math.min(l.y0, r.y0); l.y1 = Math.max(l.y1, r.y1); } else out.push({ ...r });
  }
  return out.sort((a, b) => a.y0 - b.y0);
}

/**
 * Rule 5: what is wrong round an initial (mm): `letter` is the letter's box, `lines` the lines of words that stand beside or under it. The lines whose tops start beside the letter must be
 * DC_DEPTH or more (fewer leave the letter beside empty space), and each must start right after it: within DC_AIR_MM of its right edge, never under it.
 */
export function initialFaults(letter: Rect, lines: readonly Rect[], depth = DC_DEPTH, air = DC_AIR_MM): string[] {
  const out: string[] = [];
  const beside = lines.filter((l) => l.y0 < letter.y1 - 1 && l.y1 > letter.y0 + 0.5);
  if (!beside.length) return [`no words beside the initial: it stands alone in ${(letter.y1 - letter.y0).toFixed(1)} mm of empty space`];
  if (beside.length < depth) out.push(`only ${beside.length} of its ${depth} lines stand beside the initial: empty space under the words beside it`);
  beside.forEach((l, i) => {
    const gap = l.x0 - letter.x1;
    if (gap > air) out.push(`line ${i + 1} beside the initial starts ${gap.toFixed(1)} mm after the letter (empty space between them)`);
    else if (gap < -0.3) out.push(`line ${i + 1} beside the initial runs ${(-gap).toFixed(1)} mm into the letter (they touch)`);
  });
  return out;
}

/** Rule 6: the least a text may stand inside the sheet's safe margin, mm of tolerance (a display title hangs its first letter a hair, optically). */
export const MARGIN_TOL_MM = 0.6;
/** A piece of text on a sheet: a word (or the text of a figure's label), its box in mm from the sheet's top left, and whether it is the running head or foot or part of a figure. */
export interface TextBox { t: string; r: Rect; foot: boolean; fig: boolean; in?: string }
/**
 * Rule 6 (owner, 15 Dec 2026: "the page has no safe margins anymore, for text I mean"): every text box lies inside the sheet's padding box (`safe`: the type area's left and right, the page's
 * top and foot). A figure may bleed past the margin, even off the paper, where what bleeds is its minor, unlabelled part; its labels never do, so a figure's own text is judged like the words.
 * The running head and foot are held to the sides only (they stand in the top and foot margins by design). One fault a box; none for a sheet inside its margins.
 */
export function marginFaults(words: readonly TextBox[], safe: Rect, tol = MARGIN_TOL_MM): { t: string; fig: boolean; at: Rect; out: string; in: string }[] {
  const res: { t: string; fig: boolean; at: Rect; out: string; in: string }[] = [];
  for (const w of words) {
    const out: string[] = [];
    if (w.r.x0 < safe.x0 - tol) out.push(`${(safe.x0 - w.r.x0).toFixed(1)} mm into the left margin`);
    if (w.r.x1 > safe.x1 + tol) out.push(`${(w.r.x1 - safe.x1).toFixed(1)} mm into the right margin`);
    if (!w.foot && w.r.y0 < safe.y0 - tol) out.push(`${(safe.y0 - w.r.y0).toFixed(1)} mm into the top margin`);
    if (!w.foot && w.r.y1 > safe.y1 + tol) out.push(`${(w.r.y1 - safe.y1).toFixed(1)} mm into the foot margin`);
    if (out.length) res.push({ t: w.t, fig: w.fig, at: w.r, out: out.join(', '), in: w.in ?? '' });
  }
  return res;
}

/**
 * Rule 7: the face a text is set in is one the notes carry. A text's computed `font-family` list names, first, the face the page asked for; where that face is not among the notes' own
 * @font-face families (`carried`) and is not a generic or the system's own, the browser drew it in whatever it fell back to ("wrong fonts" on a printed sheet). One fault a face and sheet, with how many boxes and the first words.
 */
export function fontFaults(texts: readonly { t: string; family: string }[], carried: ReadonlySet<string>): { family: string; n: number; first: string }[] {
  const generic = new Set(['serif', 'sans-serif', 'monospace', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'cursive', 'fantasy']);
  const by = new Map<string, { family: string; n: number; first: string }>();
  for (const x of texts) {
    const first = (x.family.split(',')[0] ?? '').trim().replace(/^['"]|['"]$/g, '');
    if (!first || carried.has(first.toLowerCase()) || generic.has(first.toLowerCase())) continue;
    const e = by.get(first) ?? { family: first, n: 0, first: x.t };
    e.n++;
    by.set(first, e);
  }
  return [...by.values()];
}

/**
 * Rule 8: no label is cut by its own picture's edge. A figure's drawing is clipped to its box, so a name that runs past the box prints with its last letters missing ("flow revers").
 * `texts` are the svg's text boxes and `box` the picture's, both in mm; a letter is cut when its box passes the picture's edge by more than `tol`. One fault a label.
 */
export function clippedLabels(texts: readonly { t: string; r: Rect }[], box: Rect, tol = 0.5): { t: string; at: Rect; by: number }[] {
  const out: { t: string; at: Rect; by: number }[] = [];
  for (const x of texts) {
    const by = Math.max(box.x0 - x.r.x0, x.r.x1 - box.x1, box.y0 - x.r.y0, x.r.y1 - box.y1);
    if (by > tol) out.push({ t: x.t, at: x.r, by: Math.round(by * 10) / 10 });
  }
  return out;
}

/**
 * Rule 9: the marks of a printed text are right in every block (a paragraph, a list item, a heading, a caption, a table cell). One fault a kind and block: a doubled space, a space before a
 * comma, full stop, semicolon, colon, closing bracket or percent sign, a comma, semicolon or colon run into the next letter, a doubled comma or full stop, an unbalanced bracket or quotation, a
 * number run into its unit ("5mmHg"), a unit spelt another way ("mm Hg", "mmhg"), and a word said twice in a row ("the the"). A no-break space is a space the writer chose: never a fault.
 */
export interface TextFault { kind: string; at: string }
const ABBREV = new Set(['e.g', 'i.e', 'vs', 'approx', 'Fig', 'Figs', 'Dr', 'al', 'cf', 'no', 'No', 'etc', 'ca', 'pp', 'Table']);
export function textFaults(text: string): TextFault[] {
  const out: TextFault[] = [], at = (m: RegExpMatchArray): string => text.slice(Math.max(0, (m.index ?? 0) - 14), (m.index ?? 0) + 18).replace(/\s+/g, ' ');
  const add = (kind: string, re: RegExp, keep: (m: RegExpMatchArray) => boolean = () => true): void => { for (const m of text.matchAll(re)) if (keep(m)) out.push({ kind, at: at(m) }); };
  add('doubled space', /\S {2,}\S/g);
  add('space before a mark', /\S +[,.;:)%]/g, (m) => !/\.\.\.$|…$/.test(m[0]) && !/^\S\s+\.\s*$/.test(m[0]));
  add('mark run into a letter', /[a-z][,;:][A-Za-z]/g, (m) => !/^[a-z]:[A-Za-z]$/.test(m[0]) || false);
  add('doubled mark', /,,|;;|(?<!\.)\.\.(?!\.)|,\.|\.,/g, (m) => !/e\.g\.,|i\.e\.,|vs\.,|al\.,|Fig\.,/.test(text.slice(Math.max(0, (m.index ?? 0) - 4), (m.index ?? 0) + 2)));
  add('number run into its unit', /\d(?:mmHg|cm\/s|L\/min|mL\/min|mg\/dL|mmol\/L|g\/dL|ng\/mL|mEq\/L|kPa|IU\/L|U\/L|mL|kg|mm)\b/g);
  add('unit spelt another way', /\bmm Hg\b|\bmmhg\b|\bMmHg\b|\bmmHG\b/g);
  add('word said twice', /\b([A-Za-z]{3,}) \1\b/g, (m) => !/^(that|had)$/i.test(m[1]!));
  const bal = (o: string, c: string, kind: string): void => { if ((text.split(o).length - 1) !== (text.split(c).length - 1)) out.push({ kind, at: text.slice(0, 40).replace(/\s+/g, ' ') }); };
  bal('(', ')', 'unbalanced bracket'); bal('\u201C', '\u201D', 'unbalanced quotation');
  add('lower-case after a full stop', /\b([A-Za-z.]{2,})\. [a-z]/g, (m) => !ABBREV.has(m[1]!.replace(/\.$/, '')) && !/^[A-Za-z]\.[A-Za-z]/.test(m[1]!));
  return out;
}

/** Rule 10: no two texts print over each other. Boxes in mm; two overlap where their common area is over `share` of the smaller one. Each fault is a pair. */
export function overlappingTexts(boxes: readonly { t: string; r: Rect; id: number }[], share = 0.25): { a: string; b: string; at: Rect }[] {
  const out: { a: string; b: string; at: Rect }[] = [];
  const sorted = [...boxes].sort((p, q) => p.r.x0 - q.r.x0);
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i]!;
    for (let j = i + 1; j < sorted.length && sorted[j]!.r.x0 < a.r.x1; j++) {
      const b = sorted[j]!;
      if (a.id === b.id) continue;
      const w = Math.min(a.r.x1, b.r.x1) - b.r.x0, h = Math.min(a.r.y1, b.r.y1) - Math.max(a.r.y0, b.r.y0);
      if (w <= 0 || h <= 0) continue;
      const small = Math.min((a.r.x1 - a.r.x0) * (a.r.y1 - a.r.y0), (b.r.x1 - b.r.x0) * (b.r.y1 - b.r.y0));
      if (small > 0 && (w * h) / small > share) out.push({ a: a.t, b: b.t, at: { x0: b.r.x0, y0: Math.max(a.r.y0, b.r.y0), x1: b.r.x0 + w, y1: Math.max(a.r.y0, b.r.y0) + h } });
    }
  }
  return out;
}

/** Rule 11: a word is not cut by the box that holds it: a text box that passes the edge of the nearest clipping ancestor (overflow hidden) by more than `tol` mm is cut. */
export function cutWords(words: readonly { t: string; r: Rect; clip: Rect | null }[], tol = 0.5): { t: string; at: Rect; by: number }[] {
  const out: { t: string; at: Rect; by: number }[] = [];
  for (const w of words) {
    if (!w.clip) continue;
    const by = Math.max(w.clip.x0 - w.r.x0, w.r.x1 - w.clip.x1, w.clip.y0 - w.r.y0, w.r.y1 - w.clip.y1);
    if (by > tol) out.push({ t: w.t, at: w.r, by: Math.round(by * 10) / 10 });
  }
  return out;
}

/** Rule 12: the last line of a paragraph of three lines or more is not a lone short word (a widow): `lines` are each line's words, in order. */
export function widowLine(lines: readonly (readonly string[])[], max = 5): boolean {
  if (lines.length < 3) return false;
  const last = lines[lines.length - 1]!;
  return last.length === 1 && last[0]!.replace(/[^\p{L}\p{N}]/gu, '').length <= max;
}

/**
 * Rule 13 (headings audit, 15 Dec 2026): every head, in every talk, is set on the type scale and ends on more than a word. A head is a title (h2), a kicker, a label, the section line over a
 * later question, a question's own line, or a key line. Two faults, each judged on the printed box: (a) its size is under the scale's own step for what it is (a review squeezed to fit once drew
 * its section line at 5.6 pt and its questions at 8.6 pt; the steps are notes-type.ts TYPE), (b) its last line is one word, where the head runs to two lines or more (the balance rule of
 * handout.ts covers every kind of head: a one-word last line means a kind of head was left out of it).
 */
export const HEAD_FLOOR_PT: Readonly<Record<string, number>> = { h2: 19, kick: 6.8, lbl: 6.8, from: 6.4, q: 8, key: 10.6 };
/** `lastWord`: the word alone on the last line (a long word alone, "decompensation", is a balanced break, not a stranded one: HEAD_LONE_MAX letters or fewer is a fault). */
export const HEAD_LONE_MAX = 7;
export interface HeadFact { kind: string; text: string; pt: number; lines: number; lastWords: number; lastWord?: string; at: Rect }
export function headFaults(h: HeadFact, tol = 0.15): string[] {
  const out: string[] = [];
  const floor = HEAD_FLOOR_PT[h.kind];
  if (floor !== undefined && h.pt < floor - tol) out.push(`set at ${h.pt} pt, under the scale's ${floor} pt for a ${h.kind}`);
  if (h.lines > 1 && h.lastWords === 1 && (h.lastWord ?? '').replace(/[^\p{L}\p{N}]/gu, '').length <= HEAD_LONE_MAX) out.push(`its last line is one word (${h.lines} lines)`);
  return out;
}

/** Rule 15 (review 19 Dec, J-6): a printed figure has no sharp-cornered box. A `<rect>` with no `rx` is only a rule line (thinner than `hair` user units); a swatch, bar, panel or border is rounded. Returns each sharp box's size. */
export const SHARP_HAIR = 2.5;
export function sharpRects(svg: string, hair = SHARP_HAIR): string[] {
  const out: string[] = [];
  for (const m of svg.matchAll(/<rect\b([^>]*?)\/?>/g)) {
    const a = m[1]!;
    if (/\brx="/.test(a)) continue;
    const w = Number(/\bwidth="([\d.]+)"/.exec(a)?.[1]), h = Number(/\bheight="([\d.]+)"/.exec(a)?.[1]);
    if (Number.isFinite(w) && Number.isFinite(h) && Math.min(w, h) > hair) out.push(`${w} x ${h}`);
  }
  return out;
}
