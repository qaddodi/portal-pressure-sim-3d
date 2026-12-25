// @ts-check
import { tickDecimals, axisNumber } from '../axes.ts';
import { HVPG_CUTS, PPG_CUTS, HVPG_WORDS } from '../../../engine/hales/portal/pressure-cuts.js';
import { BAVENO, BAVENO_AXES, bavenoRects, bavenoHatch } from '../criteria/zones.ts';
import { clamp, numName, tileShown } from './shim.ts';
/** @import { Axis, Zone, PlaneDef, PlaneSpec, Fp, Box, Fr, Seg, PlacedName, Word, ZoneWords } from './model.ts' */

/** @typedef {NonNullable<Zone['when']>} When @typedef {When[number][1]} Op @typedef {'start' | 'middle' | 'end'} Anchor */
/** @typedef {[number, number, number]} Circle @typedef {(v: number) => number} Px */

/** @typedef {{ x: number, y: number }} Xy @typedef {Xy & { name: string, short?: string, was?: Xy | null }} Pt */

// ── Conditions: [key, op, value], all of which must hold ──
const OPS = /** @type {Record<Op, (a: number, b: number) => boolean>} */ ({ '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b });
/** True when every condition holds for the values in f; an unknown key or op fails it, an empty list holds. */
export function holds(/** @type {When | null | undefined} */ when, /** @type {Fp | null | undefined} */ f) {
  if (!when) return true;
  return Array.isArray(when) && when.every((c) => Array.isArray(c) && OPS[c[1]] && Number.isFinite(f?.[c[0]]) && OPS[c[1]](/** @type {number} */ ((/** @type {Fp} */ (f))[c[0]]), c[2]));
}
/** The range [lo, hi] the conditions on one key leave open, within [min, max]. */
export function rangeOf(/** @type {When | undefined} */ when, /** @type {string} */ key, /** @type {number} */ min, /** @type {number} */ max) {
  let lo = min, hi = max;
  for (const c of when || []) if (c[0] === key) { if (c[1][0] === '<') hi = Math.min(hi, c[2]); else lo = Math.max(lo, c[2]); }
  return /** @type {[number, number]} */ ([lo, hi]);
}

// ── The planes a deck can name ──
// CSPH in compensated advanced chronic liver disease, Baveno VIII (as confirmed in guidelines/baveno8-aasld.md): stiffness 15 kPa
// or less with platelets 150 or more rules CSPH out (1.15); 25 kPa or more rules it in (1.16), but not in obese MASLD, where a model's
// probability decides.
// AASLD 2024 uses the same rule-out and rule-in.
// HVPG against PPG: the app's fixed cut-offs (HVPG and PPG over 5; HVPG 10; PPG 5 since 4 Dec 2026, his pick on Circuit 2), the words naming the readings only, not a cause.
// Only 'Both normal' takes a rating colour (both under their amber cut-offs, as the tiles rate them); the zones where one or
// both are raised each take a colour of the pressure ramp instead, since a zone spans readings the tiles rate amber and red alike:
// blue for PPG only, violet for HVPG only, wine for both, so the four zones and their four swatches all differ.
// The four zones stay as they are (Mohammad, 26 Oct: "keep it 4 quadrants; just label the 10/12 line"); the two red lines are named
// on the plot (lineNames). Only the HVPG line is the CSPH definition (Baveno VIII; AASLD 2024 statement 4: HVPG >=10 mmHg). The PPG
// 12 line is not: it is where the portal pressure can bleed, the gradient a TIPS aims under (AASLD 2024: no beta-blocker after
// TIPS under 12 mmHg), so each line is named for its own meaning.
export const PLANES = /** @type {Record<string, PlaneDef>} */ ({
  csph: {
    // (11 Nov 2026, Mohammad: this plane and the guideline card's graph show the same zones, so they look alike: the one geometry, tint, type and axis
    // writing of baveno-zones.js. look: 'guide' draws the zones as the muted non-overlapping tints, no dashed lines, the words in the outlined type;
    // the axes are written as the guideline card writes them, 15 20 25 along the foot, 150K up the left, LSM kPa and PLT (only: the one form).)
    x: { key: 'lsm', min: BAVENO_AXES.x[0], max: BAVENO_AXES.x[1], ticks: BAVENO_AXES.xTicks, name: 'Liver stiffness, kPa', short: 'Stiffness, kPa', abbr: BAVENO_AXES.xName, only: 'abbr' },
    y: { key: 'plt', min: BAVENO_AXES.y[0], max: BAVENO_AXES.y[1], ticks: [BAVENO_AXES.yTick[0]], name: 'Platelets, K/µL', short: 'Platelets', abbr: BAVENO_AXES.yName, only: 'abbr' },
    look: 'guide',
    tickText: { [BAVENO_AXES.yTick[0]]: BAVENO_AXES.yTick[1] },
    // (12 Nov 2026, Mohammad: "the same Baveno chart, the smaller one, just plot on it ... one unified size": the ranges, the proportions and the hatch of the guideline card's graph.)
    rectsOf: bavenoRects,
    hatchOf: bavenoHatch,
    // (Mohammad's three words, 19 Oct: "No CSPH", "CSPH" and "Indeterminate", each on its own zone and no key. at: the middle of
    // the zone's largest open part, the amber L's lower band; edges: its cut-offs only where zones meet.)
    zones: [
      { when: [['lsm', '>=', BAVENO.in]], t: 'CSPH', tone: 'hi', at: [32.5, 225], note: '≥25 kPa (not in obese MASLD)' },
      { when: [['lsm', '<=', BAVENO.out], ['plt', '>=', BAVENO.plt]], t: 'No CSPH', tone: 'ok', at: [7.5, 225], note: '≤15 kPa with platelets ≥150' },
      { t: 'Indeterminate', tone: 'mid', at: [12.5, 75], note: 'A model or spleen stiffness decides' },
    ],
    cuts: { x: [BAVENO.out, BAVENO.in], y: [BAVENO.plt] },
    source: 'Baveno VIII 1.15, 1.16',
    key: 'never',
    edges: true,
  },
  'hvpg-ppg': {
    // (Mohammad 29 Oct: "don't stretch the x axis all the way to like 40"; PPG runs past the highest point on any slide (26.8); HVPG to 24
    // (the farthest is 16.5), so that on a narrow phone plot the Sinusoidal obstruction point leaves room right of it for 'PPG ≥12'
    // on its level line. 29 Oct also took the axes' names off; 2 Nov, slide 11 of Sites: "the axes are not labeled ... tough to know HVPG
    // PPG", so both axes are named again, with their unit, beside the cut-off numbers.)
    x: { key: 'hvpg', min: 0, max: 20, ticks: [HVPG_CUTS.amber, HVPG_CUTS.red], name: 'HVPG (WHVP − FHVP), mmHg', fullFrom: 700, short: 'HVPG, mmHg', abbr: 'HVPG' },
    y: { key: 'ppg', min: 0, max: 28, ticks: [PPG_CUTS.amber], name: 'PPG (PV − IVC), mmHg', fullFrom: 700, short: 'PPG, mmHg', abbr: 'PPG' },
    zones: [
      { when: [['hvpg', '<=', HVPG_CUTS.amber], ['ppg', '<=', PPG_CUTS.amber]], t: 'Both normal', short: 'Both normal', tone: 'ok', note: `HVPG ≤${HVPG_CUTS.amber}, PPG ≤${PPG_CUTS.amber} mmHg` },
      { when: [['hvpg', '<=', HVPG_CUTS.amber]], t: 'PPG raised, HVPG normal', short: 'PPG only', tone: 'ppg', note: 'WHVP misses presinusoidal resistance' },
      { when: [['ppg', '<=', PPG_CUTS.amber]], t: 'HVPG raised, PPG normal', short: 'HVPG only', tone: 'hvpg', note: `HVPG >${HVPG_CUTS.amber}, PPG ≤${PPG_CUTS.amber} mmHg` },
      { t: 'Both raised', short: 'Both raised', tone: 'both', note: `HVPG >${HVPG_CUTS.amber}, PPG >${PPG_CUTS.amber} mmHg` },
    ],
    // (No PPG line at 12: that number is the post-TIPS target only, never a cut-off before a stent (Mohammad's ruling Q11, 3 Dec 2026, over C3 of 27 Nov).)
    cuts: { x: [HVPG_CUTS.amber, HVPG_CUTS.red], y: [PPG_CUTS.amber] },
    // (HVPG 5 and PPG 5 keep their numbers but draw no line: the zone colours already mark them, Mohammad 29 Oct.)
    noLine: { x: [HVPG_CUTS.amber], y: [PPG_CUTS.amber] },
    // (reserveCuts: the cut-offs' numbers are set down before the points' names and the zones' words, so neither the PPG axis's name at the top left nor a name low in the plot (Heart failure) takes the 5 or 10 away: 2 Nov. A name with no room left beside its point then sits a little way off on a thin line.)
    reserveCuts: true,
    // (nameGap: no two names, zone words, line names, axis names or numbers sit closer than this many px (as the text widths are estimated, 0.62 em a letter, a little over what Inter takes: the gaps drawn are 6 px or more): Mohammad's crowded-names ask, 3 Nov. The names' own boxes are kept this much larger against the names after them, the zones' words keep this far from every box, and the numbers' and axis names' boxes (3 px padded already) are widened to it.)
    nameGap: 4,
    // (The two lines that carry a meaning of their own, named on the plot beside the line: { x|y: { value: words } }.)
    lineNames: { x: { [HVPG_CUTS.red]: `${HVPG_WORDS.danger[0]} ≥${HVPG_CUTS.red}` } },
    source: '',
    // (17 Nov 2026, Mohammad: "no need to mention both raised, PPG only etc. on the chart itself, you have a legend already ... the chart doesn't need to be that tall ...
    // why extend it so far out? HVPG 20 maybe ... it needs to be elegant. Everywhere." noWords: the four zones are only their tints; the legend (the key under the
    // plot, or beside it on a wide screen) names them. The HVPG axis stops at 20 (the highest on any slide is 16.5); the PPG axis keeps 28, the acute clot's 27.3
    // being a reading the plot must not clamp. compact: the plot is wide and low, visual-plane CSS .pze-short.)
    noWords: true,
    compact: true,
    // (18 Nov 2026, Mohammad: "we're extending it far more than we need on the x direction". A summary fits both axes to its points, fitAxis, so no
    // slide leaves half its plot empty; x 20 and y 28 are the most it may grow to, where a slide's points (Sites: PPG 26.8) reach that far.)
    fit: true,
  },
});
PLANES['flow-ppg'] = {
  // (Ohm's law, C1 of docs/recommendations/new-features-recs.md: portal flow across, the PPG up, lines of equal resistance from the origin. A
  // beta-blocker slides a patient down their line; carvedilol drops them to a lower one; a meal moves them right; a TIPS takes them near the floor.
  // No zones: it is a scatter with axes. The PPG 12 line is the bleed-risk cut-off the other planes name.)
  x: { key: 'pvFlow', min: 0, max: 2, ticks: [0, 0.5, 1, 1.5, 2], name: 'Portal flow, L/min', short: 'Flow, L/min', abbr: 'Flow' },
  y: { key: 'ppg', min: 0, max: 20, ticks: [0, 5, 10, 15, 20], name: 'PPG (PV − IVC), mmHg', short: 'PPG, mmHg', abbr: 'PPG' },
  zones: [],
  // (no PPG 12 line: ruling Q11, 3 Dec 2026, the post-TIPS target only)
  cuts: {},
  lineNames: {},
  iso: { rays: [4, 8, 16, 32] },
  nameGap: 4,
  source: 'Each line is one resistance, PPG ÷ flow, in mmHg per L/min.',
  key: 'never',
};
/** A slide's plane: a named one, or the deck's own, filled from the named one it starts from (base). */
export function planeOf(/** @type {PlaneSpec | null | undefined} */ p) {
  if (typeof p === 'string') return PLANES[p] || null;
  if (!p || typeof p !== 'object') return null;
  const b = PLANES[/** @type {string} */ (p.base)] || PLANES[/** @type {string} */ (p.zones)] || null;   // (zones: 'csph' as the plan writes it, with x and y keys of its own)
  /** @type {(a: Axis | string | undefined, d: Axis | undefined) => Partial<Axis>} */
  const ax = (a, d) => (typeof a === 'string' ? { ...(d?.key === a ? d : {}), key: a, name: d?.key === a ? d.name : numName(a) || a, min: d?.key === a ? d.min : 0, max: d?.key === a ? d.max : 30 } : { ...d, ...a });
  const pl = /** @type {PlaneDef} */ ({ ...b, ...p, x: ax(p.x ?? b?.x, b?.x), y: ax(p.y ?? b?.y, b?.y) });
  if (!Array.isArray(pl.zones)) pl.zones = b?.zones || [];
  if (!pl.x?.key || !pl.y?.key || !(pl.x.max > (pl.x.min ?? 0)) || !(pl.y.max > (pl.y.min ?? 0))) return null;
  return pl;
}
/** An axis cut to the readings on it: the highest reading with `room` to spare (a quarter more), at least 30% past the highest cut-off line (the line's name
 *  and its number stand there), up to the next `step`, never past the axis's declared max (the most a slide may need) nor under one step.
 *  No reading: the axis as declared. 18 Nov 2026, Mohammad: "we're extending it far more than we need on the x direction". */
export function fitAxis(/** @type {Axis} */ a, /** @type {ReadonlyArray<number | null | undefined> | null | undefined} */ vals,
  /** @type {number[]} */ cuts = [], { room = 1.25, step = 2 } = {}) {
  const v = /** @type {number[]} */ ((vals || []).filter(Number.isFinite));
  if (!v.length) return a;
  const lo = a.min ?? 0, need = Math.max(Math.max(...v) * room, ...(cuts || []).map((c) => c * 1.3));
  const max = clamp(Math.ceil(need / step) * step, lo + step, a.max);
  return max === a.max ? a : { ...a, max };
}
/** A plane with fit: true, its axes fitted to the points shown (and the rings they started from); any other plane, or no points, as it is.
 *  The same plane back when nothing changes, so a redraw keeps its identity. */
export function fitPlane(/** @type {PlaneDef} */ pl, /** @type {ReadonlyArray<{ f?: Fp | null, from?: Fp | null }> | null | undefined} */ points) {
  if (!pl.fit || !points?.length) return pl;
  const col = (/** @type {string} */ k) => points.flatMap((p) => [p.f?.[k], p.from?.[k]]);
  const x = fitAxis(pl.x, col(pl.x.key), pl.cuts?.x), y = fitAxis(pl.y, col(pl.y.key), pl.cuts?.y);
  return x === pl.x && y === pl.y ? pl : { ...pl, x, y };
}
/** The zone the values in f fall in (the first whose conditions hold), or null. */
export const zoneOf = (/** @type {PlaneDef} */ pl, /** @type {Fp} */ f) => pl.zones.find((z) => holds(z.when, f)) || null;
/** The keys a plane reads off a reading: its two axes and whatever its zones and boxes test. */
const KEYS_OF = /** @type {WeakMap<PlaneDef, string[]>} */ (new WeakMap());   // (a plane's keys, listed once for the plane: it is asked for on every reading it is given)
export const readKeys = (/** @type {PlaneDef} */ pl) => {
  let ks = KEYS_OF.get(pl);
  if (!ks) KEYS_OF.set(pl, (ks = [...new Set([pl.x.key, pl.y.key, ...[...pl.zones, ...(pl.boxes || [])].flatMap((z) => (Array.isArray(z.when) ? z.when.map((c) => c?.[0]) : []))])]));   // alloc-rare: once per plane, then kept
  return ks;
};
// One reading's value as the tiles print it (shownReading's rule for one key, with no copy of the reading).
const shownVal = (/** @type {Fp} */ f, /** @type {string} */ k) => { const v = f[k]; return Number.isFinite(v) ? tileShown(k, /** @type {number} */ (v)) : v; };
/** A reading as the tiles print it (table-marks tileShown: each tile's own decimals): the data card's dot, its zone and the words
 *  under the plot all read these, so the chart never puts the case anywhere but the numbers the tiles show. */
export function shownReading(/** @type {PlaneDef} */ pl, /** @type {Fp} */ f) {
  if (!f) return f;
  const out = /** @type {Record<string, number | null | undefined>} */ ({ ...f });   // alloc-rare: a reading pinned (150 ms at the most) or a plot drawn, never per frame
  for (const k of readKeys(pl)) if (Number.isFinite(f[k])) out[k] = tileShown(k, /** @type {number} */ (f[k]));
  return out;
}

// ── Layout ──
/** The plot's frame in the element's pixels: the whole element but PAD px all round (the plot is one rounded shape the card's full
 *  width, his G2 look, 27 Oct: its numbers and the axes' names stand on it, plotNumbers, and its zones are drawn out to the
 *  element's edge). Everything that decides a place keeps inside this frame. */
export const PAD = 6;
export function frame(/** @type {number} */ W, /** @type {number} */ H) {
  return { L: PAD, R: W - PAD, T: PAD, B: H - PAD };
}
/** A zone's or a line's end that stops at the frame goes on to the element's edge (the plot's shape reaches it): { x1, y1, x2, y2 } → the same, drawn. */
/** @template {Seg} S */
export function bleed(/** @type {S} */ seg, /** @type {Fr} */ fr, /** @type {number} */ W, /** @type {number} */ H) {
  const ex = (/** @type {number} */ v) => (Math.abs(v - fr.L) < 0.5 ? 0 : Math.abs(v - fr.R) < 0.5 ? W : v),
    ey = (/** @type {number} */ v) => (Math.abs(v - fr.T) < 0.5 ? 0 : Math.abs(v - fr.B) < 0.5 ? H : v);
  return { ...seg, x1: ex(seg.x1), x2: ex(seg.x2), y1: ey(seg.y1), y2: ey(seg.y2) };
}
/** A box [x0, y0, x1, y1] grown by g px on every side (g of 0 or less: the same box). */
export const widen = (/** @type {Box} */ b, /** @type {number} */ g) => (g > 0 ? /** @type {Box} */ ([b[0] - g, b[1] - g, b[2] + g, b[3] + g]) : b);
export const est = (/** @type {string | number} */ t, /** @type {number} */ px, w = 0.6) => String(t).length * px * w;   // (a run's width: Inter averages about 0.6 em a character)
export const scaler = (/** @type {PlaneDef} */ pl, /** @type {Fr} */ fr) => ({
  X: (/** @type {number} */ v) => fr.L + (fr.R - fr.L) * (clamp(v, pl.x.min ?? 0, pl.x.max) - (pl.x.min ?? 0)) / (pl.x.max - (pl.x.min ?? 0)),
  Y: (/** @type {number} */ v) => fr.B - (fr.B - fr.T) * (clamp(v, pl.y.min ?? 0, pl.y.max) - (pl.y.min ?? 0)) / (pl.y.max - (pl.y.min ?? 0)),
});
/** The numbers and the axes' names written on the plot itself (his G2 look, 27 Oct, the first-visit graph): the x numbers along its foot,
 *  the y numbers down its left, the x axis's name at the foot's right end and the y axis's at the top's left, each box padded 3 px.
 *  keepOff: boxes that stand before all of them (the points and the ways from where they started; with part: 'ticks', also the names
 *  and words laid out), so a number never sits on a point or a word. part: 'all' (the card: the cut-offs' numbers, then the names, then the
 *  rest, each left out where it would touch one standing before it; a name in the longest of the axis's name, short name and abbreviation
 *  that clears the cut-offs' numbers, the shortest where none does, never left out), 'names' (the two names alone, for a summary whose
 *  points' names and zones' words are laid out round them) or 'ticks' (the numbers alone, in what room that leaves).
 *  The y axis's own bottom number is left out: the x axis's first one is the origin.
 *  [{ text, x, y, anchor, cls, box }], y the baseline, cls 'pze-ax' (a name), 'pze-t' or 'pze-t on' (a number; on: a cut-off's). */
export function plotNumbers(/** @type {PlaneDef} */ pl, /** @type {Fr} */ fr, /** @type {Px} */ X, /** @type {Px} */ Y, /** @type {number} */ fs,
  /** @type {Box[]} */ keepOff = [], /** @type {'all' | 'names' | 'ticks'} */ part = 'all') {
  const W = fr.R + PAD, H = fr.B + PAD, out = /** @type {Word[]} */ ([]), taken = [...keepOff];
  const hit = (/** @type {Box} */ b, /** @type {Box} */ o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1];
  /** @type {(text: string, x: number, y: number, anchor: Anchor) => Box} */
  const boxOf = (text, x, y, anchor) => { const w = est(text, fs, 0.62), x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2; return [x0 - 3, y - fs * 0.8 - 3, x0 + w + 3, y + fs * 0.25 + 3]; };
  const put = (/** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {Anchor} */ anchor,
    /** @type {string} */ cls, must = false) => {
    const box = boxOf(text, x, y, anchor);
    if (!must && taken.some((o) => hit(box, o))) return false;
    taken.push(box);
    out.push({ text, x, y, anchor, cls, box });
    return true;
  };
  const foot = H - PAD - fs * 0.25 - 3, cut = (/** @type {'x' | 'y'} */ a, /** @type {number} */ v) => (pl.cuts?.[a] || []).includes(v),
    ticks = /** @type {[boolean, string, number, number, Anchor][]} */ ([]);
  const tx = (/** @type {number} */ v) => pl.tickText?.[v] ?? String(v);   // (a number's own writing: 150 as 150K)
  for (const v of pl.x.ticks || [pl.x.min ?? 0, pl.x.max]) {
    const x = X(v), w = est(tx(v), fs, 0.62), left = x - w / 2 < PAD + 2, right = x + w / 2 > W - PAD - 2;
    ticks.push([cut('x', v), tx(v), left ? PAD + 3 : right ? W - PAD - 3 : x, foot, left ? 'start' : right ? 'end' : 'middle']);
  }
  for (const v of (pl.y.ticks || [pl.y.min ?? 0, pl.y.max]).filter((t) => t > (pl.y.min ?? 0))) ticks.push([cut('y', v), tx(v), PAD + 3, Math.max(cut('y', v) && part === 'all' ? Y(v) - fs * 0.25 - 3 : Y(v) + fs * 0.35, PAD + 3 + fs * 0.8), 'start']);   // (a cut-off's number in the card stands just over its line, never on it)
  ticks.sort((a, b) => /** @type {number} */ (/** @type {unknown} */ (b[0])) - /** @type {number} */ (/** @type {unknown} */ (a[0])));
  const marks = ticks.filter((t) => t[0]), rest = ticks.filter((t) => !t[0]);
  // (A cut-off's number stands at the foot of its line, level with the others; where a point lies low in the plot, just beside it, the room under and beside that point is the name's,
  // so the number takes the line's other end, the top row, if that is free. 16 Nov 2026: Heart failure's dot in the iPhone's lower left corner, a few tenths of a mmHg off, had its name
  // sent 110 px out on a line, the corner held by the "5" of the HVPG cut-off. A point's box is the small one in keepOff (the names laid out later are wider), so both asks agree.)
  const lowDot = (/** @type {number} */ x) =>
    keepOff.some((o) => o[2] - o[0] <= 26 && o[3] - o[1] <= 26 && o[3] > foot - fs * 1.2 && x > (o[0] + o[2]) / 2 - 2 && x - (o[0] + o[2]) / 2 < 9 * fs);
  // (the top row's room nearest the line: its own place if free, else slid along the row, to the right, a character at a time, up to 3 characters' widths)
  const onTop = (/** @type {string} */ text, /** @type {number} */ x) => {
    for (let d = 0; d <= 5 * fs; d += fs * 0.5) if (put(text, x + d, PAD + 3 + fs * 0.8, 'middle', 'pze-t on')) return true; return false;
  };
  if (part !== 'names') for (const [, text, x, y, anchor] of marks) {
    if (anchor === 'middle' && y === foot && lowDot(x) && onTop(text, x)) continue;
    put(text, x, y, anchor, 'pze-t on');
  }
  // (A name in the longest form that touches nothing standing; the shortest where every form does.)
  const name = (/** @type {Axis} */ a, /** @type {number} */ x, /** @type {number} */ y, /** @type {Anchor} */ anchor,
    /** @type {number} */ room, /** @type {[number, number]} */ slide) => {
    // (fullFrom: the full name only on a plot this wide)
    const forms = /** @type {string[]} */ ([...new Set(a.only ? [a[/** @type {'name' | 'short' | 'abbr'} */ (a.only)]]
      : [/** @type {number} */ (a.fullFrom) > W ? null : a.name, a.short, a.abbr, a.key].filter(Boolean))]).filter((t) => est(t, fs, 0.62) <= room);
    const ok = forms.find((t) => !taken.some((o) => hit(boxOf(t, x, y, anchor), o)));
    if (!ok && slide) {
      // (every form touches a point or a number where it stands: the name slides along its axis, a line at a time,
      //  to the first clear place, so a patient's dot never sits on the axis's name)
      for (let k = 1; k <= 6; k++) {
        const at = forms.find((t) => !taken.some((o) => hit(boxOf(t, x + slide[0] * k, y + slide[1] * k, anchor), o)));
        if (at) { put(at, x + slide[0] * k, y + slide[1] * k, anchor, 'pze-ax', true); return; }
      }
    }
    put(ok ?? forms.at(-1) ?? a.abbr ?? a.key, x, y, anchor, 'pze-ax', true);
  };
  // (axisNames: false leaves the names off a plane drawn only to show the zones' shape.)
  if (part !== 'ticks' && pl.axisNames !== false) {
    name(pl.x, W - PAD - 3, foot, 'end', W * 0.6, [-fs * 1.2, 0]);
    name(pl.y, PAD + 3, PAD + 3 + fs * 0.8, 'start', W * 0.6, [0, fs * 1.2]);
  }
  if (part !== 'names') for (const [, text, x, y, anchor] of rest) put(text, x, y, anchor, 'pze-t');
  return out;
}
/** The cut-offs' numbers of a plane that sets them down first (pl.reserveCuts): their boxes, for the points' names and the zones' words to keep clear of.
 *  keepOff: what the numbers keep clear of (the points, the axes' names). [] for any other plane. */
export function cutNumbers(/** @type {PlaneDef} */ pl, /** @type {Fr} */ fr, /** @type {Px} */ X, /** @type {Px} */ Y, /** @type {number} */ fs,
  /** @type {Box[]} */ keepOff = []) {
  return pl.reserveCuts ? plotNumbers(pl, fr, X, Y, fs, keepOff, 'ticks').filter((n) => n.cls.includes('on')).map((n) => n.box) : [];
}
/** A plane with no zones is a scatter (the wedge against the portal pressure): it has no coloured shape whose edge could stand for an
 *  axis, so it draws its own (axesFrame, axesMarks). `axes: true` or `false` on a plane overrides this. A plane with zones keeps the
 *  G2 look, the shape's edge as its axis and the numbers written on it. */
export const hasAxes = (/** @type {PlaneDef} */ pl) => pl.axes ?? !(pl.zones || []).length;
export const AX_TICK = 5, AX_GAP = 4;   // (a tick's length outward from the axis, and the clear gap between a tick and its number)
const ticksOf = (/** @type {Axis} */ a) => a.ticks || [a.min ?? 0, a.max];
/** The plot area of a plane with axes, in the element's pixels: inside the panel, with a column for the y numbers on its left (the widest
 *  number, a gap and the tick), a row above for the y axis's name, and under it a row for the x numbers and one for the x axis's name,
 *  each on its own so no number is ever left out for a name. The last x number is centred on the plot's right edge, so the right
 *  margin keeps half of it (6 px from the panel's edge: it stands in the foot row, clear of the rounded corner). */
export function axesFrame(/** @type {PlaneDef} */ pl, /** @type {number} */ W, /** @type {number} */ H, /** @type {number} */ fs) {
  const yd = tickDecimals(ticksOf(pl.y)), xd = tickDecimals(ticksOf(pl.x));
  const yw = Math.max(...ticksOf(pl.y).map((v) => est(axisNumber(v, yd), fs, 0.62))), xw = Math.max(...ticksOf(pl.x).map((v) => est(axisNumber(v, xd), fs, 0.62)));
  const nameBase = H - PAD - 3 - fs * 0.25, numBase = nameBase - fs * 1.3;
  return {
    L: PAD + 3 + yw + AX_TICK + AX_GAP + 2, R: W - PAD - xw / 2,
    T: PAD + 3 + fs * 1.45 + AX_GAP + 3, B: numBase - fs * 0.72 - AX_TICK - AX_GAP,
    numBase, nameBase,
  };
}
/** What a plane with axes draws round its plot area fr: its hairline gridlines (one at each number but the first, which is the axis), the
 *  two axis lines, a short tick outside the axis at each number, the numbers (the origin's one 0 shared, left of the x numbers' row
 *  and under the y numbers' column), and the two names (x centred under the numbers, y at the panel's top left, each in the longest of
 *  its name, short name and abbreviation that fits the panel). Lines are { x1, y1, x2, y2 }; words are as plotNumbers': { text, x,
 *  y, anchor, cls, box }, y the baseline. */
export function axesMarks(/** @type {PlaneDef} */ pl, /** @type {Fr} */ fr, /** @type {Px} */ X, /** @type {Px} */ Y, /** @type {number} */ fs,
  /** @type {number} */ W) {
  const x0 = pl.x.min ?? 0, y0 = pl.y.min ?? 0, xt = ticksOf(pl.x), yt = ticksOf(pl.y);
  // (each axis's numbers share one count of decimals: axes.ts tickDecimals)
  const grid = /** @type {Seg[]} */ ([]), ticks = /** @type {Seg[]} */ ([]), nums = /** @type {Word[]} */ ([]), xd = tickDecimals(xt), yd = tickDecimals(yt);
  /** @type {(text: string, x: number, y: number, anchor: Anchor) => Box} */
  const boxOf = (text, x, y, anchor) => { const w = est(text, fs, 0.62), l = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2; return [l, y - fs * 0.8, l + w, y + fs * 0.25]; };
  const put = (/** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {Anchor} */ anchor,
    /** @type {string} */ cls) => nums.push({ text, x, y, anchor, cls, box: boxOf(text, x, y, anchor) });
  const shared = xt.includes(x0) && yt.includes(y0) && String(x0) === String(y0);
  for (const v of xt) {
    ticks.push({ x1: X(v), y1: fr.B, x2: X(v), y2: fr.B + AX_TICK });
    if (v > x0) grid.push({ x1: X(v), y1: fr.T, x2: X(v), y2: fr.B });
    if (!(shared && v === x0)) put(axisNumber(v, xd), X(v), /** @type {number} */ (fr.numBase), 'middle', 'pze-t');
  }
  for (const v of yt) {
    ticks.push({ x1: fr.L - AX_TICK, y1: Y(v), x2: fr.L, y2: Y(v) });
    if (v > y0) { grid.push({ x1: fr.L, y1: Y(v), x2: fr.R, y2: Y(v) }); put(axisNumber(v, yd), fr.L - AX_TICK - AX_GAP, Y(v) + fs * 0.35, 'end', 'pze-t'); }
    else if (!shared) put(axisNumber(v, yd), fr.L - AX_TICK - AX_GAP, Y(v) + fs * 0.35, 'end', 'pze-t');
  }
  // (One 0 for the origin, outside both axes: left of the x numbers and under the y numbers; it is written to the fewer decimals, a lone 0 being the origin of a whole axis too.)
  if (shared) put(axisNumber(x0, Math.min(xd, yd)), fr.L - AX_TICK - AX_GAP, /** @type {number} */ (fr.numBase), 'end', 'pze-t');
  const room = W - 2 * (PAD + 3), form = (/** @type {Axis} */ a) => {
    const forms = /** @type {string[]} */ ([...new Set([a.name, a.short, a.abbr, a.key].filter(Boolean))]);
    return /** @type {string} */ (forms.find((t) => est(t, fs, 0.62) <= room) ?? forms.at(-1));
  };
  const xn = form(pl.x), yn = form(pl.y), xw = est(xn, fs, 0.62);
  const names = /** @type {Word[]} */ ([]);
  if (pl.axisNames !== false) {
    const cx = Math.min(Math.max((fr.L + fr.R) / 2, PAD + 3 + xw / 2), W - PAD - 3 - xw / 2);
    names.push({ text: xn, x: cx, y: /** @type {number} */ (fr.nameBase), anchor: 'middle', cls: 'pze-ax',
      box: boxOf(xn, cx, /** @type {number} */ (fr.nameBase), 'middle') });
    names.push({ text: yn, x: PAD + 3, y: PAD + 3 + fs * 0.8, anchor: 'start', cls: 'pze-ax', box: boxOf(yn, PAD + 3, PAD + 3 + fs * 0.8, 'start') });
  }
  return { grid, axes: [{ x1: fr.L, y1: fr.T, x2: fr.L, y2: fr.B }, { x1: fr.L, y1: fr.B, x2: fr.R, y2: fr.B }], ticks, nums, names };
}
/** Words that fit a width at a size: one line, else broken at spaces (or after a dash, as in Budd–Chiari) into as few lines as
 *  fit, else null (never cut short). */
export function fitWords(/** @type {string} */ t, /** @type {number} */ w, /** @type {number} */ fs, maxLines = 3) {
  if (est(t, fs) <= w) return [t];
  const words = String(t).split(' ').flatMap((wd, i) => wd.split(/(?<=[–-])(?=.)/).map((part, j) => [part, i && !j ? ' ' : ''])),
    lines = /** @type {string[]} */ ([]);
  let cur = '';
  for (const [wd, sep] of words) {
    const next = cur ? `${cur}${sep}${wd}` : wd;
    if (est(next, fs) <= w) cur = next;
    else { if (!cur || est(wd, fs) > w) return null; lines.push(cur); cur = wd; }
  }
  if (cur) lines.push(cur);
  return lines.length <= maxLines ? lines : null;
}
/** True when the segment from (x0, y0) to (x1, y1) passes through the box [x0, y0, x1, y1] (checked every 2 px). */
export function crosses(/** @type {number} */ ax, /** @type {number} */ ay, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number[]} */ o) {
  // (A segment whose own box does not reach the box passes nowhere through it: no step is taken. The margin keeps the sampled points' rounding out of the question.)
  if (Math.max(ax, bx) < o[0] - 1e-6 || Math.min(ax, bx) > o[2] + 1e-6 || Math.max(ay, by) < o[1] - 1e-6 || Math.min(ay, by) > o[3] + 1e-6) return false;
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2));
  for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; if (x > o[0] && x < o[2] && y > o[1] && y < o[3]) return true; }
  return false;
}
/** The cut-off lines in px, { x1, y1, x2, y2 }: across the whole plot, or with edges: true only where two zones meet, so a zone
 *  reads as one shape (the CSPH plane's amber L, Mohammad 19 Oct: one "Indeterminate" zone, its words with room). */
