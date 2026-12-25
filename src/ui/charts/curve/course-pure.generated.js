// @ts-check

import { TILE, RATE } from '../../deck/kit/table-marks.js';
import { lineMeta, cutsOf, fmtTick, placeWord } from './curve-pure.generated.js';
import { measure } from '../measure.ts';
/** @import { CourseTool, Cut, Cand, Obstacles, Seg } from './types.d.ts' */
/** @import { State } from './data.ts' */
const CO_MIN = 12;   // (px on the screen: the smallest the chart's words are drawn)
const BRANCH_C = ['--tr-pv', '--tr-hv'];
const HEAD_C = '--text-2';
const obj = (/** @type {unknown} */ v) => /** @type {Record<string, unknown>} */ (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const str = (/** @type {unknown} */ v, /** @type {string} */ d) => (typeof v === 'string' && v ? v : d);
const int = (/** @type {unknown} */ v, /** @type {number} */ d, /** @type {number} */ lo, /** @type {number} */ hi) =>
  (v != null && v !== '' && Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.round(+v))) : d);
const pick = (/** @type {Record<string, unknown>} */ o, /** @type {string[]} */ ks) => Object.fromEntries(ks.filter((k) => o[k] != null).map((k) => [k, o[k]]));

/** The tool's options, checked: { reading, from, event, wait, after, then: [{ name, params, c }], words }. */
export function courseOf(/** @type {CourseTool | null | undefined} */ t) {
  const reading = typeof t?.reading === 'string' && TILE[t.reading] ? t.reading : 'asc';
  const ev = obj(t?.event), wd = obj(t?.words), m = lineMeta(reading);
  return {
    reading, zones: t?.zones !== false,
    from: pick(obj(t?.from), ['preset', 'presetDays', 'params', 'days', 'ramp']),
    event: pick(ev, ['params', 'action']),
    wait: int(t?.wait, 14, 1, 60), after: int(t?.after, 28, 1, 90),
    then: /** @type {{ name?: string, params?: unknown, c?: unknown }[]} */ ([]).concat(t?.then || []).filter((b) => b && typeof b.name === 'string' && b.name).slice(0, 2)
      .map((b, j) => ({ name: /** @type {string} */ (b.name), params: obj(b.params), c: str(b.c, BRANCH_C[j]) })),
    words: { event: str(wd.event, 'Event'), before: str(wd.before, ''), start: str(wd.start, ''), rise: str(wd.rise, ''), axis: str(wd.axis, 'Days'), label: str(wd.label, `${m.name}, ${m.unit}`),
      title: str(wd.title, `${m.name} over the days`), short: str(wd.short, 'Over the days') },
  };
}

/** The steps for ctx.run from a fresh model: the case before the event, the event, then one model day a step for `wait` days. */
export const headSteps = (/** @type {CourseTool} */ t) => { const c = courseOf(t); return [{ ...c.from }, { ...c.event }, ...Array.from({ length: c.wait }, () => ({ days: 1 }))]; };
/** The steps for ctx.run from the head's last state: each treatment's `after` days, one a step, the second starting again from that state. */
export const tailSteps = (/** @type {CourseTool} */ t) => {
  const c = courseOf(t);
  return c.then.flatMap((b, j) => Array.from({ length: c.after }, (_, i) => (i ? { days: 1 } : { params: b.params, days: 1, ...(j ? { restart: true } : {}) })));
};

/** The series from the two runs' states (shown units), or null: { name, unit, before, head: [[day, value] …day 0 to wait], tails: [{ name, c, pts }] from day
 *  `wait` (the head's last point) to the last day }, wait and days (the last day). */
