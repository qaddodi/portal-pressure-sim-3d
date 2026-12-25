// The flow-time chart as a frame at minute m (the head of each line): its lines drawn from the start up to m, each with its head and its value (looks: chart-looks/time.js, plot.js).
import type { ChartCtx } from '../Chart.tsx';
import { type Rgba } from '../colour.ts';
import { look, type Look } from '../looks.ts';
import { paperAsk, readable, type Frame, type ReadAt, type Shape } from '../scene.ts';
import { RX as RX0 } from '../plot/rx-bands.generated.js';
import { yOf, decOf } from '../plot/scales.ts';
import { MINUTES, type FlowRef, clockTicks, cw, flowGeo, flowTimeFit, headLeft, lineValue, linesOf, legendOf, showsOf, startPlan, xAt, rxGap, pathHitsBox } from './model.ts';
import type { FlowSeries, Geo, LineRow } from './model.ts';
import { endColumn, endShapes } from './ends.ts';
import { count } from '../../text/count.ts';
import { clamp } from '../../../shared/num.ts';

export { pathHitsBox };
export const RX = RX0 as unknown as Record<string, [name: string, on: (params: unknown) => boolean, tone: string]>;
const tokOf = (v: string) => v.replace(/^--/, '');

export interface FlowSpec {
  /** a stent is in: the gradient line is named the PSG, not the PPG */
  stented?: boolean;
  /** reference ticks (model.ts refsOf) */
  refs?: readonly FlowRef[];
  ser: FlowSeries; clock: 'meal' | 'days'; keys: readonly string[];
  /** the treatments shown (rx-bands.js keys) */
  rx?: readonly string[]; height?: number;
  /** the room the card leaves the chart, px; 0: none */
  room?: number;
  /** a phone's stacked card's one height, px; 0: none */
  cap?: number }
export interface FlowOut { frame: Frame; G: Geo }

/** A line's colour as a word: its -ink form where the look has one (a trace colour is 3:1, a word needs 4.5:1). */
export const inkOf = (c: ChartCtx, name: string): Rgba => (c.pal.has(`${name}-ink`) ? c.pal.tok(`${name}-ink`) : c.pal.tok(name));