export function cutSegs(/** @type {PlaneDef} */ pl, /** @type {Px} */ X, /** @type {Px} */ Y, /** @type {Fr} */ fr, drawn = false) {
  // (drawn: only the lines the plane shows; words still keep to their own side of the others, the zone colours' edges.)
  const shown = (/** @type {'x' | 'y'} */ a, /** @type {number} */ c) => !drawn || !pl.noLine?.[a]?.includes(c);
  const out = /** @type {Seg[]} */ ([]), x0 = pl.x.min ?? 0, y0 = pl.y.min ?? 0;
  const seg = (/** @type {string} */ along, /** @type {number} */ lo, /** @type {number} */ hi,
    /** @type {(t: number) => boolean} */ differ, /** @type {(a: number, b: number) => Seg} */ mk) => {
    // (Sampled at 1/400 of the axis: a run of samples where the zones either side differ is one segment.)
    const n = 400, st = (hi - lo) / n;
    let from = /** @type {number | null} */ (null);
    for (let i = 0; i <= n; i++) {
      const t = lo + i * st, d = i < n && differ(t + st / 2);
      if (d && from == null) from = t;
      if (!d && from != null) { out.push(mk(from, t)); from = null; }
    }
  };
  for (const v of (pl.cuts?.x || []).filter((c) => shown('x', c))) {
    if (!pl.edges) { out.push({ x1: X(v), x2: X(v), y1: fr.T, y2: fr.B }); continue; }
    const e = (pl.x.max - x0) / 1000;
    seg('y', y0, pl.y.max, (y) => zoneOf(pl, { [pl.x.key]: v - e, [pl.y.key]: y }) !== zoneOf(pl, { [pl.x.key]: v + e, [pl.y.key]: y }), (a, b) => ({ x1: X(v), x2: X(v), y1: Y(a), y2: Y(b) }));
  }
  for (const v of (pl.cuts?.y || []).filter((c) => shown('y', c))) {
    if (!pl.edges) { out.push({ x1: fr.L, x2: fr.R, y1: Y(v), y2: Y(v) }); continue; }
    const e = (pl.y.max - y0) / 1000;
    seg('x', x0, pl.x.max, (x) => zoneOf(pl, { [pl.x.key]: x, [pl.y.key]: v - e }) !== zoneOf(pl, { [pl.x.key]: x, [pl.y.key]: v + e }), (a, b) => ({ x1: X(a), x2: X(b), y1: Y(v), y2: Y(v) }));
  }
  return out;
}
/** The plane's diagonal, where the two readings are equal: its segment in px, the boxes words keep clear of along it (every 6 px,
 *  4 px either side), and its name over its upper end, or null without diag (or where the axes share no range). */
