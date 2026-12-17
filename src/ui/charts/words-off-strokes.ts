// No printed chart word stands under a line: at a narrow layout (notes-charts.ts `data-tall`) a word a family set clear of a line is struck by it (owner, 17 Dec 2026: "Fasting" under day 0).
// Runs after apartWords in svg.ts frameSvg: a struck word takes the least step clear of every line, word and the frame. Pure: no DOM.
import type { Shape, TextShape } from './scene.ts';
import { wordBox, APART_LINES } from './words-apart.ts';

interface Seg { x0: number; y0: number; x1: number; y1: number }
type Box = NonNullable<ReturnType<typeof wordBox>>;
/** A marker a word keeps clear of: a dot or ring (pen included) or an arrowhead (a small filled triangle), as its box. */
interface Mark { x0: number; y0: number; x1: number; y1: number; round: boolean }
interface Strokes { rules: (Seg & { dashed: boolean })[]; guides: Seg[]; data: Seg[]; dashes: Seg[]; marks: Mark[] }
/** The clearance a word keeps from any line or marker, px at the chart's own size (the halo's width and a little air). */
const AIR = 2;

const segsOf = (pts: readonly number[]): Seg[] => {
  const out: Seg[] = [];
  for (let i = 2; i + 1 < pts.length; i += 2) out.push({ x0: pts[i - 2]!, y0: pts[i - 1]!, x1: pts[i]!, y1: pts[i + 1]! });
  return out;
};
/** The lines of a frame as the chart-label test reads them: hairline rules, guides (dashed or hairline paths), data lines (heavy open paths). */
export function strokesOf(shapes: readonly Shape[]): Strokes {
  const st: Strokes = { rules: [], guides: [], data: [], dashes: [], marks: [] };
  for (const q of shapes) {
    if (q.k === 'line' && q.pen.w > 0 && q.pen.w <= 2.5) st.rules.push({ x0: q.x1, y0: q.y1, x1: q.x2, y1: q.y2, dashed: !!q.pen.dash?.length });
    else if (q.k === 'rect') {
      if (q.w >= 8 && q.h <= 1.6) st.rules.push({ x0: q.x, y0: q.y + q.h / 2, x1: q.x + q.w, y1: q.y + q.h / 2, dashed: false });
      else if (q.h >= 8 && q.w <= 1.6) st.rules.push({ x0: q.x + q.w / 2, y0: q.y, x1: q.x + q.w / 2, y1: q.y + q.h, dashed: false });
    } else if (q.k === 'circle' && q.r >= 1.2 && q.r <= 12) {
      const e = q.r + (q.pen?.w ?? 0) / 2;
      st.marks.push({ x0: q.cx - e, y0: q.cy - e, x1: q.cx + e, y1: q.cy + e, round: true });
    } else if (q.k === 'path' && q.closed && q.fill && q.pts.length === 6) {
      const xs = q.pts.filter((_, i) => !(i % 2)), ys = q.pts.filter((_, i) => i % 2), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      if (x1 - x0 <= 14 && y1 - y0 <= 14) st.marks.push({ x0, y0, x1, y1, round: false });
    } else if (q.k === 'path' && !q.closed && !q.fill && q.pen && q.pen.w > 0 && q.pts.length >= 4) {
      if (q.pen.dash?.length || q.pen.w <= 1.2) st.guides.push(...segsOf(q.pts));
      if (q.pen.dash?.length && q.pts.length >= 6) st.dashes.push(...segsOf(q.pts));
      else if (q.pen.w >= 1.8 && q.pts.length >= 6) st.data.push(...segsOf(q.pts));
    }
  }
  return st;
}

/** Whether a piece enters a word's box shrunk a pixel (Liang-Barsky); `ends`: a piece with an end inside the box (a leader that stops at its word) does not count. */
function enters(r: Seg, b: Box, ends: boolean, ink: Box = b): boolean {
  const within = (x: number, y: number): boolean => x > ink.x0 && x < ink.x1 && y > ink.y0 && y < ink.y1;
  if (ends && (within(r.x0, r.y0) || within(r.x1, r.y1))) return false;
  const bx0 = b.x0 + 1, bx1 = b.x1 - 1, by0 = b.y0 + 1, by1 = b.y1 - 1, dx = r.x1 - r.x0, dy = r.y1 - r.y0;
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, r.x0 - bx0], [dx, bx1 - r.x0], [-dy, r.y0 - by0], [dy, by1 - r.y0]] as const) {
    if (p === 0) { if (q < 0) return false; } else { const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); }
  }
  return ends ? t0 < t1 - 1e-6 : t0 <= t1;
}

/** Whether a straight rule runs through the type itself (its ends past the box; a sliver at the ascent or descent is the type's own room). */
function ruleCrosses(r: Seg, b: Box, m: number): boolean {
  if (Math.abs(r.y1 - r.y0) < 0.5) return r.y0 > b.y0 + m && r.y0 < b.y1 - m && Math.min(r.x0, r.x1) < b.x0 + 1 && Math.max(r.x0, r.x1) > b.x1 - 1;
  if (Math.abs(r.x1 - r.x0) < 0.5) return r.x0 > b.x0 + 1 && r.x0 < b.x1 - 1 && Math.min(r.y0, r.y1) < b.y0 + 1 && Math.max(r.y0, r.y1) > b.y1 - 1;
  return false;
}