export function flowTimeFrame(spec: FlowSpec, m: number, c: ChartCtx): FlowOut {
  const f = c.type.sm, w = Math.max(160, c.w), { ser, clock, keys } = spec, rx = spec.rx ?? [];
  const H = { host: 'flowtime' };
  const lk = (key: string, state: Record<string, unknown> = {}, tone?: string, name = 'c'): Look => look(c, H, key, state, tone ? { [name]: tone } : {});
  const ax = ser.ax, bandEm = rx.length ? 1.4 + 0.32 * rx.length : 0, h = Math.round(paperAsk(spec.height ?? flowTimeFit(w, f, keys, bandEm, spec.room, spec.cap, ser.pScale.ticks.length), c));
  const want = spec.height == null && !spec.cap ? flowTimeFit(w, f, keys, bandEm, 0, 0) : h;   // (what it would be given no room: the card judges its pair by it)
  // (on screen the two readings stand large at the lines' ends; the printed notes keep the panel, the gridlines, the numbers and the key)
  const LINES: LineRow[] = linesOf(keys, spec.stented), clean = !c.paper;
  const col = clean ? endColumn(ser, LINES, w, h, f, h - 1.7 * f - bandEm * f) : null;
  const G = flowGeo(ser, clock, keys, rx.length, w, h, f, col?.w);
  const { L, R, T, B, meal } = G, X = (mm: number) => xAt(G, ax, mm);
  const surf2 = lk('plot.bg').fill!, ground = c.pal.tok('surface');
  const shapes: Shape[] = [];
  // a word as its look says (size, weight, colour, halo, letter spacing), at (x, y); o moves what a frame moves (anchor, alpha)
  const say = (x: number, y: number, s: string, l: Look, o: Partial<Extract<Shape, { k: 'text' }>> = {}): void => {
    const halo = l.halo && (clean ? { ...l.halo, color: ground } : l.halo);
    shapes.push({ k: 'text', x, y, s, size: l.size ?? f, weight: l.weight, color: l.fill!, ...(halo ? { halo } : {}), ...(l.upper ? { upper: true } : {}), ...(l.ls ? { ls: l.ls } : {}), ...o });
  };
  // the panel, from just under the legend to the foot
  const top = G.keyH + 0.1 * f, pr = Math.max(0, Math.min(10, w / 4, (h - top) / 4));
  if (!clean) shapes.push({ k: 'rect', x: 0, y: top, w, h: h - top, r: pr, fill: surf2 });
  // the treatments under the clock: their names on one row, then a thin bar each
  if (rx.length) {
    let nx = L;
    rx.forEach((k, j) => {
      const [name, , tone] = RX[k]!, nameL = lk('ft.band.name', {}, tokOf(tone), 'rx');
      if (j) { say(nx, B + 2.55 * f, '  ·  ', lk('time.tk'), { weight: nameL.weight }); nx += cw('  ·  ', f, true); }
      say(nx, B + 2.55 * f, name, nameL); nx += cw(name, f, true);
    });
    rx.forEach((k, j) => {
      const bar = lk('ft.band.bar', {}, tokOf(RX[k]![2]), 'rx');
      shapes.push({ k: 'rect', x: L, y: B + 2.8 * f + j * 0.32 * f, w: Math.max(2, R - L), h: 0.2 * f, r: 0.1 * f, fill: bar.opacity !== undefined ? [bar.fill![0], bar.fill![1], bar.fill![2], bar.fill![3] * bar.opacity] : bar.fill });
    });
  }
  const lowY = yOf(G.PB, ser.pScale), upY = yOf(G.FB, ser.fScale);
  const gl = (k: number) => lk('time.grid.text', {}, LINES[k]![3]);   // a gridline's number, in the colour of its line
  // gridlines (the left axis draws them), numbers on each side in the line's colour
  const gridLine = lk('plot.grid.line', { cut: false }).stroke!, gridW = lk('plot.grid.line', { cut: false }).width!;
  const showL = showsOf(ser.pScale, lowY, f), showR = showsOf(ser.fScale, upY, f);
  (clean ? [] : ser.fScale.ticks).forEach((v, j) => { if (showR(j)) say(R + 6, upY(v) + 0.35 * f, v.toFixed(decOf(ser.fScale)), gl(1), { anchor: 'start' }); });
  (clean ? [] : ser.pScale.ticks).forEach((v, j) => {
    shapes.push({ k: 'line', x1: L, x2: R, y1: lowY(v), y2: lowY(v), pen: { color: gridLine, w: gridW } });
    if (showL(j)) say(L - 6 - rxGap(rx.length, f), lowY(v) + 0.35 * f, v.toFixed(decOf(ser.pScale)), gl(0), { anchor: 'end' });
  });
  // the legend: each line's swatch, name and unit (the lower line's on the left, the upper's on the right or under it)
  (clean ? [] : legendOf(keys, f, spec.stented)).forEach((k, j) => {
    const right = j > 0 && G.oneRow, y = (j && !G.oneRow ? G.rowH : 0) + 0.75 * f, x0 = right ? w : 0, kl = lk('time.key.line', {}, k.c), kt = lk('time.key.text', {}, k.c), ku = lk('time.key.unit');
    shapes.push({ k: 'line', x1: x0 + (right ? -16 : 0), x2: x0 + (right ? 0 : 16), y1: y, y2: y, pen: { color: kl.stroke!, w: kl.width!, cap: kl.cap } });
    if (right) { say(x0 - 22, y + 0.36 * f, k.name, kt, { anchor: 'end' }); say(x0 - 22 - cw(k.name, f, true) - cw(' ', f), y + 0.36 * f, k.unit, { ...ku, size: f }, { anchor: 'end' }); }
    else { say(x0 + 22, y + 0.36 * f, k.name, kt); say(x0 + 22 + cw(k.name, f, true), y + 0.36 * f, ` ${k.unit}`, { ...ku, size: f }); }
  });
  // the clock
  const axis = lk('time.axis.line');
  shapes.push({ k: 'line', x1: L, x2: R, y1: B, y2: B, pen: { color: axis.stroke!, w: axis.width! } });
  for (const mm of clockTicks(G, ax)) say(X(mm), B + 1.25 * f, mm > 0 ? `+${mm}` : mm < 0 ? `−${-mm}` : '0', lk('time.tk'), { anchor: 'middle' });
  say(X(ax.end) + G.half, B + 1.25 * f, meal ? 'min' : 'days', lk('plot.ax'), { anchor: 'start' });
  if (meal) {
    const mealLine = lk('ft.meal');
    // (beside the end readings the fasting minutes are narrow: on screen the word moves left just enough to clear the meal's line)
    const fast = (X(MINUTES.from) + X(0)) / 2, half = cw('Fasting', f, true) / 2;
    say(clean ? Math.max(half, Math.min(fast, X(0) - 5 - half)) : fast, T - 0.6 * f, 'Fasting', lk('ft.t', { meal: false }), { anchor: 'middle' });
    shapes.push({ k: 'line', x1: X(0), x2: X(0), y1: T - 1.5 * f, y2: B, pen: { color: mealLine.stroke!, w: mealLine.width!, dash: mealLine.dash } });
    say(X(0) + 6, T - 0.6 * f, 'Meal', lk('ft.t', { meal: true }));
  }
  // the other patient's lines, whole and dotted under these, each in its line's colour (the After a meal card's healthy adult: owner's yes to rec 88, 1 Dec 2026)
  if (ser.ghost) {
    LINES.forEach(([slot, , , col]) => {
      const arr = ser.ghost![slot === 'flow' ? 'flow' : 'pv'], Y = slot === 'flow' ? upY : lowY, ln = lk('plot.line', {}, col), pts: number[] = [];
      ser.min.forEach((mm, q) => pts.push(X(mm), Y(arr[q]!)));
      shapes.push({ k: 'path', pts, pen: { color: ln.stroke!, w: Math.max(1.5, (ln.width ?? 3) * 0.6), cap: 'round', join: 'round', dash: [1, Math.max(4, 0.42 * f)] } });
    });
  }
  // the first values: a ring at each line's start and its value clear of the lines, the rings and the numbers
  const plan = startPlan(G, ser, LINES, rx.length, !!c.paper);
  const startAt: number[] = [];
  plan.starts.forEach(({ x, y, txt }, i) => {
    const ring = lk('ft.start', {}, LINES[i]![3]), v0 = lk('ft.v0', {}, LINES[i]![3]);
    if (!clean) shapes.push({ k: 'circle', cx: plan.own[i]![0], cy: plan.own[i]![1], r: Math.max(3, f * 0.3), fill: ring.fill, pen: { color: ring.stroke!, w: ring.width! } });
    say(x, y, txt, v0, clean ? { size: 1.2 * f } : {});
    startAt.push(shapes.length - 1);
  });
  // the lines up to minute m, each with its head and its value
  const mins = ser.min, nm = mins.length;
  let n = 0; while (n < nm && mins[n]! < m) n++;
  const heads: { hx: number; hy: number; v: number; i: number }[] = [], drawn: number[][] = [];
  LINES.forEach(([slot, , , col], i) => {
    const arr = ser[slot === 'flow' ? 'flow' : 'pv'], Y = slot === 'flow' ? upY : lowY, pts: number[] = [];
    for (let q = 0; q < n; q++) pts.push(X(mins[q]!), Y(arr[q]!));
    const val = lerpAt(arr, ax.from, m), hx = X(m), hy = Y(val);
    pts.push(hx, hy);
    if (pts.length < 4) pts.push(hx, hy);
    drawn.push(pts);
    const ln = lk('plot.line', {}, col);
    shapes.push({ k: 'path', pts, pen: { color: ln.stroke!, w: clean ? 5 : ln.width!, cap: ln.cap, join: ln.join } });
    heads.push({ hx, hy, v: val, i });
  });
  const boxes = plan.right;
  // the lowest row a head's value may stand on: its baseline clears the clock's axis by the text's own descender and halo ("4.0 mmHg" stood on the axis line, the g and the halo struck through it, Portal vein thrombosis 5, capture 6ec6d323)
  const floorY = B - 0.5 * f;
  heads.forEach(({ hx, hy, v, i }) => {
    const [, , key, col, , unit, d] = LINES[i]!, txt = lineValue(key, v, d, unit, !!c.paper), tw = cw(txt, f * 1.1, true);
    // (on paper a value never runs on past the plot into the right axis's numbers)
    const room = c.paper && ser.fScale ? Math.min(w, R + 3) : w, left = headLeft(hx, hy, tw, f, room, boxes);
    const dot = lk('ft.dot', {}, col);
    shapes.push({ k: 'circle', cx: hx, cy: hy, r: clean ? Math.max(5, f * 0.5) : Math.max(4, f * 0.42), fill: dot.fill, pen: { color: clean ? ground : dot.stroke!, w: clean ? 2.5 : dot.width! } });
    if (clean) return;
    // near the start the first value is already there: the head's own value waits
    const off = m - ax.from < 0.36 * (ax.end - ax.from), vl = lk('ft.v', { off: false }, col);
    // a head's value that would stand on a first value (the plot is short on a phone: "12.9 mmHg" ran into "11.0 mmHg", meso-rex 9, 23 Nov review) goes under its head, else over it, whichever is clear
    const px0 = left ? hx - 0.6 * f - tw : hx + 0.6 * f, px1 = px0 + tw, onStart = (y: number) => plan.starts.some(({ box: q }) => px0 < q[1] && q[0] < px1 && y - 0.85 * f < q[3] && q[2] < y + 0.25 * f);
    const base = hy - 0.7 * f, ty = !onStart(base) ? base : [hy + 1.5 * f, hy - 2.1 * f].find((y) => y <= floorY && y - 0.85 * f > top && !onStart(y)) ?? base;
    shapes.push({ k: 'text', x: hx + (left ? -0.6 : 0.6) * f, y: ty, s: txt, size: vl.size!, weight: vl.weight, color: vl.fill!, anchor: left ? 'end' : 'start', halo: vl.halo, alpha: off ? 0 : 1 });
  });
  // the two readings at the right, each beside its head; which stands above is the one the settled lines end in, so they never swap on the way
  if (col) {
    const settled = [yOf(G.PB, ser.pScale)(ser.pv.at(-1)!), yOf(G.FB, ser.fScale)(ser.flow.at(-1)!)];
    const ends = heads.map((hd) => ({ y: hd.hy, v: hd.v, color: lk('ft.v', { off: false }, LINES[hd.i]![3]).fill! }));
    shapes.push(...endShapes(col, LINES, ends, settled[0]! <= settled[1]! ? 0 : 1, R + 8, 1, B + 0.3 * f, f));
  }
  // two heads close together: the lower band's value goes under its head, clear of the other (this and the four passes under it are the printed notes' alone)
  const a = heads[0]!.hy - 0.7 * f, b = heads[1]!.hy - 0.7 * f;
  if (!clean && Math.abs(a - b) < 1.4 * f) {
    const j = a > b ? 0 : 1, vi = shapes.length - 3 + 2 * j, s = shapes[vi] as Extract<Shape, { k: 'text' }>;
    shapes[vi] = { ...s, y: Math.min(heads[j]!.hy + 1.5 * f, floorY) };
  }
  // the two values still on one another (a short plot, both stood under their heads and the lower one stopped at the axis: "32.1 kPa" over "6.8 mmHg", iPhone on its side): the upper one rises off the lower
  if (!clean) {
    const vs = [shapes.length - 3, shapes.length - 1].map((k) => shapes[k] as Extract<Shape, { k: 'text' }>);
    const wide = (t: Extract<Shape, { k: 'text' }>) => cw(t.s, f * 1.1, true), x0 = (t: Extract<Shape, { k: 'text' }>) => (t.anchor === 'end' ? t.x - wide(t) : t.x);
    const [p0, p1] = vs, up = p0!.y <= p1!.y ? 0 : 1, hi = vs[up]!, lo = vs[1 - up]!, sideBySide = x0(hi) < x0(lo) + wide(lo) && x0(lo) < x0(hi) + wide(hi);
    if (sideBySide && lo.y - hi.y < 1.05 * f) shapes[shapes.length - 3 + 2 * up] = { ...hi, y: Math.max(top + 0.85 * f, lo.y - 1.15 * f) };
  }
  // last, every head value clear of every first value and of the other head value, wherever the earlier nudges left it (a short plot: "9.5 mmHg" stood 4 px under "8.0 mmHg", the specimen at 300 px)
  if (!clean) {
    const idx = [shapes.length - 3, shapes.length - 1], at = (k: number) => shapes[k] as Extract<Shape, { k: 'text' }>;
    const box = (t: Extract<Shape, { k: 'text' }>, y: number) => { const wd = cw(t.s, t.size ?? f, true), x0 = t.anchor === 'end' ? t.x - wd : t.x; return [x0, x0 + wd, y - 0.85 * f, y + 0.25 * f] as const; };
    const hit = (p: readonly number[], q: readonly number[]) => p[0]! < q[1]! && q[0]! < p[1]! && p[2]! < q[3]! && q[2]! < p[3]!;
    for (const [n, k] of idx.entries()) {
      const t = at(k), other = at(idx[1 - n]!);
      const free = (y: number) => !plan.starts.some(({ box: q }) => hit(box(t, y), q)) && !hit(box(t, y), box(other, other.y));
      // (a value also keeps off the lines: "3.0 L" stood on the HVPG line's last stretch, Precipitants 3, capture 6ec6d323; where no row is clear of them the rows above are used as before)
      const onGrid = (c: number) => plan.grid.some((gy) => gy > c - 0.85 * f - 0.5 && gy < c + 0.25 * f + 0.5);
      // (on paper the rows off the gridlines come first: a value on one reads struck through)
      const rows = [t.y, t.y + 1.15 * f, t.y - 1.15 * f, t.y + 2.3 * f, t.y - 2.3 * f, t.y + 3.45 * f, t.y - 3.45 * f].filter((c) => c <= floorY && c - 0.85 * f > top)
        .sort((a, b) => Number(onGrid(a)) - Number(onGrid(b)));
      const clearOf = (tt: Extract<Shape, { k: 'text' }>, c: number) => !drawn.some((pts) => pathHitsBox(pts, box(tt, c), 0.2 * f));
      // (where no row is clear of both lines, a row clear of the OTHER line is next: its own line may run under it, the halo breaks it, as the first values do. "21.0 kPa" kept its
      // place on the HVPG line's end, Cause treated alcohol, iPhone, 7 Dec: the only rows clear of both were off the plot, and the fallback took the struck row)
      const clearOfOther = (tt: Extract<Shape, { k: 'text' }>, c: number) => !pathHitsBox(drawn[1 - n] ?? [], box(tt, c), 0.2 * f);
      const y0 = rows.find((c) => free(c) && clearOf(t, c));
      // (no row at its own place is clear of the lines: the value slides along a row into the plot, nearest first, as far as its own width, and its leader says whose it is (below). "2.5 L"
      // stood struck
      //  through by the HVPG line at the ascites line's end, Tipping 3 on the iPhone, capture 94f3447 item 14: every row at the head crossed one line or the other)
      const okAt = (tt: Extract<Shape, { k: 'text' }>, c: number) => !plan.starts.some(({ box: q }) => hit(box(tt, c), q)) && !hit(box(tt, c), box(other, other.y));
      const slid0 = y0 === undefined ? slideClear(t, rows, (tt, c) => okAt(tt, c) && clearOf(tt, c), w, f) : null;
      const y = y0 ?? (slid0 ? undefined : rows.find((c) => free(c) && clearOfOther(t, c)));
      const slid = slid0 ?? (y === undefined ? slideClear(t, rows, (tt, c) => okAt(tt, c) && clearOfOther(tt, c), w, f) : null);
      if (slid) shapes[k] = slid;
      else if ((y ?? rows.find(free)) !== undefined && (y ?? rows.find(free)) !== t.y) shapes[k] = { ...t, y: (y ?? rows.find(free))! };
      else if (y === undefined && rows.find(free) === undefined && t.anchor !== 'end') {
        // no clear row: the value moves along its row to just past the first values it stood on, if the plot has the room
        const wd = cw(t.s, t.size ?? f, true), past = Math.max(...plan.starts.filter(({ box: q }) => hit(box(t, t.y), q)).map(({ box: q }) => q[1]!)) + 0.4 * f;
        if (Number.isFinite(past) && past + wd <= w - 2) shapes[k] = { ...t, x: past };
      }
    }
  }
  // (on paper no value stands on a gridline: a word on one reads struck through, the halo only breaks the line round it, Same pressure different kidney 6. A value on one moves the least
  // way that clears it, to just above the line or just under it, keeping off the other values, the rings and the lines; where no such place is clear it stays)
  if (c.paper && plan.grid.length) {
    const vals = [...startAt, shapes.length - 3, shapes.length - 1], at = (k: number) => shapes[k] as Extract<Shape, { k: 'text' }>;
    const bx = (t: Extract<Shape, { k: 'text' }>, y: number) => {
      const wd = cw(t.s, t.size ?? f, true), x0 = t.anchor === 'end' ? t.x - wd : t.x;
      return [x0, x0 + wd, y - 0.85 * f, y + 0.25 * f] as const;
    };
    const meet = (p: readonly number[], q: readonly number[]) => p[0]! < q[1]! && q[0]! < p[1]! && p[2]! < q[3]! && q[2]! < p[3]!;
    const rings: [number, number, number][] = [...plan.own, ...heads.map((q) => [q.hx, q.hy, Math.max(4, f * 0.42)] as [number, number, number])];
    const ringHit = (b: readonly number[]) => rings.some(([cx, cy, r]) => cx + r > b[0]! && cx - r < b[1]! && cy + r > b[2]! && cy - r < b[3]!);
    for (const k of vals) {
      const t = at(k);
      if (!t || t.alpha === 0) continue;
      const gy = plan.grid.find((g) => g > t.y - 0.85 * f - 0.5 && g < t.y + 0.25 * f + 0.5);
      if (gy === undefined) continue;
      const tries = [gy - 0.25 * f - 1.5, gy + 0.85 * f + 1.5].sort((a, b) => Math.abs(a - t.y) - Math.abs(b - t.y)).filter((y) => y <= floorY && y - 0.85 * f > top);
      const ok = (y: number) => !vals.some((j) => j !== k && at(j) && at(j).alpha !== 0 && meet(bx(t, y), bx(at(j), at(j).y))) && !ringHit(bx(t, y));
      const y = tries.find((q) => ok(q) && !drawn.some((pts) => pathHitsBox(pts, bx(t, q), 0.2 * f))) ?? tries.find(ok);
      if (y !== undefined) shapes[k] = { ...t, y };
    }
  }
  // a value that was moved off its own point (clear of the lines, the rings and the other numbers) says whose it is with a short leader of its line's colour, so it is never read as the neighbouring line's
  // ("8.2 mmHg" beside the PPG's end while its own dot is lower; "11.1 mmHg" half way across the plot: Two lesions 3, reviewer 24 Nov 2026)
  {
    const headAt = [shapes.length - 3, shapes.length - 1];   // (the two head values, laid last above)
    const reach = (bx0: number, bx1: number, by0: number, by1: number, cx: number, cy: number) => [Math.min(Math.max(cx, bx0), bx1), Math.min(Math.max(cy, by0), by1)] as const;
    const leader = (px: number, py: number, r: number, bx0: number, bx1: number, by0: number, by1: number, col: Rgba) => {
      const [qx, qy] = reach(bx0, bx1, by0, by1, px, py), dx = qx - px, dy = qy - py, dist = Math.hypot(dx, dy);
      if (dist < r + 0.9 * f) return;
      const sx = px + (dx / dist) * (r + 1), sy = py + (dy / dist) * (r + 1);
      shapes.push({ k: 'line', x1: sx, y1: sy, x2: qx - (dx / dist) * 2, y2: qy - (dy / dist) * 2, pen: { color: col, w: 1 } });
    };
    (clean ? [] : heads).forEach((hd, n) => {
      const t = shapes[headAt[n]!] as Extract<Shape, { k: 'text' }>;
      if (!t || t.alpha === 0) return;
      const wd = cw(t.s, t.size ?? f, true), x0 = t.anchor === 'end' ? t.x - wd : t.x;
      leader(hd.hx, hd.hy, Math.max(4, f * 0.42), x0, x0 + wd, t.y - 0.85 * f, t.y + 0.25 * f, lk('plot.line', {}, LINES[hd.i]![3]).stroke!);
    });
    plan.starts.forEach(({ box: q }, i) => leader(plan.own[i]![0], plan.own[i]![1], Math.max(3, f * 0.3), q[0]!, q[1]!, q[2]!, q[3]!, lk('plot.line', {}, LINES[i]![3]).stroke!));
  }
  // a reference: another state's value of a line, a dashed tick over the plot's right third in the line's colour with its words at the tick's left, on its own row, so the words never meet a head's value (those stand at the right)
  for (const r of spec.refs ?? []) {
    const j = r.slot === 'flow' ? 1 : 0, Y = j ? upY : lowY, col = LINES[j]![3], y = clamp(Y(r.v), T, B), x0 = X(ax.from + (ax.end - ax.from) * 0.62);
    const rl = lk('plot.line', {}, col), words = `${r.text} ${lineValue(LINES[j]![2], r.v, LINES[j]![6], LINES[j]![5], !!c.paper)}`;
    shapes.push({ k: 'line', x1: x0, x2: R, y1: y, y2: y, pen: { color: rl.stroke!, w: Math.max(1, (rl.width ?? 2) * 0.7), dash: [4, 3] } });
    // its words keep off every other word and, where a place allows, off the lines (A-D10, capture 3531bdfa:
    // "EVL alone 6.5 mm" printed over "16.4 mmHg" and an axis number): the row beside the tick first,
    // then the rows round it, then over the tick at the plot's right end; the least-covered place when none is clear
    const wl = lk('ft.v', { off: false }, col), wd = cw(words, wl.size ?? f, true);
    const others = shapes.filter((q): q is Extract<Shape, { k: 'text' }> => q.k === 'text').map((q) => {
      const qw = cw(q.s, q.size ?? f, true), qx = q.anchor === 'end' ? q.x - qw : q.anchor === 'middle' ? q.x - qw / 2 : q.x;
      return [qx, qx + qw, q.y - 0.85 * f, q.y + 0.25 * f] as const;
    });
    const at = (x: number, yy: number, end: boolean) => [end ? x - wd : x, end ? x : x + wd, yy - 0.85 * f, yy + 0.25 * f] as const;
    const spots: { x: number; y: number }[] = [];
    for (const dy of [0, -1.15, 1.15, -2.3, 2.3, -3.45, 3.45, -4.6, 4.6]) spots.push({ x: x0 - 6, y: y + 0.36 * f + dy * f });
    for (const dy of [-0.9, 0.9 + 0.5, -2.05, 2.05 + 0.5]) spots.push({ x: R - 2, y: y + dy * f });
    const inside = (b: readonly number[]) => b[0]! >= L && b[1]! <= w - 2 && b[2]! > top && b[3]! < B;
    const cover = (b: readonly number[]) => others.reduce((a, q) => a + Math.max(0, Math.min(b[1]!, q[1]) - Math.max(b[0]!, q[0])) * Math.max(0, Math.min(b[3]!, q[3]) - Math.max(b[2]!, q[2])), 0);
    const ranked = spots.map((sp) => ({ sp, b: at(sp.x, sp.y, true) })).filter((q) => inside(q.b));
    const clear = ranked.find((q) => cover(q.b) < 1 && !drawn.some((pts) => pathHitsBox(pts, q.b, 0.2 * f))) ?? ranked.find((q) => cover(q.b) < 1)
      ?? ranked.reduce<(typeof ranked)[number] | undefined>((a, q) => (!a || cover(q.b) < cover(a.b) ? q : a), undefined);
    const sp = clear?.sp ?? spots[0]!;
    say(sp.x, sp.y, words, wl, { anchor: 'end' });
  }
  const label = flowTimeLabel(ser, keys, clock, heads.map((hd) => hd.v), spec.stented);
  const read = readable(flowRead, {
    x0: X(ax.from), x1: X(ax.end), from: ax.from, end: ax.end, m, top: T, bottom: B, meal,
    lines: LINES.map(([slot, , key, col, name, unit, d]) => ({
      key, name, unit, d, color: lk('plot.line', {}, col).stroke!, v: ser[slot === 'flow' ? 'flow' : 'pv'],
      band: slot === 'flow' ? G.FB : G.PB, scale: slot === 'flow' ? ser.fScale : ser.pScale,
    })),
  });
  return { frame: { w, h, shapes, label, read, ...(want > h + 0.5 ? { want: Math.round(want) } : null) }, G };
}
/** A head value moved along each of its rows (nearest row first, then nearest step), into the plot, up to its own width, to the first place `ok` says is clear; null where none is. */
type TextShape = Extract<Shape, { k: 'text' }>;
function slideClear(t: TextShape, rows: readonly number[], ok: (t: TextShape, y: number) => boolean, w: number, f: number): TextShape | null {
  const wd = cw(t.s, t.size ?? f, true), dir = t.anchor === 'end' ? -1 : 1;
  for (let d = 0.5 * f; d <= wd + 1e-6; d += 0.5 * f) for (const y of rows) {
    const c = { ...t, x: t.x + dir * d, y }, x0 = c.anchor === 'end' ? c.x - wd : c.x;
    if (x0 < 2 || x0 + wd > w - 2) continue;
    if (ok(c, y)) return c;
  }
  return null;
}
interface FlowRead {
  x0: number; x1: number; from: number; end: number; m: number; top: number; bottom: number; meal: boolean;
  lines: { key: string; name: string; unit: string; d: number; color: Rgba; v: readonly number[]; band: Geo['PB']; scale: FlowSeries['pScale'] }[];
}
/** Under the iPhone remote's finger: each line at that minute or day, never past the head, where nothing is drawn yet. */
function flowRead(r: FlowRead, x: number): ReadAt {
  const at = clamp(r.from + ((x - r.x0) / (r.x1 - r.x0)) * (r.end - r.from), r.from, Math.max(r.from, r.m)), whole = Math.round(at);
  const dots = r.lines.map((l) => {
    const v = lerpAt(l.v, r.from, at);
    return { y: yOf(l.band, l.scale)(v), s: `${l.name} ${lineValue(l.key, v, l.d, l.unit)}`, color: l.color };
  });
  return { x: r.x0 + ((at - r.from) / (r.end - r.from)) * (r.x1 - r.x0), top: r.top, bottom: r.bottom, head: r.meal ? `${whole > 0 ? '+' : ''}${whole} min` : `Day ${whole}`, dots };
}
function lerpAt(arr: readonly number[], from: number, m: number): number {
  const j = clamp(Math.floor(m - from), 0, arr.length - 2);
  return arr[j]! + (arr[j + 1]! - arr[j]!) * clamp(m - from - j, 0, 1);
}
/** The minute a share k (0 to 1) of the time-lapse stands at: its minutes on the rise; once it has ended, the held state to the end. */
export const minuteOf = (ser: FlowSeries, k: number) => (k >= 1 ? ser.ax.end : ser.ax.rise * clamp(k, 0, 1));