export function diagOf(/** @type {PlaneDef} */ pl, /** @type {Px} */ X, /** @type {Px} */ Y, fs = 13) {
  if (!pl.diag) return null;
  const lo = Math.max(pl.x.min ?? 0, pl.y.min ?? 0), hi = Math.min(pl.x.max, pl.y.max);
  if (!(hi > lo)) return null;
  const seg = { x1: X(lo), y1: Y(lo), x2: X(hi), y2: Y(hi) }, n = Math.max(1, Math.ceil(Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1) / 6)),
    boxes = /** @type {Box[]} */ ([]);
  for (let i = 0; i <= n; i++) { const x = seg.x1 + (seg.x2 - seg.x1) * i / n, y = seg.y1 + (seg.y2 - seg.y1) * i / n; boxes.push([x - 4, y - 4, x + 4, y + 4]); }
  const text = typeof pl.diag === 'object' && pl.diag.label ? String(pl.diag.label) : '';
  // (Over the line, left of a point near its top: on the side where the wedge would read above the portal pressure, which no patient does.)
  const at = { x: seg.x1 + (seg.x2 - seg.x1) * 0.9, y: seg.y1 + (seg.y2 - seg.y1) * 0.9 }, w = est(text, fs);
  const lift = pl.axes === false || !hasAxes(pl) ? 6 : 9;   // (a scatter's line is drawn over gridlines: its name stands a little higher off it, so a flat line never runs under the words)
  const label = /** @type {IsoLabel | null} */ (text
    ? { text, x: at.x - 6, y: at.y - lift, anchor: 'end', box: [at.x - 6 - w - 2, at.y - lift - fs, at.x - 4, at.y - lift + 4] } : null);
  if (label) boxes.push(label.box);
  return { seg, boxes, label };
}
/** @typedef {{ text: string, x: number, y: number, anchor: 'start' | 'end', box: Box }} IsoLabel */
/** The rays alone, with no names: [{ r, seg, atTop }], their thin boxes, and each ray's own boxes. null as isoOf. */
export function isoRays(/** @type {PlaneDef} */ pl, /** @type {Px} */ X, /** @type {Px} */ Y) {
  const iso = pl.iso;
  const rays = (Array.isArray(iso) ? iso : iso?.rays || []).filter((r) => Number.isFinite(r) && r > 0);
  if (!rays.length || (pl.x.min ?? 0) !== 0 || (pl.y.min ?? 0) !== 0) return null;
  /** @typedef {{ r: number, seg: Seg, atTop: boolean, label: IsoLabel | null }} IsoLine @type {IsoLine[]} */
  const lines = [];
  const rayBoxes = /** @type {Box[]} */ ([]), own = /** @type {Box[][]} */ ([]);
  for (const r of [...rays].sort((a, b) => a - b)) {
    const xe = Math.min(pl.x.max, pl.y.max / r), ye = r * xe, atTop = pl.y.max / r < pl.x.max;
    const seg = { x1: X(0), y1: Y(0), x2: X(xe), y2: Y(ye) }, n = Math.max(1, Math.ceil(Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1) / 8)),
      mine = /** @type {Box[]} */ ([]);
    for (let i = 1; i <= n; i++) { const x = seg.x1 + (seg.x2 - seg.x1) * i / n, y = seg.y1 + (seg.y2 - seg.y1) * i / n; mine.push([x - 3, y - 3, x + 3, y + 3]); }
    rayBoxes.push(...mine); own.push(mine);
    lines.push({ r, seg, atTop, label: null });
  }
  return { lines, rayBoxes, own };
}
/** The plane's lines of equal resistance (pl.iso: rays in y per x, or { rays }), each a ray from the origin, y = R x, clipped to the plot:
 *  its segment in px, its name ("R = 10") at its far end (over the line where it ends at the right edge, under the top edge and
 *  right of the line where it ends there), and the thin boxes words keep clear of (every 8 px, 3 px either side, and each name's own box).
 *  The names are placed one ray at a time, the steepest first (where the rays crowd at the top edge), each at the first place that clears the names
 *  already put down, every ray's line and the boxes in avoid (the points): at the end of its ray, else further in along it on either side, in full ("R = 20")
 *  and, where the full one finds no room, as its number alone ("20", the card's caption names the resistance and its unit). So no two names touch and none sits under a dot or a line, at any width
 *  (play-test 16 Nov 2026, B22: R = 40, 30 and 20 ran into each other on a phone, and R = 5 stood under a dot).
 *  null without iso, or where the axes do not both start at 0. [{ r, seg, label: { text, x, y, anchor, box } }] and boxes. */