/** Whether a word stands under a line of its chart, with the lets-off the check allows: a haloed axis number or name on a gridline, a threshold's name on its own dashed line. */
export function struck(t: TextShape, ink: Box, st: Strokes, curve: boolean): boolean {
  const b: Box = { x0: ink.x0 - AIR, x1: ink.x1 + AIR, y0: ink.y0 - AIR, y1: ink.y1 + AIR };
  const halo = !!(t.halo && t.halo.w > 0), reading = /\d\s*(mmHg|kPa|L\/min|L|mm|cm)\b/.test(t.s), named = /\d/.test(t.s) && !/^[−-]?[\d.]+/.test(t.s);
  for (const r of st.rules) {
    const upright = Math.abs(r.x1 - r.x0) < 0.5;
    if (!curve && halo && !(upright && r.dashed) && (!reading ? (!r.dashed || named) : (r.dashed && named))) continue;
    if (ruleCrosses(r, b, 0.5) && !(curve && /^[−-]?[\d.,]+$/.test(t.s))) return true;
  }
  if ((!halo || !reading) && st.guides.some((r) => enters(r, b, true, ink))) return true;
  if (/[A-Za-z]{3}/.test(t.s) && st.dashes.some((r) => enters(r, b, false))) return true;
  const onMark = (k: Mark): boolean => {
    if (!k.round) return k.x0 < b.x1 && b.x0 < k.x1 && k.y0 < b.y1 && b.y0 < k.y1;
    const cx = (k.x0 + k.x1) / 2, cy = (k.y0 + k.y1) / 2;
    return Math.hypot(Math.max(b.x0 - cx, 0, cx - b.x1), Math.max(b.y0 - cy, 0, cy - b.y1)) < (k.x1 - k.x0) / 2;
  };
  if (st.marks.some(onMark)) return true;
  return st.data.some((r) => enters(r, b, false));
}

const meets = (a: Box, b: Box, pad: number): boolean => a.x0 < b.x1 - pad && b.x0 < a.x1 - pad && a.y0 < b.y1 - pad && b.y0 < a.y1 - pad;

/** Each word a line runs through, moved the least step (within APART_LINES lines) clear of every line, word and the frame; a word with no such place stays. `curve`: a curve card. */
export function offStrokes(shapes: readonly Shape[], w: number, h: number, curve = false, pad = 0.5): readonly Shape[] {
  const st = strokesOf(shapes);
  if (!st.rules.length && !st.guides.length && !st.data.length && !st.marks.length) return shapes;
  const at: { i: number; s: TextShape; b: Box }[] = [];
  shapes.forEach((q, i) => { if (q.k === 'text') { const b = wordBox(q); if (b) at.push({ i, s: q, b }); } });
  const twin = (a: TextShape, b: TextShape): boolean => a.s === b.s && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
  const moved = new Map<number, TextShape>();
  for (const a of at) {
    if (!struck(a.s, a.b, st, curve)) continue;
    const reach = APART_LINES * a.s.size, bw = a.b.x1 - a.b.x0, bh = a.b.y1 - a.b.y0, cand: { dx: number; dy: number }[] = [];
    for (let dy = -reach; dy <= reach + 1e-6; dy += a.s.size * 0.1) for (let dx = -reach; dx <= reach + 1e-6; dx += a.s.size * 0.15) if (Math.hypot(dx, dy) <= reach) cand.push({ dx, dy });
    cand.sort((p, q) => Math.hypot(p.dx, p.dy) - Math.hypot(q.dx, q.dy));
    // an event's line runs the plot's height: only a step of half the word's width sideways clears it, tried last
    const wide = bw / 2 + 4, side: { dx: number; dy: number }[] = [];
    for (let dx = reach; dx <= wide + 1e-6; dx += a.s.size * 0.15) for (const dy of [0, -0.3 * a.s.size, 0.3 * a.s.size]) side.push({ dx, dy }, { dx: -dx, dy });
    cand.push(...side.sort((p, q) => Math.abs(p.dx) - Math.abs(q.dx)));
    const step = cand.find((m) => {
      const r: Box = { x0: a.b.x0 + m.dx, x1: a.b.x0 + m.dx + bw, y0: a.b.y0 + m.dy, y1: a.b.y0 + m.dy + bh };
      return r.x0 >= 0 && r.x1 <= w && r.y0 >= 0 && r.y1 <= h && !struck(a.s, r, st, curve) && !at.some((o) => o !== a && !twin(o.s, a.s) && meets(o.b, r, pad));
    });
    if (!step) continue;
    a.s = { ...a.s, x: a.s.x + step.dx, y: a.s.y + step.dy };
    a.b = { x0: a.b.x0 + step.dx, x1: a.b.x1 + step.dx, y0: a.b.y0 + step.dy, y1: a.b.y1 + step.dy };
    moved.set(a.i, a.s);
  }
  return moved.size ? shapes.map((q, i) => moved.get(i) ?? q) : shapes;
}
