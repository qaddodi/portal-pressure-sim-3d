// The procedure's graph as a frame at t seconds after the change (the head of each line): its legend, its two axes (tints on the worse side of the left line's cut-offs, or the
// goal's green band), the flat stretch before the change, the dashed line and the word of the event, each point the model gave, the heads and their values. Lifted from event-graph.js
// build() and paint(); looks: chart-looks/time.js and plot.js (host 'flowtime', the time-lapse graph's own).
import type { ChartCtx } from '../Chart.tsx';
import type { Rgba } from '../colour.ts';
import { look, type Look } from '../looks.ts';
import { fitHeight, paperAsk, readable, type Frame, type ReadAt, type RectShape, type Shape, type TextShape } from '../scene.ts';
import { pushSlab } from '../slab.ts';
import { clamp } from '../../../shared/num.ts';
import { LINE, cw as cwReal, lineValue } from '../flowtime/model.ts';
import { EVENT_S, PRE_S, TICK_S, evCw, evGeo, evHeight, evLabel, evX, evY, eventScales, fmtN, goalSpot, valAt, type EvRun, type EvScale, type EvSpec } from './model.ts';

const tokOf = (v: string) => v.replace(/^--/, '');
const fillOf = (l: Look): Rgba | undefined => { const o = l.fillOpacity ?? l.opacity; return l.fill && o !== undefined ? [l.fill[0], l.fill[1], l.fill[2], l.fill[3] * o] : l.fill; };

export interface EvInput {
  spec: EvSpec;
  /** where the two lines start, the model's units, [lower, upper] */
  before: readonly [number, number];
  /** where they are expected to end (the slide's own settled state), or null: the scale is then set from the start alone */
  end?: readonly [number, number] | null;
  /** the points after the change (null: before it) */
  run?: Pick<EvRun, 'pts' | 'n' | 'on'> | null;
  height?: number;
}

/** The graph's height in this box: the one number the drawn graph and the empty one before it both take. */
export const evBoxHeight = (c: ChartCtx, height?: number): number => Math.round(Math.max(8 * c.type.sm, paperAsk(fitHeight(height ?? evHeight(Math.max(160, c.w), c.type.sm), c), c)));

/** The graph's box with nothing drawn in it yet (the slide's numbers have not come): the height the drawn graph takes, so a card measured and locked now is the card it will be. */
export const evPendingFrame = (spec: EvSpec, c: ChartCtx, height?: number): Frame => ({ w: Math.max(160, c.w), h: evBoxHeight(c, height), shapes: [], label: `${spec.lines.length} readings, not in yet` });

interface EvRead {
  L: number; R: number; T: number; B: number; t: number;
  lines: { k: string; name: string; unit: string; d: number; color: Rgba; before: number; band: readonly [number, number]; scale: EvScale; run: Pick<EvRun, 'pts' | 'n' | 'on'> | null; j: number }[];
}
/** Under the iPhone remote's finger: each line at that second, never past the head, where nothing is drawn yet. */
function evRead(r: EvRead, x: number): ReadAt {
  const at = clamp(((x - r.L) / (r.R - r.L)) * (EVENT_S + PRE_S) - PRE_S, -PRE_S, r.t), whole = Math.round(at);
  const dots = r.lines.map((l) => {
    const v = valAt(l.run, l.j ? [l.before, l.before] : [l.before], l.j, at);
    return { y: evY(l.band, l.scale)(v), s: `${l.name} ${lineValue(l.k, v, l.d, l.unit)}`, color: l.color };
  });
  return { x: r.L + ((r.R - r.L) * (at + PRE_S)) / (EVENT_S + PRE_S), top: r.T, bottom: r.B, head: `${whole > 0 ? '+' : ''}${whole} s`, dots };
}

