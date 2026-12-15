// The leaders of a printed chart, read off its markup (shared by tests/notes-chart-names.test.ts and the plane and menu checks): the marks (circles), the thin straight strokes, and the two faults of a
// leader that the eye reads as a wrong name: a leader that crosses another leader, and a leader that runs through a mark that is not its own end.
import { wordBoxes, num, str, type Box } from './helpers-chart-svg.ts';

export interface Mark { cx: number; cy: number; r: number; ring: boolean }
export interface Seg { x0: number; y0: number; x1: number; y1: number }

/** The marks of a picture: its circles of 2.5 px or more (a ring is one with no fill). */
export function marksOf(svg: string): Mark[] {
  const out: Mark[] = [];
  for (const m of svg.matchAll(/<circle ([^>]*)\/>/g)) {
    const a = m[1]!, r = num(a, 'r'), fill = str(a, 'fill') ?? 'black';
    if (r >= 2.5) out.push({ cx: num(a, 'cx'), cy: num(a, 'cy'), r, ring: fill === 'none' || /,0\)$/.test(fill) });
  }
  return out;
}
/** The thin straight strokes of a picture that could be leaders: lines and two-point paths, a hairline's width, not a gridline (a rule across the plot). */
export function strokes(svg: string): Seg[] {
  const out: Seg[] = [];
  for (const m of svg.matchAll(/<line ([^>]*)\/>/g)) if (num(m[1]!, 'stroke-width') <= 1.3) out.push({ x0: num(m[1]!, 'x1'), y0: num(m[1]!, 'y1'), x1: num(m[1]!, 'x2'), y1: num(m[1]!, 'y2') });
  for (const m of svg.matchAll(/<path ([^>]*)\/>/g)) {
    const d = str(m[1]!, 'd') ?? '', pts = [...d.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)];
    if (pts.length === 2 && !/Z$/.test(d) && num(m[1]!, 'stroke-width') <= 1.3) out.push({ x0: +pts[0]![1]!, y0: +pts[0]![2]!, x1: +pts[1]![1]!, y1: +pts[1]![2]! });
  }
  return out.filter((q) => [q.x0, q.y0, q.x1, q.y1].every(Number.isFinite));
}

const inBox = (x: number, y: number, b: Box, pad: number): boolean => x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad;
const dist = (s: Seg, x: number, y: number): number => {
  const dx = s.x1 - s.x0, dy = s.y1 - s.y0, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - s.x0) * dx + (y - s.y0) * dy) / l)) : 0;
  return Math.hypot(s.x0 + t * dx - x, s.y0 + t * dy - y);
};
const orient = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
/** Whether two segments cross each other (each runs across the other; touching ends do not count). */
export const segsCrossed = (a: Seg, b: Seg): boolean => orient(a.x0, a.y0, a.x1, a.y1, b.x0, b.y0) * orient(a.x0, a.y0, a.x1, a.y1, b.x1, b.y1) < 0 && orient(b.x0, b.y0, b.x1, b.y1, a.x0, a.y0) * orient(b.x0, b.y0, b.x1, b.y1, a.x1, a.y1) < 0;

export interface Leader { word: Box; from: [number, number]; to: [number, number]; seg: Seg }
/** The leaders of a picture: a thin stroke 6 px or longer with one end on a word (within 5 px of its box) and the other away from it. `to` is the end at the mark. */
export function leadersOf(svg: string, W: number): Leader[] {
  const words = wordBoxes(svg), out: Leader[] = [];
  for (const s of strokes(svg)) {
    const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    // (a long level stroke is a gridline or a rule, a stroke across the plot is a line of equal resistance: not a leader)
    if (len < 6 || len > 0.4 * W || ((Math.abs(s.y1 - s.y0) < 0.5 || Math.abs(s.x1 - s.x0) < 0.5) && len > 0.35 * W)) continue;
    for (const [ax, ay, bx, by] of [[s.x0, s.y0, s.x1, s.y1], [s.x1, s.y1, s.x0, s.y0]] as const) {
      const w = words.find((q) => inBox(ax, ay, q, 5));
      if (!w || words.some((q) => inBox(bx, by, q, 2))) continue;
      out.push({ word: w, from: [ax, ay], to: [bx, by], seg: s });
      break;
    }
  }
  return out;
}
/**
 * The faults of a picture's leaders (design lead, 15 Dec, N4/K2: "each leader ends on its own mark; leaders never cross"): two leaders that cross, and a leader that passes through a mark that is not
 * the one it ends on (a leader through another dot reads as naming that dot). The mark a leader ends on is the nearest to its end, within its radius and 3 px.
 */
export function leaderFaults(svg: string, W: number): string[] {
  const ls = leadersOf(svg, W), marks = marksOf(svg), bad: string[] = [];
  for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) if (segsCrossed(ls[i]!.seg, ls[j]!.seg)) bad.push(`the leaders of "${ls[i]!.word.s}" and "${ls[j]!.word.s}" cross`);
  for (const l of ls) {
    // (a leader that ends within reach of two marks at once names neither plainly: outflow Fig 17, three dots a dot apart and leaders ending between them)
    const own = marks.filter((m) => Math.hypot(l.to[0] - m.cx, l.to[1] - m.cy) <= m.r + 3).sort((a, b) => Math.hypot(l.to[0] - a.cx, l.to[1] - a.cy) - Math.hypot(l.to[0] - b.cx, l.to[1] - b.cy))[0];
    // (a leader from a word to the mark it ends on is let off the marks that overlap that one: dots drawn on each other are one place)
    const through = marks.filter((m) => m !== own && !(own && Math.hypot(m.cx - own.cx, m.cy - own.cy) < m.r + own.r) && dist(l.seg, m.cx, m.cy) < m.r - 0.5);
    if (through.length) bad.push(`the leader of "${l.word.s}" runs through the mark at ${Math.round(through[0]!.cx)},${Math.round(through[0]!.cy)}`);
  }
  return bad;
}