export function isoOf(/** @type {PlaneDef} */ pl, /** @type {Px} */ X, /** @type {Px} */ Y, /** @type {Fr} */ fr, fs = 13,
  /** @type {Box[]} */ avoid = []) {
  const rs = isoRays(pl, X, Y);
  if (!rs) return null;
  const { lines, rayBoxes, own } = rs;
  const hit = (/** @type {Box} */ b, /** @type {Box} */ o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1];
  const taken = /** @type {Box[]} */ ([]), inside = (/** @type {Box} */ b) => b[0] >= fr.L && b[2] <= fr.R + 6 && b[1] >= Math.min(fr.T, 0) && b[3] <= fr.B;
  const place = (/** @type {{ seg: Seg, atTop: boolean }} */ l, /** @type {number} */ k, /** @type {string} */ text,
    /** @type {number} */ s, /** @type {number} */ side, dots = true) => {
    const { seg } = l, len = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1) || 1, px = seg.x2 - (seg.x2 - seg.x1) * s / len, py = seg.y2 - (seg.y2 - seg.y1) * s / len, w = est(text, fs, 0.62);
    // (side 0: where the name has always stood, over the line's right end or under the top edge beside it; 1: the other side of the line.)
    const anchor = /** @type {'start' | 'end'} */ ((l.atTop ? side === 0 : side === 1) ? 'start' : 'end');
    const x = anchor === 'start' ? px + (l.atTop ? 5 : 4) : px - (l.atTop ? 5 : 4);
    const y = l.atTop ? py + fs * (s ? 0.45 : 0.95) : side === 0 ? py - 4 : py + fs * 0.95;
    const x0 = anchor === 'start' ? x : x - w, box = /** @type {Box} */ ([x0 - 2, y - fs * 0.8 - 2, x0 + w + 2, y + fs * 0.25 + 2]);
    if (!inside(box) || taken.some((o) => hit(box, o)) || (dots && avoid.some((o) => hit(box, o)))) return null;
    for (let j = 0; j < own.length; j++) if (j !== k && own[j].some((o) => hit(box, o))) return null;
    return { text, x, y, anchor, box };
  };
  const order = lines.map((l, k) => k).sort((a, b) => lines[b].r - lines[a].r);
  for (const k of order) {
    const l = lines[k], len = Math.hypot(l.seg.x2 - l.seg.x1, l.seg.y2 - l.seg.y1);
    /** @type {IsoLabel|null} */
    let found = null;
    // (At the end of its ray first, in full and then as its number; only then further in. A name slid in over the plot takes room the points' names need.)
    // (Clear of the points as well; else, in a plot where a point stands in every gap, clear of the other names and rays and over the point, never over a line.)
    for (const dots of [true, false]) for (let s = 0; s <= len * 0.35 && !found; s += 4) for (const text of [`R = ${l.r}`, String(l.r)]) { for (const side of [0, 1]) { found = place(l, k, text, s, side, dots); if (found) break; } if (found) break; }
    // (No clear place at all: the name stands where it always has, in full.)
    if (!found) {
      const text = `R = ${l.r}`, w = est(text, fs, 0.62), { seg } = l;
      const label = /** @type {Omit<IsoLabel, 'box'>} */ (l.atTop
        ? { text, anchor: 'start', x: seg.x2 + 5, y: seg.y2 + fs * 0.95 } : { text, anchor: 'end', x: seg.x2 - 4, y: seg.y2 - 4 });
      const x0 = label.anchor === 'start' ? label.x : label.x - w;
      found = { ...label, box: [x0 - 2, label.y - fs * 0.8 - 2, x0 + w + 2, label.y + fs * 0.25 + 2] };
    }
    taken.push(found.box); l.label = found;
  }
  const boxes = [...rayBoxes, ...lines.map((l) => /** @type {IsoLabel} */ (l.label).box)];
  return { lines: lines.map(({ r, seg, label }) => ({ r, seg, label })), boxes };
}
/** The plane's lines as thin boxes words keep clear of: the cut-offs, the outlined boxes' edges, the diagonal and the lines of equal resistance. */
export function lineBoxes(/** @type {PlaneDef} */ pl, /** @type {Px} */ X, /** @type {Px} */ Y, /** @type {Fr} */ fr, fs = 13) {
  const out = /** @type {Box[]} */ ([]);
  // (4 px either side, so a word never sits against a line either.)
  for (const c of cutSegs(pl, X, Y, fr)) out.push([Math.min(c.x1, c.x2) - 4, Math.min(c.y1, c.y2) - 4, Math.max(c.x1, c.x2) + 4, Math.max(c.y1, c.y2) + 4]);
  for (const b of pl.boxes || []) {
    const [x0, x1, y0, y1] = zoneRect(pl, b), L = X(x0), R = X(x1), T = Y(y1), B = Y(y0);
    out.push([L - 2, T, L + 2, B], [R - 2, T, R + 2, B], [L, T - 2, R, T + 2], [L, B - 2, R, B + 2]);
  }
  out.push(...(diagOf(pl, X, Y, fs)?.boxes || []), ...(isoRays(pl, X, Y)?.rayBoxes || []));
  return out;
}
/** The cut-off lines that carry a meaning of their own (pl.lineNames: { x: { 10: 'CSPH ≥10' }, y: { 12: '…' } }), each named beside
 *  its line: an upright line's name to its right from the top down, a level line's above it from the right end in (below it
 *  where above has no room). avoid: the boxes a name keeps clear of (the lines' bands, the points' boxes, a point's way from where
 *  it started). A name with no clear place is left out. [{ text, x, y, anchor, box }], y the baseline. */
