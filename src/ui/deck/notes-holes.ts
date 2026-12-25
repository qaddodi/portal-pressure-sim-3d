// The blank rectangles of a laid notes sheet: one search, for the proof's painted render (scripts/notes-proof/checks.ts) and for the page maker's choice between versions of a sheet.
// The page maker reads them from the laid boxes, figures and tables solid as the proof paints them, so it prefers the version the proof would pass.
import { readBox, readStyle, readTextRects } from '../layout-snap.ts';

/** A box, mm (or cells), from its left and top to its right and bottom. */
export interface Rect { x0: number; y0: number; x1: number; y1: number }

/** The white rectangle that is a hole: this wide, mm (and three body lines tall, notes-lay-base.ts HOLE_MM). */
export const HOLE_W_MM = 45;

/** The holes of a picture of the page: every place a `win` box of paper (1 in `paper`) fits inside `area`, the cells of `held` counted as not paper.
 *  Places side by side join into one rectangle; rectangles that overlap are one hole, given as its largest rectangle, largest first. */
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
      r = paper[y * w + x] && !(held.length && isHeld(x + 0.5, y + 0.5)) ? r + 1 : 0;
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
const areaOf = (r: Rect): number => (r.x1 - r.x0) * (r.y1 - r.y0);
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
  rs.forEach((r, i) => { const k = root(i), b = best.get(k); if (!b || areaOf(r) > areaOf(b)) best.set(k, r); });
  return [...best.values()].sort((a, b) => areaOf(b) - areaOf(a));
}

const SOLID = new Set(['svg', 'img', 'canvas', 'table']);
const classes = (e: Element): string[] => (e.getAttribute('class') ?? '').split(' ');

/** The cells the maker reads a sheet in, to the mm, and the share of a line box's height above and below its letters' ink: tuned to the proof's painted page (22 Dec). */
const FINE = 2, LEAD = 0.18;

/** The holes of a laid sheet, mm, read from its boxes: null where there is no layout to read (node's model). `hole` is the least height; `last`: the sheet ends the notes. */
export function sheetHoles(sheet: HTMLElement, hole: number, last: boolean): Rect[] | null {
  if (typeof sheet.getBoundingClientRect !== 'function') return null;
  const S = readBox(sheet);
  if (!(S.width > 0)) return null;
  const mm = 25.4 / 96, k = mm * FINE, w = Math.ceil(S.width * k), h = Math.ceil(S.height * k);
  const paper = new Uint8Array(w * h).fill(1);
  const mark = (left: number, top: number, right: number, bottom: number): void => {
    const x0 = Math.max(0, Math.round((left - S.left) * k)), x1 = Math.min(w, Math.round((right - S.left) * k));
    for (let y = Math.max(0, Math.round((top - S.top) * k)); y < Math.min(h, Math.round((bottom - S.top) * k)); y++) paper.fill(0, y * w + x0, y * w + Math.max(x0, x1));
  };
  const words = (t: Text): void => {
    for (const r of readTextRects(t, 0, t.data.length)) mark(r.left, r.top + r.height * LEAD, r.right, r.bottom - r.height * LEAD);
  };
  const walk = (e: HTMLElement): void => {
    // (the opening band's blanks are its own design: it counts as printed)
    if (SOLID.has(e.tagName.toLowerCase()) || (classes(e).includes('band') && !classes(e).includes('plate-band'))) { const r = readBox(e); mark(r.left, r.top, r.right, r.bottom); return; }
    // (a rule above or below a block is ink too: a whole cell, as a pixel's worth rounds away to nothing)
    const c = readStyle(e), b = readBox(e);
    if (parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none') mark(b.left, b.top, b.right, b.top + 1 / k);
    if (parseFloat(c.borderBottomWidth) > 0 && c.borderBottomStyle !== 'none') mark(b.left, b.bottom - 1 / k, b.right, b.bottom);
    for (const n of Array.from(e.childNodes)) {
      if (n.nodeType === 1) walk(n as HTMLElement);
      else if (n.nodeType === 3 && (n as Text).data.trim()) words(n as Text);
    }
  };
  // (the type area the proof judges: the sheet's padding box, less its running head and foot)
  const cs = readStyle(sheet), px = (v: string): number => (parseFloat(v) || 0) * k;
  const area: Rect = { x0: px(cs.paddingLeft), y0: px(cs.paddingTop), x1: S.width * k - px(cs.paddingRight), y1: S.height * k - px(cs.paddingBottom) };
  for (const kid of Array.from(sheet.children) as HTMLElement[]) {
    const c = classes(kid);
    if (c.includes('sheet-head')) area.y0 = (readBox(kid).bottom - S.top) * k;
    else if (c.includes('sheet-foot')) area.y1 = (readBox(kid).top - S.top) * k;
    else walk(kid);
  }
  const cells = holes(paper, w, h, area, { w: HOLE_W_MM * FINE, h: hole * FINE }), found = cells.map((r) => ({ x0: r.x0 / FINE, y0: r.y0 / FINE, x1: r.x1 / FINE, y1: r.y1 / FINE }));
  // (under the notes' end nothing is owed)
  return last ? found.filter((r) => r.y1 < area.y1 / FINE - 1) : found;
}