export function courseSeries(/** @type {CourseTool} */ t, /** @type {State[] | null | undefined} */ head, /** @type {State[] | null | undefined} */ tail) {
  const c = courseOf(t), m = lineMeta(c.reading), total = c.wait + c.after;
  if (!Array.isArray(head) || !Array.isArray(tail) || head.length !== 2 + c.wait || tail.length !== c.then.length * c.after) return null;
  const v = (/** @type {State | undefined} */ s) => (Number.isFinite(s?.fp?.[c.reading]) ? /** @type {number} */ (/** @type {State} */ (s).fp[c.reading]) * m.x : null);
  const before = v(head[0]), days = head.slice(1).map((s, k) => [k, v(s)]);
  const tails = c.then.map((b, j) => ({ name: b.name, c: b.c, pts: [/** @type {number[]} */ (days.at(-1)), ...tail.slice(j * c.after, (j + 1) * c.after).map((s, i) => [c.wait + 1 + i, v(s)])] }));
  if (before == null || days.some((p) => p[1] == null) || tails.some((q) => q.pts.some((p) => p[1] == null))) return null;
  return { name: m.name, unit: m.unit, d: m.d, before, head: /** @type {number[][]} */ (days), tails: /** @type {{ name: string, c: string, pts: number[][] }[]} */ (tails),
    wait: c.wait, days: total };
}

/** A smooth path through points [x, y] (x rising): a cubic through each that never overshoots its neighbours (Fritsch–Carlson, so a flat
 *  stretch stays flat and a fall to zero does not dip under it). With join the path goes on from where one stands (L, not M). */