export function lineNames(/** @type {PlaneDef} */ pl, /** @type {Fr} */ fr, /** @type {Px} */ X, /** @type {Px} */ Y, /** @type {number} */ fs,
  /** @type {Box[]} */ avoid = []) {
  const out = /** @type {{ text: string, x: number, y: number, anchor: Anchor, box: Box }[]} */ ([]), taken = [...avoid], lh = fs * 1.2, gap = 6;
  const free = (/** @type {Box} */ b) => b[0] >= fr.L + 2 && b[2] <= fr.R - 2 && b[1] >= fr.T && b[3] <= fr.B - 2 && !taken.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const keep = (/** @type {string} */ text, /** @type {Anchor} */ anchor, /** @type {number} */ x, /** @type {number} */ top,
    /** @type {Box} */ box) => { taken.push(box); out.push({ text, x, y: top + fs * 0.85, anchor, box }); };
  for (const [v, text] of Object.entries(pl.lineNames?.x || {})) {
    const w = est(text, fs, 0.62), x = X(+v) + gap;
    for (let top = fr.T + 2; top + lh <= fr.B - 2; top += 2) if (free([x, top, x + w, top + lh])) { keep(text, 'start', x, top, [x, top, x + w, top + lh]); break; }
  }
  for (const [v, text] of Object.entries(pl.lineNames?.y || {})) {
    const w = est(text, fs, 0.62), y = Y(+v);
    [y - gap - lh, y + gap].some((top) => {
      for (let x1 = fr.R - 6; x1 - w >= fr.L + 2; x1 -= 6) if (free([x1 - w, top, x1, top + lh])) { keep(text, 'end', x1, top, [x1 - w, top, x1, top + lh]); return true; }
      return false;
    });
  }
  return out;
}
/** A cut-off line broken where a name sits across it, pad px clear of the name's box either side: the segments left to draw.
 *  segs: { x1, y1, x2, y2 } (level or upright, as cutSegs); boxes: the names' boxes. */
export function gapSegs(/** @type {Seg[]} */ segs, /** @type {Box[]} */ boxes, pad = 4) {
  const out = /** @type {Seg[]} */ ([]);
  for (const s of segs) {
    const up = Math.abs(s.x2 - s.x1) < Math.abs(s.y2 - s.y1), at = up ? s.x1 : s.y1;
    // (The stretches the names take along the line, merged, then the line drawn between them.)
    let cut = boxes.filter((b) => (up ? b[0] - pad < at && b[2] + pad > at : b[1] - pad < at && b[3] + pad > at)).map((b) => (up ? [b[1] - pad, b[3] + pad] : [b[0] - pad, b[2] + pad]));
    let lo = Math.min(up ? s.y1 : s.x1, up ? s.y2 : s.x2);
    const hi = Math.max(up ? s.y1 : s.x1, up ? s.y2 : s.x2);
    cut = cut.sort((a, b) => a[0] - b[0]);
    const put = (/** @type {number} */ a, /** @type {number} */ b) => { if (b - a > 0.5) out.push(up ? { x1: at, x2: at, y1: a, y2: b } : { x1: a, x2: b, y1: at, y2: at }); };
    for (const [a, b] of cut) { if (b <= lo) continue; put(lo, Math.min(a, hi)); lo = Math.max(lo, b); if (lo >= hi) break; }
    put(lo, hi);
  }
  return out;
}
/** Each point's name placed beside it, clear of the other points and names and inside the plot: [{ x, y, anchor, lines }]
 *  (lines: the name, broken if it must be) or null for a name with nowhere to go. pts: [{ x, y, name, short? }] in px (short: a shorter name for when the full one has no room beside the point); avoid: other
 *  boxes [x0, y0, x1, y1] the names keep clear of (the zones' words). cross: the cut-off lines among them a name may sit across
 *  where it has no room beside its point on its own side (the line then breaks behind it, gapSegs), so it stays right by its
 *  point rather than going out on a long line (an iPhone's 0 to 5 mmHg column, some 45 px, holds no name: Mohammad, 19 Oct). */
