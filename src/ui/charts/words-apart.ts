// No two words of a printed chart stand on each other (owner, 17 Dec 2026, review of the 12 core talks, kind A: Next bleed Fig. 14 printed "4.7 mm" over "57%").
// Every chart family places its own words (curve, evgraph, ladder, profile, ...), each against the boxes it knows, and the printed notes draw a chart at several layout widths (notes-charts.ts
// `data-tall`), the narrow ones with larger words: a pair a family left touching at one width printed over each other at another. This is the one pass at the point they all meet, the frame on its
// way to paper (svg.ts frameSvg): any two words whose boxes overlap are set apart by the least step that leaves both clear of every other word and inside the frame; a pair that no step
// of a line or less parts is left as the family set it (the test that judges every printed chart names it). Pure: no DOM.
import type { Shape, TextShape } from './scene.ts';
import { measure } from './measure.ts';

/** The most a word is moved to clear another, in lines of its own size. */
export const APART_LINES = 1.3;
/** An x overlap under this many lines of the smaller word is a join (a subscript against its base), not a collision. */
const JOIN_SLIVER = 0.25;
/** A solid, opaque, straight horizontal or vertical line at least this long (px) is an axis (a gridline is faint, a cut-off dashed: words are set on those) that a parted word is never set on. */
const RULE_MIN = 30;
/** A word's ink box (the one tests/helpers-chart-svg.ts wordBoxes reads: 0.72 of its size above the baseline, 0.2 below; a middle baseline 0.36 each side). Null for a word that has none to judge. */
export function wordBox(s: TextShape): { x0: number; y0: number; x1: number; y1: number } | null {
  if (!s.s.trim() || s.rot || s.font === 'math' || (s.alpha != null && s.alpha <= 0) || !Number.isFinite(s.x) || !Number.isFinite(s.y)) return null;
  if (/[\u{1D400}-\u{1D7FF}]/u.test(s.s)) return null;
  const w = measure(s.upper ? s.s.toUpperCase() : s.s, s.size, s.weight ?? 500), x0 = s.anchor === 'end' ? s.x - w : s.anchor === 'middle' ? s.x - w / 2 : s.x;
  const [u0, u1] = s.baseline === 'middle' ? [-0.36, 0.36] : s.baseline === 'top' ? [0, 0.92] : [-0.72, 0.2];
  return { x0, x1: x0 + w, y0: s.y + u0 * s.size, y1: s.y + u1 * s.size };
}
type Box = NonNullable<ReturnType<typeof wordBox>>;
const meets = (a: Box, b: Box, pad: number): boolean => a.x0 < b.x1 - pad && b.x0 < a.x1 - pad && a.y0 < b.y1 - pad && b.y0 < a.y1 - pad;

/**
 * The frame's words with every overlapping pair parted. `w`, `h`: the frame's box, which a word stays inside. Of a pair the one drawn later (on top) moves, along the axis that takes the
 * least, to the nearest place clear of every word; its twin of the same words at the same place (a shadow) is left alone. Returns the same array when nothing overlaps.
 */
export function apartWords(shapes: readonly Shape[], w: number, h: number, pad = 0.5): readonly Shape[] {
  const at: { i: number; s: TextShape; b: Box }[] = [];
  shapes.forEach((q, i) => {
    if (q.k !== 'text') return;
    const b = wordBox(q);
    if (b) at.push({ i, s: q, b });
  });
  const twin = (a: TextShape, b: TextShape): boolean => a.s === b.s && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
  // (a step never lands a word on an axis it was clear of: Treatment 18's "Response" was set down onto the axis)
  const isAxis = (q: Shape): q is Extract<Shape, { k: 'line' }> => q.k === 'line' && !q.pen.dash && q.pen.color[3] >= 0.9
    && (Math.abs(q.y1 - q.y2) < 0.5 || Math.abs(q.x1 - q.x2) < 0.5) && Math.hypot(q.x2 - q.x1, q.y2 - q.y1) >= RULE_MIN;
  const rules = shapes.filter(isAxis).map((q) => ({ x0: Math.min(q.x1, q.x2) - 0.5, x1: Math.max(q.x1, q.x2) + 0.5, y0: Math.min(q.y1, q.y2) - 0.5, y1: Math.max(q.y1, q.y2) + 0.5 }));
  const onRule = (r: Box): boolean => rules.some((l) => meets(l, r, 0));
  const moved = new Map<number, TextShape>();
  for (let pass = 0; pass < 3; pass++) {
    let any = false;
    for (let j = 0; j < at.length; j++) for (let i = 0; i < j; i++) {
      const a = at[i]!, b = at[j]!;
      if (!meets(a.b, b.b, pad) || twin(a.s, b.s)) continue;
      const ox = Math.min(a.b.x1, b.b.x1) - Math.max(a.b.x0, b.b.x0) + 1, oy = Math.min(a.b.y1, b.b.y1) - Math.max(a.b.y0, b.b.y0) + 1;
      // A sub- or superscript (a smaller size) is set against its base letter's edge by design (P then c): a sliver of side-bearing is a join, not a collision.
      if (ox < JOIN_SLIVER * Math.min(a.s.size, b.s.size) && Math.abs(a.s.size - b.s.size) > 0.1 * Math.max(a.s.size, b.s.size)) continue;
      const reach = APART_LINES * b.s.size, bw = b.b.x1 - b.b.x0, bh = b.b.y1 - b.b.y0;
      const steps = [{ dx: 0, dy: -oy }, { dx: 0, dy: oy }, { dx: -ox, dy: 0 }, { dx: ox, dy: 0 }].filter((m) => Math.hypot(m.dx, m.dy) <= reach)
        .sort((p, q) => Math.hypot(p.dx, p.dy) - Math.hypot(q.dx, q.dy));
      const step = steps.find((m) => {
        const r = { x0: b.b.x0 + m.dx, x1: b.b.x0 + m.dx + bw, y0: b.b.y0 + m.dy, y1: b.b.y0 + m.dy + bh };
        return r.x0 >= 0 && r.x1 <= w && r.y0 >= 0 && r.y1 <= h && (onRule(b.b) || !onRule(r)) && !at.some((o) => o !== b && !twin(o.s, b.s) && meets(o.b, r, pad));
      });
      if (!step) continue;
      b.s = { ...b.s, x: b.s.x + step.dx, y: b.s.y + step.dy };
      b.b = { x0: b.b.x0 + step.dx, x1: b.b.x1 + step.dx, y0: b.b.y0 + step.dy, y1: b.b.y1 + step.dy };
      moved.set(b.i, b.s);
      any = true;
    }
    if (!any) break;
  }
  return moved.size ? shapes.map((q, i) => moved.get(i) ?? q) : shapes;
}