export function smoothPath(/** @type {number[][]} */ pts, join = false) {
  const n = pts.length, r = (/** @type {number} */ v) => +v.toFixed(1);
  if (n < 2) return n ? `${join ? 'L' : 'M'}${r(pts[0][0])} ${r(pts[0][1])}` : '';
  const dx = /** @type {number[]} */ ([]), m = /** @type {number[]} */ ([]);
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = dx[i] ? (pts[i + 1][1] - pts[i][1]) / dx[i] : 0; }
  const s = [m[0]];
  for (let i = 1; i < n - 1; i++) s[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  s[n - 1] = m[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { s[i] = 0; s[i + 1] = 0; continue; }
    const a = s[i] / m[i], b = s[i + 1] / m[i], k = Math.hypot(a, b);
    if (k > 3) { s[i] = (3 * a / k) * m[i]; s[i + 1] = (3 * b / k) * m[i]; }
  }
  let d = `${join ? 'L' : 'M'}${r(pts[0][0])} ${r(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3, [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    d += `C${r(x0 + h)} ${r(y0 + s[i] * h)} ${r(x1 - h)} ${r(y1 - s[i + 1] * h)} ${r(x1)} ${r(y1)}`;
  }
  return d;
}

// (A bold word's width as Inter draws it (measure(), its own advances), 4% over, so a word placed clear stays clear: laid out before it is drawn.)
export const cw = (/** @type {unknown} */ t, /** @type {number} */ f) => 1.04 * measure(String(t), f, 700);
const xStep = (/** @type {number} */ total) => { let s = 14; while (total / s > 5) s *= 2; return s; };

/** The chart's geometry for a card w × h px in type f px, on the series ser (null until it is there): the scale (the same with or without the
 *  series, so the zones stay put as the lines arrive), the zones, the numbers on the axes, and the plot's edges L, R, T, B. */
export function layout(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ f, /** @type {ReturnType<typeof courseOf>} */ c,
  /** @type {ReturnType<typeof courseSeries> | undefined} */ ser, keyRow = false) {
  const m = lineMeta(c.reading), cuts = c.zones === false ? [] : cutsOf(c.reading), total = c.wait + c.after, lastCut = cuts.at(-1)?.v ?? 1;
  // (The caption's row, then the panel; the x numbers on the row under the plot and the axis's name on a row of its own under them.)
  const keyH = (keyRow ? 3 : 1.5) * f, py = keyH + 0.2 * f, foot = 3.1 * f, T = py, B = Math.max(py + 3 * f, h - foot - 0.2 * f), H = B - T;
  // (The top of the scale: a little over the last cut-off and the values, and high enough that the first dot's name stands over it.)
  const vmax = ser ? Math.max(ser.before, ...ser.head.map((p) => p[1]), ...ser.tails.flatMap((q) => q.pts.map((p) => p[1]))) : 0;
  const top = Math.max(lastCut * 1.28, vmax * 1.2, ser ? ser.before / (1 - Math.min(0.5, 2.1 * f / H)) : 0);
  const Y = (/** @type {number} */ v) => B - H * Math.min(v, top) / top;
  const zones = [{ from: 0, to: cuts[0]?.v ?? top, rate: 'ok', name: '', deep: false },
    ...cuts.map((q, i) => {
      const to = cuts[i + 1]?.v ?? top;
      return { from: q.v, to, rate: q.rate, name: RATE[c.reading]?.((q.v + to) / 2 / m.x, {})?.[1] ?? '', deep: i > 0 && i === cuts.length - 1 && q.rate === cuts[i - 1].rate };
    })];
  // (A number at the baseline and at each cut-off that stands clear of the one under it: not the 0.15 L that starts Grade 1, a hair above zero.)
  const ticks = /** @type {{ v: number, rate: string | null, text: string }[]} */ ([]);
  for (const v of [0, ...cuts.map((q) => q.v)]) {
    if (v >= top) continue;
    const last = ticks.at(-1);
    if (!last || Y(last.v) - Y(v) >= 1.4 * f) ticks.push({ v, rate: v ? /** @type {Cut} */ (cuts.find((q) => q.v === v)).rate : null, text: v ? `${fmtTick(v, m.d)} ${m.unit}` : '0' });
  }
  // (A course told `zones: false` has no bands: the scale is plain round numbers, so no cut-off is drawn on the axis. Reviewer, 24 Nov 2026: the ascites grades are not volumes.)
  if (c.zones === false) {
    ticks.length = 0;
    const raw = top / 4, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((q) => q * mag).find((q) => q >= raw) ?? raw;
    for (let v = 0; v < top - 1e-9; v += st) ticks.push({ v, rate: null, text: v ? `${fmtTick(v, m.d)} ${m.unit}` : '0' });
  }
  // (The strip at the left is the numbers and no more: the zones' names stand on the plot, placeLabels.)
  const Tw = Math.max(...ticks.map((q) => cw(q.text, f)));
  const L = Math.ceil(8 + Tw + 8), R = Math.floor(w - 10);
  const lead = Math.max(2, 0.075 * total), x0 = -lead * 1.6, x1 = total * 1.025, X = (/** @type {number} */ d) => L + (R - L) * (d - x0) / (x1 - x0);
  const step = xStep(total), xt = /** @type {{ d: number, text: string }[]} */ ([]);
  for (let d = 0; d <= total + 1e-9; d += step) xt.push({ d, text: d ? fmtTick(d / 7, 1) : c.words.event });
  // (Numbers that would stand closer than 12 px to the one before it, or on its words, are dropped: the year chart's 10, 5, 0 crowded.)
  for (let i = 1, kept = 0; i < xt.length; i++) {
    const a = xt[kept], b = xt[i], ax = X(a.d), bx = X(b.d), need = Math.max(12, (cw(a.text, f) + cw(b.text, f)) / 2 + 6);
    if (bx - ax < need) xt.splice(i--, 1); else kept = i;
  }
  // (With keyRow the lines' names stand in a row of their own under the caption, a swatch of the line's colour before each: for a card too short or too
  // narrow to put them by the lines' ends, where they would land on the lines.)
  let kx = 0;
  const keys = keyRow && ser ? ser.tails.map((q) => { const k = { x: kx, name: q.name, c: q.c, w: 22 + cw(q.name, f) }; kx += k.w + 14; return k; }) : [];
  return { w, h, f, c, m, top, zones, ticks, Tw, L, R, T, B, H, py, foot, keyH, keyRow, keys, lead, x0, x1, total, xt, X, Y, tickX: L - 6 };
}

/** Where each zone's name stands, on its own band: of the spots tried (the right end level with the band's middle first, then up and down it, then
 *  further in along it, then the left of the plot) the first that lands on nothing. Returns [{ zone, p }] with p null where no spot is clear: that
 *  name is left out. obs is what the words keep clear of ({ segs, boxes, lines }); the names added to its boxes as they are placed. */
export function placeZoneNames(/** @type {ReturnType<typeof layout>} */ G, /** @type {Obstacles & { boxes: number[][] }} */ obs,
  /** @type {number | null} */ wait = null) {
  const { f, L, R, X, Y } = G, out = /** @type {{ zone: (typeof G.zones)[number], p: ReturnType<typeof placeWord> | null }[]} */ ([]);
  for (const z of G.zones.filter((q) => q.name)) {
    const top = Y(z.to), bot = Y(z.from), mid = (top + bot) / 2 + 0.35 * f, inside = [L + 2, top + 1, R - 2, bot - 1];
    const ys = [0, -0.9, 0.9, -1.8, 1.8].map((k) => mid + k * f).filter((y) => y - 0.85 * f - 1 >= top && y + 0.3 * f + 1 <= bot);
    // (A band that holds the word's box but not at the middle's usual spot (the lowest grade when the scale stretches to a tall series: 17 px of the 16 the box needs) takes it
    // as low or as high as the box fits, not left out.)
    const lo = top + 0.85 * f + 1, hi = bot - 0.3 * f - 1;
    if (!ys.length && lo <= hi) ys.push(Math.min(hi, Math.max(lo, mid)));
    const xs = /** @type {Omit<Cand, 'y'>[]} */ ([{ x: R - 0.5 * f, anchor: 'end' }, { x: R - 0.5 * f - 0.3 * (R - L), anchor: 'end' },
      ...(wait == null ? [] : [{ x: X(wait) - 0.5 * f, anchor: 'end' }]), { x: L + 0.5 * f, anchor: 'start' }, { x: X(1.5), anchor: 'start' },
      // (Last, any stretch of the band the lines leave open: the lines through the lowest band can cover every spot above, 16 Nov 2026, the lymph model's re-accumulation.)
      ...[0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82].map((k) => ({ x: L + k * (R - L), anchor: 'start' }))]);
    const p = placeWord(ys.flatMap((y) => xs.map((q) => ({ ...q, y }))), cw(z.name, f), f, { ...obs, inside });
    out.push({ zone: z, p: p && !p.n ? p : null });
    if (p && !p.n) obs.boxes.push(p.box);
  }
  return out;
}

/** Where the words that name the drawing stand, clear of the lines, the dots, the cut-offs and each other: { before, start, rise, tails: [..], zoneNames, vTop } with
 *  each { x, y, anchor, n, box } (n: what it lands on, 0 when it is clear; start and rise, the optional ones, are null when they have no clear spot: the
 *  upright line and its name are then both left out, the lines parting on that day say it). With the
 *  lines' names in a key row (G.keyRow) the tails are left out. */
export function placeLabels(/** @type {ReturnType<typeof layout>} */ G, /** @type {NonNullable<ReturnType<typeof courseSeries>>} */ ser) {
  const { f, c, X, Y, L, R, T, B } = G, r = Math.max(3.5, 0.3 * f);
  const xd = X(-G.lead), yd = Y(ser.before), xw = X(ser.wait), lastCut = G.zones.at(-1)?.from ?? G.top;
  const vTop = Math.min(B - 2 * f, Y(lastCut) + 0.3 * f);   // (the upright line stands up to just under the last cut-off, so the words over it keep the room)
  const headPx = [[xd, yd], [X(0), yd], [X(0), Y(ser.head[0][1])], ...ser.head.slice(1).map(([d, v]) => [X(d), Y(v)])];
  const tailPx = ser.tails.map((q) => q.pts.map(([d, v]) => [X(d), Y(v)]));
  const segs = /** @type {Seg[]} */ ([]);
  for (const pts of [headPx, ...tailPx]) for (let i = 1; i < pts.length; i++) segs.push(Object.assign([...pts[i - 1], ...pts[i]], { w: 2 }));
  const vline = Object.assign([xw, vTop, xw, B], { w: 5 });
  if (c.words.start) segs.push(vline);   // (taken out again if the name finds no clear spot)
  const boxes = [[xd, yd], ...tailPx.map((p) => /** @type {number[]} */ (p.at(-1)))].map(([x, y]) => [x - r - 2, y - r - 2, x + r + 2, y + r + 2]);
  const lines = [...G.ticks.filter((q) => q.v > 0).map((q) => ({ y: Y(q.v), x0: L, x1: R, w: 2 })), { y: B, x0: L, x1: R, w: 3 }];
  const obs = { segs, boxes, lines, inside: [L + 2, T + 1, R - 2, B - 1] };
  const put = (/** @type {string} */ text, /** @type {Cand[]} */ cands, opt = false) => {
    const p = placeWord(cands, cw(text, f), f, obs);
    if (!p || (opt && p.n)) return null;
    obs.boxes.push(p.box);
    return p;
  };
  const tails = G.keyRow ? [] : ser.tails.map((q, j) => {
    const [ex, ey] = /** @type {number[]} */ (tailPx[j].at(-1)), x = ex - 0.9 * f;
    return put(q.name, /** @type {Cand[]} */ ([...[-1.0, -1.5, -2.0, 1.7, 2.2].map((k) => ({ x, y: ey + k * f, anchor: 'end' })),
      ...[-1.0, 1.7, -1.5].map((k) => ({ x: ex - 4 * f, y: ey + k * f, anchor: 'end' }))]));
  });
  const before = c.words.before ? put(c.words.before, [-1.0, -1.3, -1.6, -0.8, -2.0, -2.5, -3.0].flatMap((k) => [0.5, 1.6, 3].map((dx) => ({ x: xd + dx * f, y: yd + k * f, anchor: 'start' })))) : null;
  const start = c.words.start ? put(c.words.start, [1.35, 1.7, 2.1, 2.6].map((k) => ({ x: xw + 0.5 * f, y: Y(lastCut) + k * f, anchor: 'start' })), true) : null;
  const zoneNames = placeZoneNames(G, obs, ser.wait);
  const rise = c.words.rise ? put(c.words.rise, [4.55, 4.3, 4.8, 4.1].flatMap((v) => [1.2, 2.4].map((d) => ({ x: X(d), y: Y(v), anchor: 'start' }))), true) : null;
  return { before, start, rise, tails, zoneNames, vTop };
}

/** The geometry and the words' places for a card w × h px in type f px: the lines named at their ends, or, where a name has no clear spot there, in a key
 *  row under the caption (the plot a row shorter). { G, labels, zoneNames }; labels is null until the series is there. */
export function compose(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ f, /** @type {ReturnType<typeof courseOf>} */ c,
  /** @type {ReturnType<typeof courseSeries> | undefined} */ ser) {
  let G = layout(w, h, f, c, ser), labels = ser ? placeLabels(G, ser) : null;
  if (labels?.tails.some((p) => /** @type {{ n: number }} */ (p).n)) {
    G = layout(w, h, f, c, ser, true); labels = placeLabels(G, /** @type {NonNullable<typeof ser>} */ (ser));
  }
  // (Until the series is there the zones' names stand alone, with only the gridlines to keep clear of.)
  const zoneNames = labels ? labels.zoneNames : placeZoneNames(G, { segs: [], boxes: [], lines: G.ticks.filter((q) => q.v > 0).map((q) => ({ y: G.Y(q.v), x0: G.L, x1: G.R, w: 2 })) });
  return { G, labels, zoneNames };
}