// A dot's clearance from a zone's words and from the names beside it: the dot's radius, its outline and a breath of room (the Healthy
// dot sat tight against "Both normal" and "Heart failure" at 12 px, deck inspector 31 Oct).
export const DOT_CLEAR = 16;
const WORD_PAD = 4;
// (Whether a name crossing a cut-off line must read on its point's side of it: on, and off only for the second try of a plot so crowded that a patient is left with no name at all, where a name
// across the line on the far side still beats none.)
let SIDE = true;
export function placeNames(/** @type {Pt[]} */ pts, /** @type {Fr} */ fr, /** @type {number} */ fs, r = 8,
  /** @type {number[][]} */ avoid = [], /** @type {number[][]} */ cross = [], pad = 0, { sideFallback = true } = {}) {
  SIDE = true;
  const a = placeNamesOnce(pts, fr, fs, r, avoid, cross, pad);
  if (!sideFallback || !a.some((o) => !o)) return a;
  SIDE = false;
  try { const b = placeNamesOnce(pts, fr, fs, r, avoid, cross, pad); return b.filter((o) => !o).length < a.filter((o) => !o).length ? b : a; } finally { SIDE = true; }
}
function placeNamesOnce(/** @type {Pt[]} */ pts, /** @type {Fr} */ fr, /** @type {number} */ fs, r = 8,
  /** @type {number[][]} */ avoid = [], /** @type {number[][]} */ cross = [], pad = 0) {
  // (When a round leaves a name out or sends one out on a line, others are tried: the round that names the most wins, then
  // the one with the fewest lines, then the one whose names sit closest to their points, then the fewest across a cut-off.)
  const score = (/** @type {(PlacedName | null)[]} */ res) => [res.filter((o) => !o).length, res.filter((o) => o?.lead).length,
    res.reduce((s, o, i) => s + (o ? Math.hypot(...near2(o.box, pts[i])) : 0), 0), res.filter((o) => o?.across).length];
  const better = (/** @type {number[]} */ a, /** @type {number[]} */ b) =>
    a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && (a[2] < b[2] - 0.5 || (Math.abs(a[2] - b[2]) <= 0.5 && a[3] < b[3])))));
  const avoidAll = avoid;
  const run = (/** @type {boolean} */ strict, avoid = avoidAll, tight = false) => {
    let best = placeOnce(pts, fr, fs, r, avoid, null, cross, pad, strict, tight), bs = score(best), order = /** @type {number[] | null} */ (null);
    for (let round = 0; (bs[0] || bs[1] || bs[3]) && round < 4; round++) {
      // (A name left without a place, or on a line, goes first in the next round, then one sitting across a cut-off.)
      const prev = order || pts.map((_, i) => i), res = round ? placeOnce(pts, fr, fs, r, avoid, prev, cross, pad, strict, tight) : best,
        rank = (/** @type {number} */ i) => (!res[i] || res[i].lead ? 0 : res[i].across ? 1 : 2);
      order = [0, 1, 2].flatMap((k) => prev.filter((i) => rank(i) === k));
      const next = placeOnce(pts, fr, fs, r, avoid, order, cross, pad, strict, tight), sc = score(next);
      if (better(sc, bs)) best = next, bs = sc;
    }
    // (Still a name short: each point chosen to go first in turn, the others after it in the order they had.)
    for (let k = 0; bs[0] && k < pts.length; k++) {
      const next = placeOnce(pts, fr, fs, r, avoid, [k, ...pts.map((_, i) => i).filter((i) => i !== k)], cross, pad, strict, tight), sc = score(next);
      if (better(sc, bs)) best = next, bs = sc;
    }
    return { best, bs };
  };
  const strictRun = run(true);
  // (A plot too crowded for the leader rule, where a patient is still left without a name: the names are placed again with leaders that may cross, a name kept before a clean leader,
  // and, when one is still left, with the dots' clear air and the words a size smaller and a name across a thin line (a cut-off, a ray, a trail) before it is left out. Each leader that does
  // cross is marked forced. Tried only then, so the rule holds wherever it can.)
  let pick = strictRun;
  for (const [strict, av, tight] of /** @type {[boolean, number[][], boolean][]} */ ([[false, avoidAll, false], [false, avoidAll.filter((o) => Math.min(o[2] - o[0], o[3] - o[1]) > 8), true]])) {
    if (!pick.bs[0]) break;
    const t = run(strict, av, tight);
    if (t.bs[0] < pick.bs[0]) pick = t;
  }
  if (pick !== strictRun) {
    const res = pick.best, words = avoid.filter((o) => Math.min(o[2] - o[0], o[3] - o[1]) > 8 && !cross.includes(o));
    res.forEach((o, i) => { if (o?.lead && (words.some((w) => crosses(pts[i].x, pts[i].y, /** @type {[number, number]} */ (o.lead)[0], /** @type {[number, number]} */ (o.lead)[1], w))
      || res.some((q, j) => j !== i && q?.lead
        && segsCross(pts[i].x, pts[i].y, /** @type {[number, number]} */ (o.lead)[0], /** @type {[number, number]} */ (o.lead)[1], pts[j].x, pts[j].y, q.lead[0], q.lead[1])))) o.forced = true; });
  }
  return pick.best;
}
/** How many places the names' search has judged (a test counts them: a placing that walks the whole plot judges thousands a name, and slide 11 of Sites took seconds to appear). */
export const SEARCH = { judged: 0 };
/** Whether the segment (ax, ay)-(bx, by) crosses the segment (cx, cy)-(dx, dy) (touching ends do not count: two leaders may leave a shared neighbourhood). */
export function segsCross(/** @type {number} */ ax, /** @type {number} */ ay, /** @type {number} */ bx, /** @type {number} */ by,
  /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ dx, /** @type {number} */ dy) {
  /** @type {(px: number, py: number, qx: number, qy: number, rx: number, ry: number) => number} */
  const o = (px, py, qx, qy, rx, ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  const d1 = o(ax, ay, bx, by, cx, cy), d2 = o(ax, ay, bx, by, dx, dy), d3 = o(cx, cy, dx, dy, ax, ay), d4 = o(cx, cy, dx, dy, bx, by);
  return d1 * d2 < 0 && d3 * d4 < 0;
}
/** How far a name's box is from its point, across and down. */
const near2 = (/** @type {Box} */ b, /** @type {Xy} */ p) => [Math.max(b[0] - p.x, 0, p.x - b[2]), Math.max(b[1] - p.y, 0, p.y - b[3])];
function placeOnce(/** @type {Pt[]} */ pts, /** @type {Fr} */ fr, /** @type {number} */ fs, /** @type {number} */ r, /** @type {number[][]} */ avoid,
  /** @type {number[] | null} */ first, /** @type {number[][]} */ cross = [], pad = 0, strict = true, tight = false) {
  // (A point keeps every name 6 px clear of its ring: its radius, its 1.5 px outline and the gap; tight, the last try of a full plot: 2 px.)
  const clear = tight ? 4 : 8, fs0 = fs;
  if (tight) fs = Math.max(12, fs * 0.82);   // (and the words a size smaller, never under 12 px)
  const boxes = [...pts.map((p) => /** @type {Box} */ ([p.x - r - clear, p.y - r - clear, p.x + r + clear, p.y + r + clear])), ...avoid];
  const lh = fs * 1.2, gap = r + clear;
  const meets = (/** @type {number[]} */ b, /** @type {number[]} */ o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1];
  const hit = (/** @type {Box} */ b) => boxes.some((o) => meets(b, o));
  // (Sitting across: clear of everything but the cut-off lines it may cross.)
  const hitBut = (/** @type {Box} */ b) => boxes.some((o) => !cross.includes(o) && meets(b, o));
  const inside = (/** @type {Box} */ b) => b[0] >= fr.L + 2 && b[2] <= fr.R - 2 && b[1] >= fr.T && b[3] <= fr.B - 2;
  // (The lines among the boxes to avoid: a name beside its point stays on the point's side of each one.)
  const cutLines = avoid.filter((o) => Math.min(o[2] - o[0], o[3] - o[1]) <= 8);
  const labelBoxes = avoid.filter((o) => Math.min(o[2] - o[0], o[3] - o[1]) > 8 && !cross.includes(o));
  // (Judged from the line itself, not its 4 px band: a point a hair off a cut-off still keeps its name on its own side.)
  const sameSide = (/** @type {Box} */ b, /** @type {Xy} */ p) => cutLines.every((o) => {
    if (o[3] - o[1] > o[2] - o[0]) return b[3] <= o[1] || b[1] >= o[3] || (p.x < (o[0] + o[2]) / 2 ? b[2] <= o[0] : b[0] >= o[2]);
    return b[2] <= o[0] || b[0] >= o[2] || (p.y < (o[1] + o[3]) / 2 ? b[3] <= o[1] : b[1] >= o[3]);
  });
  // (A name that must cross a cut-off line is read against the line: its middle stays on its point's side of every line it crosses, or the point sits on the line itself. A name whose
  // letters stand wholly below the PPG 12 line for a point above it says the wrong thing, as Portal vein thrombosis did on an iPhone, capture 36b7deac slide 12: it takes a leader on its own side instead.)
  const lineBoxes$ = [...new Set([...cutLines, ...cross.filter((o) => Math.min(o[2] - o[0], o[3] - o[1]) <= 8)])];   // (the last, tight try leaves the lines out of the boxes it avoids, never out of what it reads a name against)
  const readsRight = (/** @type {Box} */ b, /** @type {Xy} */ p) => !SIDE || lineBoxes$.every((o) => {
    if (!meets(b, o)) return true;
    if (o[3] - o[1] > o[2] - o[0]) { const lx = (o[0] + o[2]) / 2; return Math.abs(p.x - lx) < fs || ((b[0] + b[2]) / 2 < lx) === (p.x < lx); }
    const ly = (o[1] + o[3]) / 2;
    return Math.abs(p.y - ly) < fs || ((b[1] + b[3]) / 2 < ly) === (p.y < ly);
  });
  // (The most crowded points choose first, so a point with little room is not hemmed in by its neighbours' names.)
  const near = (/** @type {Pt} */ p) => pts.filter((q) => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 8 * fs).length;
  const order = first ? first.map((i) => /** @type {[Pt, number]} */ ([pts[i], i]))
    : pts.map((p, i) => /** @type {[Pt, number, number]} */ ([p, i, near(p)])).sort((a, b) => b[2] - a[2] || a[1] - b[1]);
  const out = /** @type {(PlacedName | null)[]} */ (new Array(pts.length).fill(null)), named = /** @type {Box[]} */ ([]);
  for (const [p, i] of order) {
    // (The name on one line, then broken into narrower and narrower columns, so it can sit beside its point between two lines.)
    const full = [[p.name], ...[Math.max(60, (fr.R - fr.L) / 3), 8 * fs, 6 * fs, 4 * fs].map((w) => fitWords(p.name, w, fs, 3))].filter((x) => x != null)
      .filter((ls, k, all) => all.findIndex((o) => o.join('\n') === ls.join('\n')) === k);
    // (The short name, too, on one line and then broken: "Cirrhosis + meal" beside a crowded phone's points as two short lines.)
    // (null without a short name; every use below is behind `p.short`)
    const shorts = /** @type {string[][]} */ (p.short
      ? [[p.short], ...[8 * fs, 5 * fs].map((w) => fitWords(/** @type {string} */ (p.short), w, fs, 3))].filter((x) => x != null)
        .filter((ls, k, all) => all.findIndex((o) => o.join('\n') === ls.join('\n')) === k)
      : null);
    // (over: the lines it may sit across are no bar, and the place crossing the fewest wins.)
    // (own: the name sits nearer its own point than any other, by 10 px, so two points close together never swap names.)
    const owns = (/** @type {Box} */ b) => pts.every((q) => q === p || Math.hypot(...near2(b, q)) >= Math.hypot(...near2(b, p)) + 10);
    const beside = (/** @type {string[][]} */ forms, over = false, own = false) => {
      let done = /** @type {PlacedName | null} */ (null), fewest = Infinity;
      for (const lines of forms) {
        const w = Math.max(...lines.map((l) => est(l, fs, 0.62))), hgt = lines.length * lh;
        // (Right of the point, left of it, above, below, then the four corners.)
        // (A name beside its point may sit a little high or low to clear a cut-off line.)
        const tries = /** @type {[Anchor, number, number][]} */ ([['start', p.x + gap, p.y - hgt / 2], ['end', p.x - gap, p.y - hgt / 2],
          ...[-0.45, 0.45].flatMap((k) => [['start', p.x + gap, p.y - hgt / 2 + k * fs], ['end', p.x - gap, p.y - hgt / 2 + k * fs]]),
          // (over or under it, centred, else slid along so it clears a line while still over its point)
          ...[0, -0.25, 0.25, -0.45, 0.45].flatMap((k) => [['middle', p.x + k * w, p.y - gap - hgt], ['middle', p.x + k * w, p.y + gap]]),
          ['start', p.x + gap * 0.7, p.y - gap * 0.7 - hgt], ['end', p.x - gap * 0.7, p.y - gap * 0.7 - hgt], ['start', p.x + gap * 0.7, p.y + gap * 0.7], ['end', p.x - gap * 0.7, p.y + gap * 0.7]]);
        for (let [anchor, x, top] of tries) {
          // (A name centred over or under its point slides along to stay inside the plot.)
          if (anchor === 'middle') x = Math.min(Math.max(x, fr.L + 4 + w / 2), fr.R - 4 - w / 2);
          // (and one beside a point near the top or bottom edge slides up or down to stay inside.)
          else top = clamp(top, fr.T, fr.B - 2 - hgt);
          const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2, b = /** @type {Box} */ ([x0, top, x0 + w, top + hgt]);
          if (own && !owns(b)) continue;
          if (!over) { if (inside(b) && !hit(b) && (tight ? readsRight(b, p) : sameSide(b, p))) { done = { x, y: top + fs * 0.85, anchor, lines, box: b }; break; } continue; }
          // (Across a cut-off, or on its point's side of every one: never clear of a line but on the wrong side of it.)
          const n = cross.filter((o) => meets(b, o)).length;
          if (n < fewest && inside(b) && !hitBut(b) && (n > 0 ? readsRight(b, p) : sameSide(b, p))) fewest = n, done = { x, y: top + fs * 0.85, anchor, lines, box: b, across: n > 0 };
        }
        if (done) break;
      }
      return done;
    };
    // (No room beside it: the name at the nearest clear place in the plot, joined to its point by a thin line that crosses no
    // other point or name; over: it may sit across the cut-off lines.)
    // (The nearest place is found nearest first, not by walking the whole plot in reading order: the answer is the place of least cost, the first in reading order (and in the earlier form) among equals,
    // and every place that cannot beat the best so far, whatever its cost grows by, is left unvisited. Walking all of them cost 260 ms a placing on a laptop and seconds on a phone, and a plot with
    // a name that needs a leader places a hundred times: slide 11 of Sites took seconds to appear, 3 Dec.)
    const away = (/** @type {string[][]} */ forms, over = false) => {
      let best = /** @type {(PlacedName & { d: number }) | null} */ (null), bestAt = -1;
      for (let fi = 0; fi < forms.length; fi++) {
        const ls = forms[fi];
        const w = Math.max(...ls.map((l) => est(l, fs, 0.62))), hgt = ls.length * lh, add = ls.length * 6;
        // (the rows and columns of the search, as the plain loops reach them: `top += 2` from the plot's top, `x0 += 6` from its left)
        const tops = /** @type {number[]} */ ([]), cols = /** @type {{ x0: number, i: number, dx: number }[]} */ ([]);
        for (let top = fr.T; top + hgt <= fr.B; top += 2) tops.push(top);
        for (let x0 = fr.L + 4; x0 + w <= fr.R - 2; x0 += 6) cols.push({ x0, i: cols.length, dx: Math.abs(clamp(p.x, x0, x0 + w) - p.x) });
        if (!tops.length) continue;
        cols.sort((m, n) => m.dx - n.dx || m.i - n.i);
        // (the places a box stands on, found from the boxes, not by asking every place about every box: for each column the rows each box covers are a run, found by halving, and marked)
        const stops = over ? boxes.filter((o) => !cross.includes(o)) : boxes;
        const firstWhere = (/** @type {(t: number) => boolean} */ ok) => {
          let lo = 0, hi = tops.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ok(tops[m])) hi = m; else lo = m + 1; } return lo;
        };
        const runs = stops.map((o) => /** @type {[number[], number, number]} */ ([o, firstWhere((t) => t + hgt > o[1]), firstWhere((t) => !(t < o[3]))]))
          .filter((r) => r[1] < r[2]);
        const mid = Math.min(tops.length - 1, Math.max(0, Math.round((p.y - hgt / 2 - fr.T) / 2)));
        const taken = new Uint8Array(tops.length);
        for (const { x0, i, dx } of cols) {
          if (best && dx + add > best.d) break;
          taken.fill(0);
          for (const [o, j0, j1] of runs) if (x0 < o[2] && x0 + w > o[0]) taken.fill(1, j0, j1);
          // (from the row nearest the point outwards, up and down: a row's distance only grows from there)
          for (const dir of [-1, 1]) {
            for (let j = dir < 0 ? mid : mid + 1; j >= 0 && j < tops.length; j += dir) {
              if (taken[j]) continue;
              const top = tops[j], at = (fi * 1e4 + i) * 1e4 + j;
              SEARCH.judged++;
              const b = /** @type {Box} */ ([x0, top, x0 + w, top + hgt]);
              const lx = clamp(p.x, b[0], b[2]), ly = clamp(p.y, b[1], b[3]), d = Math.hypot(lx - p.x, ly - p.y) + add;
              if (best && d > best.d + 4) break;
              if (best && (d > best.d || (d === best.d && at > bestAt))) continue;
              if (tight && !readsRight(b, p)) continue;   // (the tight try leaves the lines out of what it avoids: a name still reads against them)
              if (pts.some((q) => q !== p && crosses(p.x, p.y, lx, ly, [q.x - r - 2, q.y - r - 2, q.x + r + 2, q.y + r + 2]))) continue;
              if (named.some((o) => crosses(p.x, p.y, lx, ly, o))) continue;
              // (15 and B22, play-test 16 Nov 2026: leaders crossed the lines' own names ("R = 8") and each other. A leader crosses no word box of the plot (a line's name, a zone's words) and no other leader.)
              if (strict && labelBoxes.some((o) => crosses(p.x, p.y, lx, ly, o))) continue;
              if (strict && out.some((o, k) => o?.lead && segsCross(p.x, p.y, lx, ly, pts[k].x, pts[k].y, o.lead[0], o.lead[1]))) continue;
              // (A leader across a cut-off counts against it, so a name stays on its point's side of the line if it can, and
              // crosses as few lines as it must when it cannot.)
              const dd = d + 2 * fs * cutLines.filter((o) => crosses(p.x, p.y, lx, ly, o)).length;
              if (best && (dd > best.d || (dd === best.d && at > bestAt))) continue;
              // (A place right by its point needs no line.)
              const across = over && cross.some((o) => meets(b, o));
              if (across && !readsRight(b, p)) continue;
              best = { d: dd, x: x0, y: top + fs * 0.85, anchor: 'start', lines: ls, box: b, across, lead: Math.hypot(lx - p.x, ly - p.y) > gap + 2 || (!across && !sameSide(b, p)) ? [lx, ly] : null };
              bestAt = at;
            }
          }
        }
      }
      return best;
    };
    // (The full name beside the point; else the full name a little way out on a thin line when that is close; else the short
    // name beside it; else the name beside its point across the cut-off lines it must cross; else the full name or the short
    // one further out, whichever lands much nearer.)
    // (With another point close by, the name goes where it is plainly its own: the whole name on one line, else its short name
    // beside the point, else the name broken into lines, each before the places that sit as near another point.)
    const crowded = near(p) > 0;
    let done = beside(crowded ? [[p.name]] : full, false, true) || (crowded && p.short ? beside(shorts, false, true) : null) || (crowded ? beside(full, false, true) : null) || beside(full);
    if (!done) {
      const sh = p.short ? beside(shorts) : null, far = away(full);
      const shFar = !sh && p.short ? away(shorts) : null;
      const over = !sh && cross.length && (!far || far.d > fs) ? beside(full, true) || (p.short ? beside(shorts, true) : null) : null;
      // (Out on a line, the name may sit across a cut-off where that brings it much nearer.)
      const farOver = !sh && !over && cross.length && (!far || far.d > fs) ? away(full, true) : null;

      done = sh && (!far || far.d > fs) ? sh : over || (farOver && (!far || farOver.d + fs < far.d) ? farOver : shFar && (!far || shFar.d + 2 * fs < far.d) ? shFar : far || shFar);
    }
    // (pad: a name's box is kept that much larger against the names after it, for the letters' widths the estimate falls short of: "SOS" in capitals.)
    if (done) boxes.push(pad ? [done.box[0] - pad, done.box[1] - pad, done.box[2] + pad, done.box[3] + pad] : done.box), named.push(done.box);
    out[i] = done;
  }
  if (fs !== fs0) for (const o of out) if (o) o.fs = fs;
  return out;
}
/** A summary's point radius on a plot with axes: 8 px, or less where two points lie close (an iPhone's: Schistosomiasis and a clot are 1.2 mmHg
 *  from each other each way, 15 px apart there, and two 8 px dots with their rings would run together): half the distance of the closest pair
 *  less 1.5 px of clear air, 5 px at the least. at: the points in px, { x, y }. */