/** The chart in a sentence: each line's first value to its value at the head (values: the heads', or the series' ends when left out). */
export function flowTimeLabel(ser: FlowSeries, keys: readonly string[], clock: 'meal' | 'days', values?: readonly number[], stented = false): string {
  const LINES = linesOf(keys, stented);
  return `${LINES[0]![4]} and ${LINES[1]![4].toLowerCase()} ${clock === 'days' ? `over ${count(ser.ax.end, 'day')}` : 'around a meal'}: `
    + LINES.map(([slot, , key, , name, unit, d], j) => {
      // (in running words the floor's word is lower case: "varix 3.8 mm to none")
      const a = ser[slot === 'flow' ? 'flow' : 'pv'], said = (v: number) => { const t = lineValue(key, v, d, unit); return /\d/.test(t) ? t : t.toLowerCase(); };
      return `${name.toLowerCase()} ${said(a[0]!)} to ${said(values?.[j] ?? a.at(-1)!)}`;
    }).join(', ');
}

/** The treatments a slide's tool shades that are on in the slide's state (rx-bands.js: each band shown when the state's params have it on). */
export const activeBands = (bands: readonly string[] | null | undefined, params: unknown): string[] => [...new Set((bands ?? []).filter((k) => Object.hasOwn(RX, k)))].filter((k) => RX[k]![1](params));

