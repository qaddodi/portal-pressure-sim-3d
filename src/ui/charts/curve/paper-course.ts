// A course chart on paper (the notes only; the card on screen is unchanged). Reviewer, 14 Dec 2026, Landmark trials "Ascites after LVP": the curves part after the first week with no mark of
// the decision that parts them, and the word "Refills" stood on the covered-TIPS line. On paper the first week's end is marked by a thin line from the top of the plot to the axis, named above
// the plot beside the caption's baseline, and the word that names the rise stands where no line, dot or other word comes within a few pixels of it. Pure: the frame passes the geometry it drew.

/** A box: left, top, right, bottom. */
type Box = readonly [number, number, number, number];
export interface PaperCourseIn {
  /** the plot's left, right, top and bottom edges, and the type size */
  L: number; R: number; top: number; B: number; f: number;
  /** x of the end of the first days (the decision), y of the caption row's baseline, and the width the caption takes from the left edge */
  xWait: number; capY: number; capW: number;
  /** every drawn line as a flat polyline [x0, y0, x1, y1, ...] (the drop and rise, the two ways on, the axis) and the boxes of the words already placed */
  lines: readonly (readonly number[])[]; words: readonly Box[];
  /** the point the rise's word names (about the middle of the rise), and the widths of the two words as set */
  mid: readonly [number, number]; riseW: number; startW: number;
  /** a word's own text exists */
  hasStart: boolean; hasRise: boolean;
}
export interface PaperCourseOut {
  /** the decision's line, from the top of the plot to the axis */
  line: { x: number; y1: number; y2: number };
  /** the decision's name above the plot, centred on the line, or null where the caption leaves no room for it */
  start: { x: number; y: number; anchor: 'middle' } | null;
  /** the rise's name, where it stands clear, or null */
  rise: { x: number; y: number; anchor: 'start' | 'end' } | null;
}

/** The distance a point is from a box (0 inside). */
const away = (x: number, y: number, b: Box): number => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3]));
/** The least distance any line comes to a box: each segment is sampled at most 2 px apart, a vertical drop's long strokes included. */
export function nearest(lines: readonly (readonly number[])[], b: Box): number {
  let best = Infinity;
  for (const l of lines) {
    for (let i = 0; i + 3 < l.length; i += 2) {
      const x0 = l[i]!, y0 = l[i + 1]!, x1 = l[i + 2]!, y1 = l[i + 3]!, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2));
      for (let k = 0; k <= n; k++) best = Math.min(best, away(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, b));
    }
  }
  return best;
}
/** The least gap between two boxes (negative when they overlap). */
const gap = (a: Box, b: Box): number => Math.max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3]);

/** The paper marks of a course chart. `pad` is the air kept round a word, in px. */
export function paperCourse(i: PaperCourseIn, pad = 5): PaperCourseOut {
  const { f } = i, h = 0.85 * f, line = { x: i.xWait, y1: i.top - 0.3 * f, y2: i.B };
  const decision: Box = [i.xWait - i.startW / 2, i.capY - h, i.xWait + i.startW / 2, i.capY + 0.3 * f];
  const start = i.hasStart && decision[0] > i.capW + 2 * pad ? { x: i.xWait, y: i.capY, anchor: 'middle' as const } : null;
  // (the line itself is a line the rise's word keeps clear of)
  const all = [...i.lines, [line.x, line.y1, line.x, line.y2]];
  let rise: PaperCourseOut['rise'] = null;
  if (i.hasRise) {
    const tries: { x: number; y: number; anchor: 'start' | 'end'; d: number }[] = [];
    for (let dy = -4.2; dy <= 3.6; dy += 0.6) for (let dx = -64; dx <= 64; dx += 4) {
      for (const anchor of ['start', 'end'] as const) tries.push({ x: i.mid[0] + dx, y: i.mid[1] + dy * f, anchor, d: Math.hypot(dx, dy * f) });
    }
    tries.sort((a, b) => a.d - b.d);
    for (const t of tries) {
      const x0 = t.anchor === 'start' ? t.x : t.x - i.riseW, box: Box = [x0, t.y - h, x0 + i.riseW, t.y + 0.3 * f];
      if (box[0] < i.L + pad || box[2] > i.R - pad || box[1] < i.top + pad || box[3] > i.B - pad) continue;
      if (nearest(all, box) < pad || i.words.some((w) => gap(box, w) < pad)) continue;
      rise = { x: t.x, y: t.y, anchor: t.anchor };
      break;
    }
  }
  return { line, start, rise };
}