export function pointR(/** @type {Xy[]} */ at) {
  let d = Infinity;
  for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) d = Math.min(d, Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y));
  return clamp((d - 3) / 2, 5, 8);
}
/** A zone's rectangle on the plot, in data units: [x0, x1, y0, y1] (the rest of the plane: the whole of it). */
export const zoneRect = (/** @type {PlaneDef} */ pl, /** @type {Zone} */ z) => {
  const [x0, x1] = rangeOf(z.when, pl.x.key, pl.x.min ?? 0, pl.x.max), [y0, y1] = rangeOf(z.when, pl.y.key, pl.y.min ?? 0, pl.y.max);
  return /** @type {[number, number, number, number]} */ ([x0, x1, y0, y1]);
};

/** Each zone's words (and each outlined box's) placed in the room the names and lines leave: [{ z, cls, x, y, anchor, lines, box }].
 *  used: boxes already taken (names, lines); dots: the points' boxes. Words with no clear place are left out where the key
 *  names them; with no key (pl.key === false, the summary) they search the whole zone, so every zone keeps its words.
 * @param {Zone[]|null} [only]
 * @param {((boxes: Box[], z: Zone) => number)|null} [choose]
 */
export function placeZoneWords(/** @type {PlaneDef} */ pl, /** @type {Fr} */ fr, /** @type {Px} */ X, /** @type {Px} */ Y, /** @type {number} */ fs,
  /** @type {Box[]} */ used, /** @type {Box[]} */ dots, card = false, only = null, choose = null) {
  const out = /** @type {ZoneWords[]} */ ([]), taken = [...used], lh = fs * 1.2, noKey = (pl.key === false || pl.key === 'never') && !card;
  if (pl.noWords) return out;   // (a plane whose legend names its zones writes no words on the plot)
  const words = (/** @type {Zone} */ z, /** @type {string} */ cls) => {
    const [x0, x1, y0, y1] = zoneRect(pl, z), wpx = Math.min(X(x1), fr.R) - Math.max(X(x0), fr.L) - 12;
    // (A zone listed earlier lies over this one's rectangle, so its words keep out of it.)
    const over = cls === 'pze-zw' ? pl.zones.slice(0, pl.zones.indexOf(z)).map((o) => { const [a0, a1, b0, b1] = zoneRect(pl, o); return /** @type {Box} */ ([X(a0), Y(b1), X(a1), Y(b0)]); }) : [];
    const forms = [fitWords(z.t, wpx, fs, 2), z.short && z.short !== z.t ? fitWords(z.short, wpx, fs, 2) : null].filter((x) => x != null);   // (the zone's short name where its full one has no room)
    const zl = Math.max(X(x0), fr.L) + 4, zr = Math.min(X(x1), fr.R) - 4, zt = Math.max(Y(y1), fr.T) + 4, zb = Math.min(Y(y0), fr.B) - 4;
    const inZone = (/** @type {Box} */ b) => b[0] >= zl && b[2] <= zr && b[1] >= zt && b[3] <= zb && !over.some((o) => b[0] < o[2] + 4 && b[2] > o[0] - 4 && b[1] < o[3] + 4 && b[3] > o[1] - 4);
    // (A zone's words keep a breath of room, WORD_PAD, from the names and lines already placed: "Both normal" sat flush between Healthy and Heart failure.)
    const wp = Math.max(WORD_PAD, pl.nameGap || 0);
    const clear = (/** @type {Box} */ b) => !taken.some((o) => b[0] < o[2] + wp && b[2] > o[0] - wp && b[1] < o[3] + wp && b[3] > o[1] - wp)
      && !dots.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    for (const [k, lines] of forms.entries()) {
      // (The short name only where the full one has no clear place, and with no key only.)
      if (k && !noKey) break;
      let x = X(x0) + 6, y = Y(y1) + 6 + fs * 0.85;
      const w = Math.max(...lines.map((l) => est(l, fs, 0.62))), hgt = (lines.length - 1) * lh;
      // (At its point, slid along to stay inside its zone and the plot.)
      if (z.at) { x = clamp(X(z.at[0]), zl + w / 2, zr - w / 2); y = Y(z.at[1]) - hgt / 2 + fs * 0.3; }
      const boxAt = (/** @type {number} */ x, /** @type {number} */ y, /** @type {Anchor} */ anchor) => {
        const bx0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
        return /** @type {Box} */ ([bx0, y - fs * 0.85, bx0 + w, y + hgt + fs * 0.25]);
      };
      // (A box's words along its bottom edge from the right, else along its top; a zone's along its top from its corner, or
      // around its point. Never over a point, a line or other words, and inside the zone.)
      /** @type {[number, number, Anchor][]} */
      const tries = [];
      if (cls === 'pze-bxw') for (const ty of [Y(y0) - 6 - hgt, Y(y1) + 6 + fs * 0.85]) for (let tx = zr - 2; tx - w >= zl; tx -= 6) tries.push([tx, ty, 'end']);
      else if (z.at) for (const dy of [0, -lh, lh, -2 * lh, 2 * lh, -3 * lh, 3 * lh]) for (const dx of [0, -12, 12, -24, 24, -48, 48, -72, 72, -96, 96]) tries.push([x + dx, y + dy, 'middle']);
      else for (let k = 0; k < 4; k++) for (let tx = x; tx + w <= zr; tx += 6) tries.push([tx, y + k * lh, 'start']);
      const fits = (/** @type {[number, number, Anchor]} */ [tx, ty, ta]) => { const b = boxAt(tx, ty, ta); return inZone(b) && clear(b); };
      let ok = choose ? null : tries.find(fits);
      // (Given a judge, every clear place, a few dozen spread over the zone, nearest its usual place first: the judge picks.)
      if (choose && noKey) {
        const all = [...tries.filter(fits)];
        for (let ty = zt + fs * 0.85; ty + hgt + fs * 0.25 <= zb; ty += 2) for (let tx = zl; tx + w <= zr; tx += 4) if (fits([tx, ty, 'start'])) all.push([tx, ty, 'start']);
        const mid = (/** @type {[number, number, Anchor]} */ t) => { const b = boxAt(...t); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }, [cx, cy] = mid([x, y, z.at ? 'middle' : 'start']);
        /** @type {[number, number, Anchor][]} */
        const kept = [];
        for (const t of all.sort((a, b) => Math.hypot(...mid(a).map((v, i) => v - [cx, cy][i])) - Math.hypot(...mid(b).map((v, i) => v - [cx, cy][i])))) {
          const [mx, my] = mid(t);
          if (kept.length < 32 && kept.every((o) => { const [ox, oy] = mid(o); return Math.abs(ox - mx) >= w / 4 || Math.abs(oy - my) >= lh / 2; })) kept.push(t);
        }
        if (kept.length) ok = kept[choose(kept.map((t) => boxAt(...t)), z) ?? 0];
      }
      // (With no key, then anywhere clear in the zone, nearest its usual place.)
      if (!ok && noKey && !choose) {
        let d = Infinity;
        for (let ty = zt + fs * 0.85; ty + hgt + fs * 0.25 <= zb; ty += 2) for (let tx = zl; tx + w <= zr; tx += 4) {
          const dd = Math.hypot(tx + (z.at ? w / 2 : 0) - x, ty - y);
          if (dd < d && fits([tx, ty, 'start'])) d = dd, ok = [tx, ty, 'start'];
        }
      }
      if (!ok) continue;
      const b = boxAt(ok[0], ok[1], ok[2]);
      taken.push(b);
      out.push({ z, cls, x: ok[0], y: ok[1], anchor: ok[2], lines, box: b });
      return;
    }
  };
  for (const z of pl.zones) if (!only || only.includes(z)) words(z, 'pze-zw');
  if (!card) for (const b of pl.boxes || []) if (!only || only.includes(b)) words(b, 'pze-bxw');   // (in the card the ring crosses the box's words; the key under the plot names it)
  return out;
}

/** Where a point started (its row's from: a ring joined to the point by a line), in px, or null. */
export function wasAt(/** @type {PlaneDef} */ pl, /** @type {Fp | null | undefined} */ from, /** @type {Px} */ X, /** @type {Px} */ Y) {
  if (!from) return null;
  const f = shownReading(pl, from);
  return Number.isFinite(f[pl.x.key]) && Number.isFinite(f[pl.y.key])
    ? { x: X(/** @type {number} */ (f[pl.x.key])), y: Y(/** @type {number} */ (f[pl.y.key])) } : null;
}
/** The boxes words keep clear of along a point's way from where it started: the ring and the line (every 6 px, 4 px either side). */
/** A leader from point p to its name's edge lead ([x, y]) as thin boxes (every 6 px, 2 px either side) the rays' names keep clear of. */
export function leadBoxes(/** @type {Xy} */ p, /** @type {[number, number]} */ lead) {
  const out = /** @type {Box[]} */ ([]), n = Math.max(1, Math.ceil(Math.hypot(lead[0] - p.x, lead[1] - p.y) / 6));
  for (let i = 1; i < n; i++) { const x = p.x + (lead[0] - p.x) * i / n, y = p.y + (lead[1] - p.y) * i / n; out.push([x - 2, y - 2, x + 2, y + 2]); }
  return out;
}
export function wasBoxes(/** @type {{ x: number, y: number, was?: Xy | null }} */ p) {
  if (!p.was) return [];
  const out = [/** @type {Box} */ ([p.was.x - 10, p.was.y - 10, p.was.x + 10, p.was.y + 10])], n = Math.max(1, Math.ceil(Math.hypot(p.x - p.was.x, p.y - p.was.y) / 6));
  for (let i = 1; i < n; i++) { const x = p.was.x + (p.x - p.was.x) * i / n, y = p.was.y + (p.y - p.was.y) * i / n; out.push([x - 4, y - 4, x + 4, y + 4]); }
  return out;
}
/** The plot's words: the cut-off lines' boxes (rules), each point's name (names, as placeNames) and the zones' words (words, as
 *  placeZoneWords). at: the points in px; extra: more boxes they keep clear of (the numbers written on the plot, plotNumbers). The names come first; with no key, a zone whose words found no room then takes its
 *  place first and the names are placed again around it, so every zone keeps its words and every point its name. */