/** The chart at t seconds after the change (t is where the heads stand; before the change, 0). */
export function evGraphFrame(inp: EvInput, t: number, c: ChartCtx): Frame {
  const { spec } = inp, f = c.type.sm, w = Math.max(160, c.w), h = evBoxHeight(c, inp.height);
  const x = spec.lines.map((k) => LINE[k]?.[4] ?? 1);
  const before = [inp.before[0] * x[0]!, inp.before[1] * x[1]!] as const;
  const endv = inp.end?.every(Number.isFinite) ? ([inp.end[0] * x[0]!, inp.end[1] * x[1]!] as const) : null;
  const scales = eventScales(spec, inp.before, inp.end ?? null);
  const G = evGeo(spec, scales, w, h, f, !!c.paper), { L, R, T, B, FB, PB } = G, X = (s: number) => evX(G, s);
  const H = { host: 'flowtime' };
  const lk = (key: string, state: Record<string, unknown> = {}, tone?: string): Look => look(c, H, key, state, tone ? { c: tone } : {});
  const run = inp.run && inp.run.on ? inp.run : null, on = !!run;
  const shapes: Shape[] = [];
  type Box4 = readonly [number, number, number, number];
  const boxes: Box4[] = [];
  // (every word the graph prints before the heads is also a place a head's value may not stand: the event's word ran under "18.6 mmHg" where a head rose to the top, encephalopathy plug, 6 Dec)
  const say = (px: number, py: number, s: string, l: Look, o: Partial<TextShape> = {}): void => {
    const t: TextShape = { k: 'text', x: px, y: py, s, size: l.size ?? f, weight: l.weight, color: l.fill!, ...(l.halo ? { halo: l.halo } : {}), ...(l.upper ? { upper: true } : {}), ...(l.ls ? { ls: l.ls } : {}), ...o };
    shapes.push(t);
    const tw = evCw(t.upper ? s.toUpperCase() : s, t.size, true), x0 = t.anchor === 'end' ? px - tw : t.anchor === 'middle' ? px - tw / 2 : px;
    boxes.push([x0, x0 + tw, py - 0.75 * t.size, py + 0.2 * t.size]);
  };
  // the panel, from just under the legend to the foot (plotPanel: its corners 10 px, less on a small plot)
  const top = G.keyH + 0.1 * f, ph = h - top, pr = Math.max(0, Math.min(10, w / 4, ph / 4));
  shapes.push({ k: 'rect', x: 0, y: top, w, h: ph, r: pr, fill: lk('plot.bg').fill! });

  const bands = [PB, FB] as const;
  const lines = spec.lines.map((k, j) => ({ k, j, c: tokOf(LINE[k]![3]), unit: LINE[k]![1], d: LINE[k]![2], Y: evY(bands[j]!, scales[j]!) }));
  // Each axis: the left (the lower line) draws its tints first and its gridlines; the right keeps its cut-offs as dashed lines only, no tint. Both draw their cut-offs' lines and numbers
  // on their own side, a number dropped where it would touch another.
  lines.forEach((l) => {
    const sc = scales[l.j]!, left = l.j === 0, px = left ? L - 6 : R + 6, anchor = left ? 'end' : 'start', taken: number[] = [];
    const room = (y: number) => taken.every((q) => Math.abs(q - y) >= 1.15 * f);
    // (the zones' tints are one slab with the plot's rounded corners: slab.ts)
    pushSlab(shapes, (left ? sc.zones : []).map((z): RectShape => {
      const y0 = l.Y(z.b), y1 = l.Y(z.a), zl = z.target ? lk('cv.zone.fill') : lk('co.z', { rate: z.rate });
      return { k: 'rect', x: L, y: y0, w: Math.max(1, R - L), h: Math.max(0, y1 - y0), fill: fillOf(zl) };
    }));
    for (const cut of sc.cuts) {
      const y = l.Y(cut.v), tgt = sc.zones.some((z) => z.target);
      // (on paper a head's value keeps off the gridlines: a reading on one reads struck through, Same pressure different kidney 6)
      if (c.paper) boxes.push([L, R, y - 0.5, y + 0.5]);
      if (tgt) { const e = lk('cv.zone.edge'); shapes.push({ k: 'line', x1: L, x2: R, y1: y, y2: y, pen: { color: e.stroke!, w: e.width!, dash: e.dash } }); }
      else { const g = lk('plot.grid.line', { cut: true, rate: cut.rate }); shapes.push({ k: 'line', x1: L, x2: R, y1: y, y2: y, pen: { color: g.stroke!, w: g.width!, dash: g.dash } }); }
      // (The goal's name inside its band, under its edge, where the band is tall enough; else its number in the margin, green.)
      const zoneH = l.Y(sc.min) - y;
      if (tgt && zoneH >= 1.25 * f) {
        const tag = (hx: number, v: number, q: (typeof lines)[number]) => {
          const tw = evCw(lineValue(q.k, v, q.d, q.unit, !!c.paper), f * 1.1, true), hy = q.Y(v);
          return [hx - tw - 0.6 * f, hx + tw + 0.6 * f, hy - 1.8 * f, hy - 0.4 * f] as const;
        };
        const name = `Variceal <${fmtN(cut.v)}`;
        const at = goalSpot(L, R, f, y, l.Y(sc.min), lines.map((q) => q.Y(before[q.j]!)), endv ? lines.map((q) => q.Y(endv[q.j]!)) : undefined,
          { w: evCw(name, f), ...(c.paper ? { vx: X(0) } : {}), start: lines.map((q) => tag(X(0), before[q.j]!, q)), end: lines.map((q) => tag(R, (endv || before)[q.j]!, q)) });
        say(at[0], at[2], name, lk('cv.zone.t'), { anchor: at[1] });
      } else if (room(y)) {
        taken.push(y); say(px, y + 0.35 * f, fmtN(cut.v), lk('cv.tc', { tc: cut.rate === 'ok' ? '' : cut.rate }), { anchor });
        // (a cut-off's number in the right margin is in the way of a value drawn right of a head near the edge, as the scale's top and foot are)
        if (!left) boxes.push([R + 6, R + 6 + evCw(fmtN(cut.v), f, true), y - 0.45 * f, y + 0.55 * f]);
      }
    }
    for (const v of [sc.max, sc.min]) {
      const y = l.Y(v);
      if (c.paper && left) boxes.push([L, R, y - 0.5, y + 0.5]);
      if (left) { const g = lk('plot.grid.line', { cut: false }); shapes.push({ k: 'line', x1: L, x2: R, y1: y, y2: y, pen: { color: g.stroke!, w: g.width! } }); }
      if (room(y)) say(px, y + 0.35 * f, fmtN(v), lk('time.grid.text', {}, l.c), { anchor });
      if (room(y)) taken.push(y);
      if (!left) boxes.push([R + 6, R + 6 + evCw(fmtN(v), f), y - 0.45 * f, y + 0.55 * f]);
    }
  });
  // The legend: each line's swatch, name and unit; the lower line's on the left, the upper's on the right (or under it).
  G.keysL.forEach((k, j) => {
    const right = j > 0 && G.oneRow, y = (j && !G.oneRow ? G.rowH : 0) + 0.75 * f, x0 = right ? G.w : 0, kc = tokOf(k.c);
    const kl = lk('time.key.line', {}, kc), kt = lk('time.key.text', {}, kc), ku = lk('time.key.unit');
    shapes.push({ k: 'line', x1: x0 + (right ? -16 : 0), x2: x0 + (right ? 0 : 16), y1: y, y2: y, pen: { color: kl.stroke!, w: kl.width!, cap: kl.cap } });
    if (right) { say(x0 - 22, y + 0.36 * f, k.name, kt, { anchor: 'end' }); say(x0 - 22 - cwReal(k.name, f, true) - cwReal(' ', f), y + 0.36 * f, k.unit, { ...ku, size: f }, { anchor: 'end' }); }
    else { say(x0 + 22, y + 0.36 * f, k.name, kt); say(x0 + 22 + cwReal(k.name, f, true), y + 0.36 * f, ` ${k.unit}`, { ...ku, size: f }); }
  });
  // The clock under the plot, "Before" (only where it fits over its seconds), and the change: a dashed line at 0 with its word.
  const axis = lk('time.axis.line');
  shapes.push({ k: 'line', x1: L, x2: R, y1: B, y2: B, pen: { color: axis.stroke!, w: axis.width! } });
  for (let s = -PRE_S; s <= EVENT_S + 1e-9; s += TICK_S) say(X(s), B + 1.25 * f, s > 0 ? `+${s}` : s < 0 ? `−${-s}` : '0', lk('time.tk'), { anchor: 'middle' });
  say(R + G.half, B + 1.25 * f, 's', lk('plot.ax'), { anchor: 'start', upper: false });   // (seconds: a unit, never capitals: "+20 S", Gastric varices 8, capture 52ef8e63)
  const x0 = X(0), preW = x0 - X(-PRE_S);
  if (evCw('Before', f, true) + 8 <= preW) say((X(-PRE_S) + x0) / 2, T - 0.6 * f, 'Before', lk('ft.t', { meal: false }), { anchor: 'middle' });
  const ev = lk('ft.meal');
  shapes.push({ k: 'line', x1: x0, x2: x0, y1: T - 1.5 * f, y2: B, pen: { color: ev.stroke!, w: ev.width!, dash: ev.dash } });
  say(x0 + 6, T - 0.6 * f, spec.word, lk('ft.t', { meal: true }));
  // (on paper a head's value keeps off the change's upright line: a word on it reads struck through)
  if (c.paper) boxes.push([x0 - 0.5, x0 + 0.5, T - 1.5 * f, B]);
  // The lines up to t s: the flat stretch before the change, each point passed, then the head, its value over it.
  const n = run?.n ?? 0, pts = run?.pts;
  let m = 0;
  while (m < n && pts![3 * m]! < t) m++;
  // (on paper a head's value keeps off every drawn line as well: thin boxes along each line's path, weighed heavier than a word's overlap; tips-complete 5 "8 mmHg", ten-years 22 "58%")
  const lineBoxes: Box4[] = [];
  const heads = lines.map((l) => {
    const b = l.Y(before[l.j]!), P: number[] = [X(-PRE_S), b, X(0), b];
    if (on) for (let q = 0; q < m; q++) P.push(X(pts![3 * q]!), l.Y(pts![3 * q + 1 + l.j]!));
    const v = valAt(run, before, l.j, t), hx = X(on ? t : 0), hy = l.Y(v);
    if (on && t > 0) P.push(hx, hy);
    const ln = lk('plot.line', {}, l.c);
    shapes.push({ k: 'path', pts: P, pen: { color: ln.stroke!, w: ln.width!, cap: ln.cap, join: ln.join } });
    if (c.paper) for (let q = 2; q < P.length; q += 2) {
      const ax = P[q - 2]!, ay = P[q - 1]!, bx = P[q]!, by = P[q + 1]!, steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 4));
      for (let k = 0; k <= steps; k++) { const px = ax + ((bx - ax) * k) / steps, py = ay + ((by - ay) * k) / steps; lineBoxes.push([px - 1.5, px + 1.5, py - 1.5, py + 1.5]); }
    }
    return { l, v, hx, hy };
  });
  // Each head's value stands beside its head (right, else left), else under it, else over it: the first spot clear of every word the graph printed (the event's word,
  // "Before", the margins' numbers, the clock under the plot) and of the values already placed. The upper head is placed first; the lower of two heads close together
  // tries under its head first, so the two values are a line apart whichever head is higher ("33%" ran into "11.3 mmHg" in the notes, 1 Dec; the event's word
  // under "18.6 mmHg" and "17.2 mmHg" over "0.47 index" on a narrow card, encephalopathy plug, 6 Dec).
  const placed: Box4[] = [];
  const hit = (q: Box4, o: Box4) => Math.max(0, Math.min(q[1], o[1]) + 0.15 * f - Math.max(q[0], o[0])) * Math.max(0, Math.min(q[3], o[3]) + 0.1 * f - Math.max(q[2], o[2]));
  const order = heads.map((_, i) => i).sort((p, q) => heads[p]!.hy - heads[q]!.hy);
  const spots: { x: number; y: number; anchor: 'start' | 'end' | 'middle' }[] = [];
  order.forEach((i, k) => {
    const { l, v, hx, hy } = heads[i]!, sz = 1.1 * f, tw = evCw(lineValue(l.k, v, l.d, l.unit, !!c.paper), sz, true);
    // a spot: the value's baseline dy under the head, its left edge at x0 (kept inside the card)
    const spot = (side: 'start' | 'end' | 'middle', dy: number) => {
      const want = side === 'start' ? hx + 0.6 * f : side === 'end' ? hx - 0.6 * f - tw : hx - tw / 2, x0 = Math.max(0, Math.min(w - tw, want)), y = hy + dy;
      return { x: x0, y, anchor: 'start' as const, b: [x0, x0 + tw, y - 0.75 * sz, y + 0.2 * sz] as Box4 };
    };
    const beside = [spot('start', -0.7 * f), spot('end', -0.7 * f)], under = spot('middle', 1.5 * f), over = spot('middle', -1.4 * f);
    const close = k > 0 && Math.abs(hy - heads[order[k - 1]!]!.hy) < 1.4 * f;
    const tries = [...(close ? [under, ...beside] : [...beside, under]), over,
      spot('start', 1.0 * f), spot('end', 1.0 * f), spot('start', -1.9 * f), spot('end', -1.9 * f), spot('middle', 2.6 * f), spot('middle', -2.5 * f),
      ...(c.paper ? [spot('start', 2.2 * f), spot('end', 2.2 * f), spot('start', -3.1 * f), spot('end', -3.1 * f), spot('middle', 3.8 * f), spot('middle', -3.7 * f)] : [])];
    const cost = (c: (typeof tries)[number]) => [...boxes, ...placed].reduce((n, o) => n + hit(c.b, o), 0) + 6 * lineBoxes.reduce((n, o) => n + hit(c.b, o), 0);
    const at = tries.find((c) => cost(c) === 0) ?? tries.reduce((p, q) => (cost(q) < cost(p) ? q : p));
    placed.push(at.b);
    spots[i] = at;
  });
  heads.forEach(({ l, v, hx, hy }, i) => {
    const dot = lk('ft.dot', {}, l.c), vl = lk('ft.v', { off: false }, l.c), at = spots[i]!;
    shapes.push({ k: 'circle', cx: hx, cy: hy, r: Math.max(4, f * 0.42), fill: dot.fill, pen: { color: dot.stroke!, w: dot.width! } });
    const said = lineValue(l.k, v, l.d, l.unit, !!c.paper);
    shapes.push({ k: 'text', x: at.x, y: at.y, s: said, size: vl.size!, weight: vl.weight, color: vl.fill!, anchor: at.anchor, ...(vl.halo ? { halo: vl.halo } : {}) });
  });
  const read = readable(evRead, {
    L, R, T, B, t: on ? t : 0,
    lines: lines.map((l) => ({ k: l.k, name: G.keysL[l.j]!.name, unit: l.unit, d: l.d, color: lk('plot.line', {}, l.c).stroke!, before: before[l.j]!, band: bands[l.j]!, scale: scales[l.j]!,
      run: run && { pts: run.pts, n: run.n, on: run.on }, j: l.j })),
  });
  return { w, h, shapes, read, label: evLabel(spec, before, heads.map((q) => q.v), on, t) };
}