export function layoutPlane(/** @type {PlaneDef} */ pl, /** @type {Fr} */ fr, /** @type {Px} */ X, /** @type {Px} */ Y, /** @type {number} */ fs,
  /** @type {Pt[]} */ at, card = false, /** @type {Box[]} */ extra = [], r = 8, pad = 0) {
  const base = [...lineBoxes(pl, X, Y, fr, fs), ...extra, ...at.flatMap((p) => wasBoxes(p))],
    dots = at.map((p) => /** @type {Box} */ ([p.x - DOT_CLEAR, p.y - DOT_CLEAR, p.x + DOT_CLEAR, p.y + DOT_CLEAR]));
  // (The lines' own names come first, beside their lines: the points' names and the zones' words then keep clear of them.)
  const lines = lineNames(pl, fr, X, Y, fs, [...base, ...dots]), rules = [...base, ...lines.map((l) => l.box)];
  // (The cut-off lines come first among the rules: a name may sit across one of those, the line broken behind it.)
  const cross = rules.slice(0, cutSegs(pl, X, Y, fr).length);
  const boxesOf = (/** @type {(PlacedName | null)[]} */ ns) => /** @type {PlacedName[]} */ (ns.filter(Boolean)).map((n) => n.box);
  let names = placeNames(at, fr, fs, r, rules, cross, pad), words = placeZoneWords(pl, fr, X, Y, fs, [...boxesOf(names), ...rules], dots, card);
  const wd = (/** @type {Box} */ b) => widen(b, pl.nameGap || 0);   // (a word's box, kept nameGap px clear of the names placed round it)
  const missing = (pl.key === false || pl.key === 'never') && !card ? pl.zones.filter((z) => !words.some((w) => w.z === z)) : [];
  if (missing.length) {
    // (Each of them where it leaves the names best placed: all of them named, the fewest out on a line, then the nearest.)
    const score = (/** @type {(PlacedName | null)[]} */ ns) => [ns.filter((n) => !n).length, ns.filter((n) => n?.lead).length,
      ns.reduce((s, n, i) => s + (n ? Math.hypot(Math.max(n.box[0] - at[i].x, 0, at[i].x - n.box[2]), Math.max(n.box[1] - at[i].y, 0, at[i].y - n.box[3])) : 0), 0)];
    const better = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && a[2] < b[2] - 0.5)));
    const chosen = /** @type {Box[]} */ ([]);
    const judge = (/** @type {Box[]} */ cands) => {
      let bi = 0, bs = /** @type {number[] | null} */ (null);
      cands.forEach((b, i) => { const sc = score(placeNames(at, fr, fs, r, [...rules, ...chosen.map(wd), wd(b)], cross, pad)); if (!bs || better(sc, bs)) bi = i, bs = sc; });
      chosen.push(cands[bi]);
      return bi;
    };
    const first = placeZoneWords(pl, fr, X, Y, fs, rules, dots, card, missing, judge), held = first.map((w) => w.box);
    const again = placeNames(at, fr, fs, r, [...rules, ...held.map(wd)], cross, pad);
    if (first.length && boxesOf(again).length >= boxesOf(names).length) {
      names = again;
      words = [...first, ...placeZoneWords(pl, fr, X, Y, fs, [...boxesOf(names), ...rules, ...held], dots, card, [...pl.zones.filter((z) => !missing.includes(z)), ...(pl.boxes || [])])];
    }
  }
  return { rules, names, words, dots, lines };
}

/** The data card's dot for the slide's case, in proportion to the plot: its radius r and the clear gap g around it, px. */
export function dotSize(/** @type {Fr} */ fr) {
  const m = Math.min(fr.R - fr.L, fr.B - fr.T), r = clamp(m * 0.025, 4, 6.5);
  return { r, g: clamp(r * 0.6, 2.5, 4) };
}
// (kept: the circles' records, and the list of the last dotBoxes call; the next call writes them again, so a caller uses them before asking again)
const DOT_POOL = /** @type {Circle[]} */ ([]), DOT_BOXES = /** @type {Circle[]} */ ([]);
/** @type {(i: number, x: number, y: number, k: number) => void} */
const dotBox = (i, x, y, k) => { const b = DOT_POOL[i] || (DOT_POOL[i] = [0, 0, 0]); b[0] = x; b[1] = y; b[2] = k; DOT_BOXES[i] = b; };   // alloc-rare: a record is made the first time a way needs that many circles
/** The circles [x, y, radius] the zones' words keep out of for the card's dot: the dot and its gap plus 4 px, where it stands
 *  and, when it moves, all along its way from where it was (at, from: { x, y } in px; R: the dot's radius with its gap). */
export function dotBoxes(/** @type {Xy | null | undefined} */ at, /** @type {Xy | null | undefined} */ from, /** @type {number} */ R) {
  DOT_BOXES.length = 0;
  if (!at) return DOT_BOXES;
  const k = R + 4;
  if (!from || (Math.abs(from.x - at.x) < 0.5 && Math.abs(from.y - at.y) < 0.5)) { dotBox(0, at.x, at.y, k); return DOT_BOXES; }
  const n = Math.max(1, Math.ceil(Math.hypot(at.x - from.x, at.y - from.y) / 4));
  for (let i = 0; i <= n; i++) dotBox(i, from.x + (at.x - from.x) * i / n, from.y + (at.y - from.y) * i / n, k);
  return DOT_BOXES;
}
/** Every zone's words in the data card, each in its own zone, nearest the zone's point (`at`, else its middle): [{ z, x, y, lines,
 *  fs, box, onLine }], x the words' middle and y the first line's baseline. They keep clear of the dot (avoid: dotBoxes), of
 *  each other and of the cut-off lines; at the card's caption size first, then smaller down to 12 px (never below, never cut
 *  short). Only where a zone has no room between its lines do its words sit across one inside it (onLine: the line hides
 *  behind them). */
export function placeCardWords(/** @type {PlaneDef} */ pl, /** @type {Fr} */ fr, /** @type {Px} */ X, /** @type {Px} */ Y, /** @type {number} */ fs,
  /** @type {number[][]} */ avoid = []) {
  // (o: a box [x0, y0, x1, y1], or a circle [x, y, r] the box must keep out of.)
  const rules = lineBoxes(pl, X, Y, fr, fs), out = /** @type {Omit<ZoneWords, 'cls' | 'anchor'>[]} */ ([]);
  if (pl.noWords) return out;   // (the legend names the zones, not the plot)
  /** @type {(b: Box, o: number[]) => boolean} */
  const hit = (b, o) => (o.length === 3 ? Math.hypot(Math.max(b[0] - o[0], 0, o[0] - b[2]), Math.max(b[1] - o[1], 0, o[1] - b[3])) < o[2]
    : b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const sizes = [fs, ...[fs - 1, fs - 2, 12].filter((v, i, a) => v >= 12 && v < fs && a.indexOf(v) === i)];
  for (const z of pl.zones) {
    const [x0, x1, y0, y1] = zoneRect(pl, z), i = pl.zones.indexOf(z);
    const zl = Math.max(X(x0), fr.L) + 4, zr = Math.min(X(x1), fr.R) - 4, zt = Math.max(Y(y1), fr.T) + 4, zb = Math.min(Y(y0), fr.B) - 4;
    // (A zone listed earlier lies over this one's rectangle, so its words keep 4 px out of it.)
    const over = pl.zones.slice(0, i).map((o) => { const [a0, a1, b0, b1] = zoneRect(pl, o); return /** @type {Box} */ ([X(a0) - 4, Y(b1) - 4, X(a1) + 4, Y(b0) + 4]); });
    const [cx, cy] = z.at ? [X(z.at[0]), Y(z.at[1])] : [(zl + zr) / 2, (zt + zb) / 2];
    let done = /** @type {Omit<ZoneWords, 'cls' | 'anchor'> | null} */ (null);
    for (const strict of [true, false]) {
      for (const px of sizes) {
        // (On one line, else on two, so the words can sit beside the dot where it stands in a small zone's middle.)
        const lh = px * 1.2, sp = [...z.t.matchAll(/ /g)].map((m) => [z.t.slice(0, m.index), z.t.slice(m.index + 1)])
          .sort((a, b) => Math.max(...a.map((l) => l.length)) - Math.max(...b.map((l) => l.length)))[0];
        const forms = [[z.t], sp].filter((ls) => ls && Math.max(...ls.map((l) => est(l, px, 0.62))) <= zr - zl);
        for (const lines of forms) {
          const w = Math.max(...lines.map((l) => est(l, px, 0.62))), up = px * 0.85, hgt = up + (lines.length - 1) * lh + px * 0.25;
          let best = /** @type {Box | null} */ (null), bd = Infinity;
          for (let top = zt; top + hgt <= zb; top += 2) for (let left = zl; left + w <= zr; left += 2) {
            const b = /** @type {Box} */ ([left, top, left + w, top + hgt]), d = Math.hypot(left + w / 2 - cx, top + hgt / 2 - cy);
            if (d >= bd || over.some((o) => hit(b, o)) || avoid.some((o) => hit(b, o)) || out.some((o) => hit(b, o.box)) || (strict && rules.some((o) => hit(b, o)))) continue;
            best = b, bd = d;
          }
          if (best) { done = { z, x: (best[0] + best[2]) / 2, y: best[1] + up, lines, fs: px, box: best, onLine: !strict && rules.some((o) => hit(best, o)) }; break; }
        }
        if (done) break;
      }
      if (done) break;
    }
    if (done) out.push(done);
  }
  return out;
}

// ── The patient's trail on the card ──
// A tool's trail: [{ slide, name }], the slides the patient stood at before this one, in order (Mohammad, 1 Nov, "a line of where the
// patient was and where he is as the dot moves", mock B). Each is a hollow ring with its short name beside it, joined in order by a thin
// line that runs on to the dot and is drawn behind it as it glides (the dot's own path, as it went).
/** The circles [x, y, r] the zones' words and the stops' names keep out of along the trail: each ring, and the straight way from each
 *  stop to the next and from the last to the dot (every 6 px). stops and now in px. */
export function trailBoxes(/** @type {Xy[]} */ stops, /** @type {Xy | null} */ now) {
  const pts = now ? [...stops, now] : stops, out = stops.map((p) => /** @type {Circle} */ ([p.x, p.y, 10]));
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6));
    for (let k = 1; k < n; k++) out.push([a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, 5]);
  }
  return out;
}
/** Each stop's name beside its ring, at the first spot round it that lands on nothing and stays inside the plot: right, left, above,
 *  below, then the four corners, then the same a little further off. avoid: boxes [x0, y0, x1, y1] or circles [x, y, r]. A name with
 *  no clear spot is left out ([] entry null), never drawn over something. Returns [{ x, y, anchor, box } | null], y the baseline. */
export function placeStopNames(/** @type {(Xy & { name: string })[]} */ stops, /** @type {Fr} */ fr, /** @type {number} */ fs,
  /** @type {number[][]} */ avoid = []) {
  /** @type {(b: Box, o: number[]) => boolean} */
  const hit = (b, o) => (o.length === 3 ? Math.hypot(Math.max(b[0] - o[0], 0, o[0] - b[2]), Math.max(b[1] - o[1], 0, o[1] - b[3])) < o[2]
    : b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const out = /** @type {({ x: number, y: number, anchor: Anchor, box: Box } | null)[]} */ ([]), up = fs * 0.85, dn = fs * 0.25;
  for (const p of stops) {
    const w = est(p.name, fs, 0.62);
    let got = /** @type {{ x: number, y: number, anchor: Anchor, box: Box } | null} */ (null);
    for (const d of [9, 14, 20]) {
      /** @type {[number, number, Anchor][]} */
      const ways = [[d, 0, 'start'], [-d, 0, 'end'], [0, -d, 'middle'], [0, d, 'middle'], [d * 0.7, -d * 0.7, 'start'], [d * 0.7, d * 0.7, 'start'], [-d * 0.7, -d * 0.7, 'end'], [-d * 0.7, d * 0.7, 'end']];
      for (const [dx, dy, anchor] of ways) {
        const x = p.x + dx, x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
        // (Beside the ring the words' middle is level with it; above it their foot, below it their top, is d away.)
        const y = dy === 0 ? p.y + (up - dn) / 2 : dy < 0 ? p.y + dy - dn : p.y + dy + up;
        const b = /** @type {Box} */ ([x0 - 2, y - up - 2, x0 + w + 2, y + dn + 2]);
        if (b[0] < fr.L + 2 || b[2] > fr.R - 2 || b[1] < fr.T + 2 || b[3] > fr.B - 2) continue;
        if (avoid.some((o) => hit(b, o)) || out.some((o) => o && hit(b, o.box))) continue;
        got = { x, y, anchor, box: b };
        break;
      }
      if (got) break;
    }
    out.push(got);
  }
  return out;
}
