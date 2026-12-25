// @ts-check
import { monotoneSegs } from './curve-near.generated.js';
import { NODES } from '../../../engine/hales/portal/topology.js';
import { hvpgRate, ppgRate } from '../../../engine/hales/portal/pressure-cuts.js';
import { PSG, psgRate, eusValue } from '../../../engine/hv-flag.ts';
/** @import { Fp, Prof, Goal, Box, Tw, Side, LineName, Geo as FullGeo, Span, Rate } from './model.ts' */

/** @typedef {Omit<FullGeo, 'sinY'>} Geo @typedef {'gap' | 'tight' | 'stack'} BrMode */

// (anatomy.js PROFILE_PATHS[0], the stations the Patients chart draws)
const PROFILE_PATHS = [{ id: 'main', nodes: ['INT', 'CONF', 'RPV', 'SIN_R', 'CV_R', 'RHV', 'IVCS', 'RA'], names: { INT: 'Intestine', CONF: 'Portal vein', RPV: 'Portal venule', SIN_R: 'Sinusoid', CV_R: 'Central vein', RHV: 'Hepatic vein', IVCS: 'IVC', RA: 'RA' }, liver: ['RPV', 'CV_R'] }];
// (The PPG's 12 mmHg is the post-TIPS target and nothing else (Mohammad, 3 Dec 2026, ruling Q11: "The line shows only after a stent, labelled as the
// post-TIPS target (<12, Baveno VII 1.23). Never called a cut-off elsewhere."). Before a stent the PPG is rated on the engine's PPG_CUTS: amber over 5 and red
// from 10, the CSPH line, on its own number (Mohammad, 4 Dec 2026, NCPH slide 10, PPG 15.7 amber beside HVPG 3.4: "PPG should be red here cuz it's high");
// beside a stent the bracket is the PSG, green under 12 and red at 12 or over, and its label says the target.)
/** A bracket's rating: the PSG on its post-TIPS target, every other on RATE_OF; the PPG red where the HVPG shown beside it is (hvpg: that HVPG, or null where none shows).
 *  (Mohammad, 3 Dec 2026, 8:44 PM, on PPG 13.1 amber beside HVPG 11.2 red: "1", turn the PPG bracket red when the HVPG shows CSPH, so the two brackets agree.) */
export const spanRate = (/** @type {string} */ key, /** @type {string} */ name, /** @type {number} */ v, /** @type {number | null} */ hvpg = null) =>
  /** @type {Rate} */ (name === PSG.short ? psgRate(v) : key === 'ppg' && hvpg != null && Number.isFinite(hvpg) && hvpgRate(hvpg) === 'hi' ? 'hi' : RATE_OF[key](v));
/** What a bracket's label carries after its value: nothing, on every bracket. The brackets show gradients only (Mohammad, 4 Dec 2026, 10:14 AM:
 *  "remove this post tips target shit... this remains as ONLY gradients"): "PSG 10.6", as "EUS-PPG 10.2". The target stands in words and tiles, never on a bracket. */
export const spanTail = (/** @type {string} */ _name) => '';
const one = (/** @type {number} */ v) => (Math.round(v * 10) / 10).toFixed(1);
const PATH = PROFILE_PATHS[0];
export const STATIONS = PATH.nodes;
const NI = Object.fromEntries(NODES.map((n, i) => [n.id, i]));
// Short names where the full ones do not fit, then the shortest where those do not (a phone's or a Mac's card): clinical
// short forms, never an ellipsis or a full stop.
// The liver's three stations are named Pre-, Intra- and Post- on every card, one curly brace under them named sinusoidal, so they
// read as pre-, intra- and postsinusoidal and never as three sinusoidal stations (Mohammad, 19 Oct: "curly bracket underneath
// sinusoid and each x axis label is Pre Intra Post"; the hyphens and lower case, his pick the same day); the Intra- station still
// shows the wedged pressure (WHVP).
const LIVER_NAMES = /** @type {Record<string, string>} */ ({ RPV: 'Pre-', SIN_R: 'Intra-', CV_R: 'Post-' });
export const BRACE_NAME = 'sinusoidal';
export const FULL_NAMES = /** @type {Record<string, string>} */ ({ ...PATH.names, ...LIVER_NAMES });
export const SHORT_NAMES = /** @type {Record<string, string>} */ ({ INT: 'Gut', CONF: 'PV', ...LIVER_NAMES, RHV: 'HV', IVCS: 'IVC', RA: 'RA' });
export const TIGHT_NAMES = SHORT_NAMES;
// (Read aloud: the stations' own names, the wedged reading named.)
const SPOKEN = /** @type {Record<string, string>} */ ({ ...PATH.names, SIN_R: 'Sinusoid (WHVP)' });
// A station's reading where the tiles have one (so its number is the tile's), else the node's own pressure.
const AT_FP = /** @type {Record<string, string>} */ ({ INT: 'int', CONF: 'pv', SIN_R: 'whvp', CV_R: 'cv', RHV: 'fhvp', IVCS: 'ivc', RA: 'ra' });
export const SPANS = /** @type {Span[]} */ ([['hvpg', 'HVPG', 'SIN_R', 'RHV'], ['ppg', 'PPG', 'CONF', 'IVCS']]);
// The EUS-PPG's span (Mohammad, 12 Nov 2026: "we should be able to add EUS-PPG to the chart too ... keep it an option for other slides"): the left portal
// vein to the left hepatic vein, which the chart's PV and HV stations stand for. A slide asks for it with the tool's `spans` option; HVPG and PPG stay the
// default. The brackets and pills stand narrowest first (HVPG over EUS-PPG over PPG), so each nests inside the next.
const SPAN_ALL = /** @type {Span[]} */ ([SPANS[0], ['eus', 'EUS-PPG', 'CONF', 'RHV'], SPANS[1]]), SPAN_SETS = new Map([['hvpg,ppg', SPANS]]);
/** No bracket at all (a slide's `spans: []`): the raw pressures alone, for a slide that has students read them before the gradients are named
 *  (Mohammad, 13 Nov 2026). Its own list, so a chart can tell it from the default by identity. */
export const NO_SPANS = /** @type {Span[]} */ ([]);
/** The brackets a slide's `spans` option names (['hvpg', 'eus', 'ppg'] in any order, any subset, or [] for none), in the chart's order; SPANS (HVPG and
 *  PPG) where the slide sets no `spans`. The same list for the same names, so a chart can tell a changed set by identity. */
/** The brackets of a patient with a stent in (a TIPS or a DIPS): the slide's, less the HVPG. After a stent no gradient is called HVPG (the wedge and free
 *  hepatic pressures are not what is read; the PPG is): a chart never writes "HVPG 6" beside a TIPS (play-test F28, 17 Nov 2026). The same list for the same
 *  list, so a chart can tell a changed set by identity. */
const STENTED = new Map();
// (and the PPG's bracket is the PSG, the gradient across the stent, read against its post-TIPS target: hv-flag.ts PSG, F-17 and ruling Q11)
export const PSG_SPAN = /** @type {Span} */ (['ppg', PSG.short, 'CONF', 'IVCS']);
export function spansStented(/** @type {Span[]} */ list) {
  if (list === NO_SPANS || !list.some(([k]) => k === 'hvpg' || k === 'ppg')) return list;
  if (!STENTED.has(list)) STENTED.set(list, list.filter(([k]) => k !== 'hvpg').map((s) => (s[0] === 'ppg' ? PSG_SPAN : s)));
  return /** @type {Span[]} */ (STENTED.get(list));
}
/** Whether a fingerprint has a stent in (the TIPS's or the DIPS's flow is a number only for one that is). */
export const hasStent = (/** @type {Fp | null | undefined} */ fp) =>
  !!fp && (fp.stentFlow != null || fp.tipsFlow != null || fp.dipsFlow != null);   // (the engine's one PSG rule: hv-flag.ts hvpgBesideStent)
export function spansOf(/** @type {readonly string[] | null | undefined} */ keys) {
  const want = SPAN_ALL.filter(([k]) => Array.isArray(keys) && keys.includes(k)), id = want.map(([k]) => k).join(',');
  if (Array.isArray(keys) && !keys.length) return NO_SPANS;
  if (!want.length) return SPANS;
  if (!SPAN_SETS.has(id)) SPAN_SETS.set(id, want);
  return /** @type {Span[]} */ (SPAN_SETS.get(id));
}
const RATE_OF = /** @type {Record<string, (v: number) => Rate>} */ ({ hvpg: hvpgRate, eus: hvpgRate, ppg: ppgRate });   // (EUS-PPG is read on the HVPG's cut-offs; the PSG on its target: spanRate)

// The route's three zones, each on its own soft tint (Mohammad, 22 Oct: "add one that is PRE, change LIVER to INTRA, and add POST", meaning
// pre-, intra- and posthepatic; the words are written out in full so they never read as the Pre- and Post- stations under the axis): before
// the liver (Gut, PV), in it (the stations on the LIVER band that was) and after it (HV, IVC, RA). A zone's name stands in the strip over the
// plot, as wide as it can be set: on one line, else with its letters closer, else on two lines ("PRE" over "HEPATIC"), else on two with
// its letters closer; the same for all three, so no name touches another or leaves its zone. A chart too narrow even for that keeps the
// tints and no names (never a bare PRE or POST, which would read as the Pre- and Post- stations).
// 3D departure (25 Nov 2026, capture 36b7deac review item 3): the strip over the plot reads its words from src/decks/names.ts LIVER_ZONES (PREHEPATIC where they fit, else PRE / INTRA / POST),
// (Mohammad, 26 Nov: the bare PRE, INTRA and POST are obvious; the Before / In / After the liver the review suggested was not wanted.)
export const ZONES = [
  { cls: 'ppf-zone ppf-pre', one: 'PREHEPATIC', top: 'PRE' },
  { cls: 'ppf-zone ppf-liver', one: 'INTRAHEPATIC', top: 'INTRA' },
  { cls: 'ppf-zone ppf-post', one: 'POSTHEPATIC', top: 'POST' }];
export const ZONE_SECOND = 'HEPATIC';
const ZONE_LOOK = ['prof.zone.pre', 'prof.zone.liver', 'prof.zone.post'];   // (the look of each zone's tint, in ZONES' order)
export const ZONE_GAP = 4;
/** The stations each zone covers: [first, last] indexes (none where the path has no liver). */
export function zoneSpans() {
  const i0 = STATIONS.indexOf(PATH.liver[0]), i1 = STATIONS.indexOf(PATH.liver[1]);
  return /** @type {[number, number][]} */ (i0 < 1 || i1 < i0 || i1 >= STATIONS.length - 1 ? [] : [[0, i0 - 1], [i0, i1], [i1 + 1, STATIONS.length - 1]]);
}
// (A name's width: the text and, unless tight, the style's letter-spacing, .06 em a letter: styles/app.css .ppf-zone.)
// (Up to ZONE_MAX px the names are set in the chart's own type, as ever. Past it, on the six ladders' larger charts (Mohammad, 26 Oct: bigger
// type in each chart), they ease down towards ZONE_MIN: the strip over the plot stays one short line, the readings, the stations and the
// brackets grow and the plot does not give up two lines of height to three captions. The numbers (profileGeo's zb, hdr) follow zoneSize.)
export const ZONE_MAX = 16, ZONE_MIN = 13;
/** The room kept over the zones' names, between the band's top edge and the tops of the capitals, in zone-name em (Mohammad, 27 Oct: "the space above is
 *  tight, needs some margin above PRE, INTRA, POSThepatic"): 0.5 em, about 8 px. */
export const ZONE_TOP = 0.5;
export const zoneSize = (/** @type {number} */ f) => (f <= ZONE_MAX ? f : Math.max(ZONE_MIN, ZONE_MAX - (f - ZONE_MAX) * 0.75));
const zoneW = (/** @type {string} */ t, /** @type {number} */ f, /** @type {Tw} */ tw, /** @type {boolean} */ tight) => (zoneSize(f) / f) * (tw(t, 600) + (tight ? 0 : 0.06 * f * t.length));
/** The lines of zone k's name: one, or two ("PRE" over "HEPATIC"). */
const zoneLines = (/** @type {number} */ k, /** @type {number} */ lines) => (lines === 2 ? [ZONES[k].top, ZONE_SECOND] : [ZONES[k].one]);
/** How the three names are set in a chart whose stations stand slot px apart, in type f px: { lines: 1 | 2, tight } (tight: letters closer),
 *  or { lines: 0 } where none fits, each name at least ZONE_GAP px inside its own zone's width. Judged from the chart's width and type
 *  alone, so a chart never changes with its numbers. tw(t, weight): a text's width in px. */
export function zoneFit(/** @type {number} */ slot, /** @type {number} */ f, /** @type {Tw} */ tw) {
  const sp = zoneSpans();
  for (const [lines, tight] of /** @type {[number, boolean][]} */ ([[1, false], [1, true], [2, false], [2, true]])) {
    if (sp.every(([a, b], k) => Math.max(...zoneLines(k, lines).map((t) => zoneW(t, f, tw, tight))) + ZONE_GAP <= slot * (b - a + 1))) return { lines, tight };
  }
  return { lines: 0, tight: false };
}
/** The boxes the zone names take over the plot of the chart G (profileGeo), 2 px clear all round: what values, line names and brackets keep out of. */
export function zoneBoxes(/** @type {Geo} */ G, /** @type {Tw} */ tw) {
  const { f, zone } = G, zf = zoneSize(f), cap = 0.72 * zf;
  return zone.lines ? zoneSpans().map(([a, b], k) => {
    const m = (G.x(a) + G.x(b)) / 2, hw = Math.max(...zoneLines(k, zone.lines).map((t) => zoneW(t, f, tw, zone.tight))) / 2;
    return /** @type {Box} */ ([m - hw - 2, m + hw + 2, G.T - G.zb - cap - (zone.lines === 2 ? 1.05 * zf : 0) - 2, G.T - G.zb + 2]);
  }) : [];
}

// Where the resistance is, hatched red as the old ladder had it (Mohammad, 21 Oct: "can we add that red block thing that showed where
// the resistance is?"): each stretch from the portal vein on where the pressure falls more than BLOCK_FALL mmHg (the old ladder's
// rule), the block standing on the column of the station the pressure falls from (Mohammad, 22 Oct: "highlight the Pre number/column
// rather than in between"; so the fall from Pre- to Intra- marks Pre-, from Intra- to Post- marks Intra-, from the portal vein to Pre-
// marks the portal vein, and so on), hanging from the reading down to the level of the one it falls to. Where no stretch falls that
// much but the right atrium stands more than BLOCK_FALL over the healthy one, the pressure is held up past it, by the heart: the RA's
// own column, from its reading to zero (the old ladder's block on the RA). The reading, the line and the names are drawn over the
// block, so they stay whole. A healthy chart shows none. (The gut's own stretch, its capillaries to the portal vein, is never a block.)
export const BLOCK_FALL = 4;
/** The blocks of profile p (hl: the healthy one, or null): each stretch's first station index, the last station's for the heart. */
export function blocksOf(/** @type {Prof | null} */ p, /** @type {Prof | null} */ hl) {
  if (!p) return [];
  const out = /** @type {number[]} */ ([]), n = p.v.length - 1;
  for (let i = STATIONS.indexOf('CONF'); i < n; i++) if (p.v[i] - p.v[i + 1] > BLOCK_FALL) out.push(i);
  if (!out.length && hl && p.v[n] - hl.v[n] > BLOCK_FALL) out.push(n);
  return out;
}
/** A block's width: centred on its station's column, as wide as the widest reading (two digits) with NUM_PAD + 3 px each side, so every
 *  block is as wide as the next and a reading's digits changing never moves an edge; never past its column's edge. → [x0, x1] */
export function blockSpan(/** @type {number} */ cx, /** @type {number} */ slot, /** @type {Tw} */ tw) {
  const hw = Math.min(tw('00', 700) / 2 + NUM_PAD + 3, slot / 2 - 3);
  return /** @type {[number, number]} */ ([cx - hw, cx + hw]);
}
/** Block i's box on the chart G (profileGeo) for profile p ({ v, top }): on station i's column, around its reading (NUM_PAD px over it)
 *  and down to the level of the next reading (the heart's: down to zero). → [x0, x1, y0, y1] */
export function blockBox(/** @type {Geo} */ G, /** @type {Tw} */ tw, /** @type {{ v: number[], top: number }} */ p, /** @type {number} */ i) {
  const { f } = G, n = p.v.length - 1, yg = (/** @type {number} */ v) => G.Z - (G.Z - G.T) * Math.max(0, Math.min(v, p.top)) / p.top;
  const [x0, x1] = blockSpan(G.x(i), G.slot, tw), y0 = yg(p.v[i]) - 0.36 * f - NUM_PAD;
  return /** @type {Box} */ ([x0, x1, y0, i >= n ? Math.max(y0 + 4, G.Z) : Math.max(y0 + 4, yg(p.v[i + 1]) + 0.36 * f)]);
}

/** A fingerprint's profile: the eight stations' pressures (mmHg) in order, and its HVPG, EUS-PPG and PPG as the tiles give them (the EUS-PPG NaN where the engine
 *  says it cannot be taken: a valid 0 stays 0, hv-flag.ts eusValue); null without a fingerprint. */
export function profileOf(/** @type {Fp | null | undefined} */ fp) {
  if (!fp) return null;
  const P = fp.at?.P;
  const v = STATIONS.map((n) => { const k = AT_FP[n], x = k && Number.isFinite(fp[k]) ? fp[k] : P ? P[NI[n]] : NaN; return Number.isFinite(x) ? +(/** @type {number} */ (x)) : NaN; });
  if (v.some((x) => !Number.isFinite(x))) return null;
  return { v, hvpg: /** @type {number} */ (fp.hvpg), eus: eusValue(fp) ?? NaN, ppg: /** @type {number} */ (fp.ppg) };
}

/** The instrument drawn once at its own size (w0 px wide, type f0) and scaled down as one piece to the room W it has: k, never above 1. Its type
 *  stays 12 px at least on the screen: where k would take it under, the picture is drawn in type larger by s (the chart's own layout then keeps
 *  everything clear at that size) and scaled by the same k, so the words come to 12 and the rest is the instrument's. (six site ladders) */
export function chartScale(/** @type {number} */ W, /** @type {number} */ w0, /** @type {number} */ f0, floor = 12.02) {
  const k = Math.min(1, W / w0);
  return { k, s: Math.max(1, floor / (f0 * k)) };
}

/** The axis's top: the highest point of the lines drawn, up to the next 5 (10 over 40), at least 15. */
export const axisTop = (/** @type {(Prof | null | undefined)[]} */ ...lines) => {
  const top = Math.max(15, .../** @type {Prof[]} */ (lines.filter(Boolean)).flatMap((l) => l.v));
  const step = top > 40 ? 10 : 5;
  return Math.ceil(top / step - 1e-9) * step;
};

/** How the station names fit slots px apart, each centred under its own dot on one row: the full names, else the short
 *  ones, else the shortest, each name at least NAME_GAP px from the next; else the shortest eased apart along the row, no
 *  name more than a quarter slot off its dot (nearer its own than its neighbour's); else the wedge station's name alone on
 *  a second row under its dot; two staggered rows only where even that touches (narrower than any card draws it).
 *  tw: a text's width in px. → { names, rows, dx, low } (dx: each name's shift from its dot, px; low: on the second row) */
export const NAME_GAP = 6;
export function nameFit(/** @type {number} */ slot, /** @type {(t: string) => number} */ tw) {
  const [full, short, tight] = [FULL_NAMES, SHORT_NAMES, TIGHT_NAMES].map((m) => STATIONS.map((n) => m[n]));
  const all = STATIONS.map((_, i) => i), none = all.map(() => false), M = slot / 4;
  // The shifts that keep the names at idx (one row, in order) NAME_GAP apart, none more than M off its dot: each pair too
  // close moves apart, half each, until every pair clears; null where they cannot. ease0: centred only.
  const lackOf = (/** @type {string[]} */ ns, /** @type {number[]} */ idx, /** @type {number[]} */ dx, /** @type {number} */ k) =>
    (tw(ns[idx[k - 1]]) + tw(ns[idx[k]])) / 2 + NAME_GAP - (slot * (idx[k] - idx[k - 1]) + dx[k] - dx[k - 1]);
  const clear = (/** @type {string[]} */ ns, /** @type {number[]} */ idx, /** @type {number[]} */ dx) => idx.every((_, k) => !k || lackOf(ns, idx, dx, k) <= 1e-9);
  const ease = (/** @type {string[]} */ ns, /** @type {number[]} */ idx, /** @type {number} */ m) => {
    const dx = idx.map(() => 0);
    for (let it = 0; it < 200 && m && !clear(ns, idx, dx); it++) {
      for (let k = 1; k < idx.length; k++) {
        const lack = lackOf(ns, idx, dx, k);
        if (lack <= 0) continue;
        const a = Math.min(lack / 2, dx[k - 1] + m), b = Math.min(lack - a, m - dx[k]);
        dx[k - 1] -= a + Math.min(lack - a - b, dx[k - 1] - a + m); dx[k] += b;
      }
    }
    return clear(ns, idx, dx) ? dx : null;
  };
  const full1 = (/** @type {number[]} */ dx) => all.map((i) => dx[i]);
  for (const names of [full, short, tight]) if (ease(names, all, 0)) return { names, rows: 1, dx: all.map(() => 0), low: none };
  let dx = ease(tight, all, M);
  if (dx) return { names: tight, rows: 1, dx: full1(dx), low: none };
  // (The wedge station's name alone on a second row under its dot, the rest eased on the first.)
  const si = STATIONS.indexOf('SIN_R'), rest = all.filter((i) => i !== si);
  dx = ease(tight, rest, M);
  if (dx) { const out = all.map(() => 0); rest.forEach((i, k) => { out[i] = dx[k]; }); return { names: tight, rows: 2, dx: out, low: all.map((i) => i === si) }; }
  return { names: tight, rows: 2, dx: all.map(() => 0), low: all.map((i) => i % 2 === 1) };
}

/** The chart's layout for w × h px in type f px: margins, the plot, the name rows and the liver's brace under them. A bracket
 *  whose label fits on one line inside it is one line tall; one too short for that stands its name over its value inside it
 *  (judged from the widest value, 00.0, so nothing changes height while the numbers ease). inside: the HVPG and PPG brackets
 *  stand in the plot where placeBrackets finds them room; else (band) the plot keeps a band at its foot for them, under its zero
 *  line and over its axis, the PPG's lowest. B: the axis; Z: the zero line (B when inside). need: the height the chart takes with
 *  its plot at its smallest, the band kept. */
export function profileGeo(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ f, /** @type {Tw} */ tw, inside = false, spans = SPANS) {
  const L = Math.ceil(tw('30') + 12), R = w - 10, slot = (R - L) / STATIONS.length, fit = nameFit(slot, tw);
  // (The plot starts a little over 1.4 em under the chart's top: the zones' tints rise over it in a strip that carries their names, the card
  // title stands above the chart in the card's header, and no key row is kept (the healthy line is named on itself, the unit sits in the
  // bottom row). Mohammad, 21 Oct: "better compaction or less wasted space on top". The layouts' box heights (styles/app.css --prof-h) are
  // shorter by the 1.6 em this gave back, so the plot keeps (nearly) its height. The names' baseline zb stands over the plot clear of a
  // reading at the plot's top, and of a block hanging from one (its box and its halo, 2 px over them), so a name never touches them. One line of names, or two where the narrowest
  // zone cannot hold its name; none where even that does not fit, the strip then only a lip over the readings.)
  const zone = zoneFit(slot, f, tw), zb = 0.36 * f + 6, zf = zoneSize(f), hdr = zone.lines ? zb + (0.84 + ZONE_TOP) * zf + (zone.lines === 2 ? 1.05 * zf : 0) : 0.36 * f + 4;
  const T = 0.2 * f + hdr, nameH = fit.rows * 1.25 * f + 0.4 * f;
  const brFit = spans.map(([, name, a, b]) => bracketFit(slot * (STATIONS.indexOf(b) - STATIONS.indexOf(a)), name, tw, f));
  const brMode = brFit.map((q) => q.mode), brFs = brFit.map((q) => q.fs);
  const half = brMode.map((m) => (m === 'stack' ? 0.91 : 0.36) * f + 1), bandH = spans.length ? 2 * BR_PAD + (spans.length - 1) * BR_GAP + 2 * half.reduce((a, b) => a + b, 0) : 0, band = inside ? 0 : bandH;   // (no brackets: no band)
  // (The liver's brace and its name under the names: the brace 0.55 em deep, its name's baseline 1 em under its tip.)
  const braceH = 1.85 * f;
  const B = Math.max(T + 3 * f + band, h - nameH - braceH - 0.5 * f), n = spans.length, yLast = n ? B - BR_PAD - half[n - 1] : B;
  const x = (/** @type {number} */ i) => L + slot * (i + 0.5);
  return /** @type {Geo} */ ({ w, h, f, L, R, T, B, Z: B - band, slot, x, fit, brMode, brFs, inside, spans, zone, zb, hdr, need: T + 3 * f + bandH + nameH + braceH + 0.5 * f,
    braceY: B + nameH - 0.1 * f,
    nameX: (i) => x(i) + fit.dx[i], nameY: (i) => B + 1.05 * f + (fit.low[i] ? 1.25 * f : 0),
    // (Row k's bar, the last row at the foot of the band and each row over it by its own half, a gap and the half under it.)
    brY: (k) => { let y = yLast; for (let j = n - 1; j > k; j--) y -= half[j] + BR_GAP + half[j - 1]; return y; } });
}

/** The lines as fine polylines (the smooth curves drawn, not their chords), for the labels to keep clear of. */
export function curveRuns(/** @type {number[][][]} */ lines) {
  return lines.map((pts) => {
    const segs = monotoneSegs(pts);
    if (!segs) return pts;
    const out = [pts[0]];
    for (const [x0, y0, ax, ay, bx, by, x1, y1] of segs) for (let k = 1; k <= 10; k++) {
      const t = k / 10, u = 1 - t;
      out.push([u * u * u * x0 + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * x1, u * u * u * y0 + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * y1]);
    }
    return out;
  });
}

/** Does the segment [x0, y0]–[x1, y1] enter the box [bx0, bx1, by0, by1]? (Clipped to the box's x span, then its y span.) */
/** @param {number[]} a @param {number[]} b @param {number[]} box */
function segHits([x0, y0], [x1, y1], [bx0, bx1, by0, by1]) {
  if (Math.max(x0, x1) < bx0 || Math.min(x0, x1) > bx1 || Math.max(y0, y1) < by0 || Math.min(y0, y1) > by1) return false;
  if (x1 === x0) return true;
  const yAt = (/** @type {number} */ x) => y0 + (y1 - y0) * (x - x0) / (x1 - x0), xa = Math.max(Math.min(x0, x1), bx0), xb = Math.min(Math.max(x0, x1), bx1);
  const ya = yAt(xa), yb = yAt(xb);
  return Math.max(ya, yb) >= by0 && Math.min(ya, yb) <= by1;
}

/** Do the segments a–b and c–d cross? */
/** @param {number[]} a @param {number[]} b @param {number[]} c @param {number[]} d */
function segsCross([ax, ay], [bx, by], [cx, cy], [dx, dy]) {
  /** @type {(px: number, py: number, qx: number, qy: number, rx: number, ry: number) => number} */
  const o = (px, py, qx, qy, rx, ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return o(ax, ay, bx, by, cx, cy) * o(ax, ay, bx, by, dx, dy) < 0 && o(cx, cy, dx, dy, ax, ay) * o(cx, cy, dx, dy, bx, by) < 0;
}

/** A placer for labels: boxes [x0, x1, y0, y1] (each a word with its halo) inside [top, bottom], [gx, gy] clear of every
 *  box placed before and 1.5 px clear of the given obstacles, and clear of the lines (runs: polylines, each with its weight:
 *  the slide's own line 4, the others 1) by pad px. free(b): nothing in the way; lineCost(b): the weight of the lines it
 *  touches; cost(b): that, or Infinity where it may not go (out of bounds, on a word or a mark). */
export function labelPlacer(/** @type {number[][][]} */ runs, /** @type {number[][]} */ obstacles, /** @type {number} */ top, /** @type {number} */ bottom,
  /** @type {number[]} */ weights = [], [gx, gy] = [3, 2], pad = 1.2) {
  const segs = runs.flatMap((l, k) => l.slice(1).map((p, i) => /** @type {[number[], number[], number]} */ ([l[i], p, weights[k] ?? 1])));
  const boxes = /** @type {number[][]} */ ([]);
  const lineCost = (/** @type {number[]} */ b) => {
    const e = [b[0] - pad, b[1] + pad, b[2] - pad, b[3] + pad], hit = new Set();
    for (const [p, q, wt] of segs) if (!hit.has(wt) && segHits(p, q, e)) hit.add(wt);
    return [...hit].reduce((a, w) => a + w, 0);
  };
  const near = (/** @type {number[]} */ b) => boxes.some((o) => b[0] < o[1] + gx && o[0] < b[1] + gx && b[2] < o[3] + gy && o[2] < b[3] + gy)
    || obstacles.some((o) => b[0] < o[1] + 1.5 && o[0] < b[1] + 1.5 && b[2] < o[3] + 1.5 && o[2] < b[3] + 1.5);
  const cost = (/** @type {number[]} */ b) => (b[2] < top || b[3] > bottom || near(b) ? Infinity : lineCost(b));
  // (Where no place may be had: how much it overlaps, counting the gaps, so the least crowded one can be taken.)
  const ov = (/** @type {number[]} */ b, /** @type {number[]} */ o, /** @type {number} */ g, /** @type {number} */ h) =>
    Math.max(0, Math.min(b[1], o[1]) - Math.max(b[0], o[0]) + g) * Math.max(0, Math.min(b[3], o[3]) - Math.max(b[2], o[2]) + h);
  const crowd = (/** @type {number[]} */ b) => (b[2] < top || b[3] > bottom ? 1e9 : 0) + boxes.reduce((a, o) => a + ov(b, o, gx, gy), 0) + obstacles.reduce((a, o) => a + ov(b, o, 2, 2), 0);
  return { boxes, cost, crowd, lineCost, free: (/** @type {number[]} */ b) => cost(b) === 0, take(/** @type {number[]} */ b) { boxes.push(b); } };
}

/** Where each value goes: the nearest place to its dot that touches no line (its own, the others, the axis), no other
 *  word and no mark, and that is clearly nearer its own dot than any other point; tried above it, under it and beside it,
 *  at its own height or a little up or down, and shifted along. The values with the fewest such places choose first.
 *  Where a value has none, it sits right beside its own dot across its OWN line only (its halo breaking the line), else
 *  in the least crowded place. pts: [[x, y]] of the line, others: other lines' points, extra: [[x, y]] points off the line
 *  with a value (labels follows pts then extra), dots: [x, y, r], obstacles: more boxes to keep clear of, axis: the
 *  axis line's y. → [{ s: -1 above | 1 under | 0 beside, dx, by }]: the value's middle dx from its point, its baseline
 *  by under it.
 * @param {number[][]} pts @param {number[][][]} others @param {string[]} labels @param {number} f @param {(t: string) => number} tw @param {number} top
 * @param {{ bottom?: number, left?: number, right?: number, extra?: number[][], dots?: number[][], dotR?: number, obstacles?: number[][], axis?: number|null }} [opts]
 */
export function valueSides(pts, others, labels, f, tw, top, { bottom = Infinity, left = -Infinity, right = Infinity, extra = [], dots = [], dotR = 0.36 * f, obstacles = [], axis = null } = {}) {
  const lines = [...curveRuns([pts, ...others]), ...(axis == null ? [] : [[[left - 50, axis], [right + 50, axis]]])];
  // (The ceiling holds the digits' ink: their 2 px halo, which draws nothing, may cross it. A value whose dot stands at the
  // very top of the plot (schistosomiasis' gut, 24.1 of 25, on the Mac card) keeps its place over the dot.)
  const all = [...pts, ...extra], cap = 0.72 * f, halo = 2, between = curveRuns(others);
  const place = labelPlacer(lines, [...dots.map(([x, y, r]) => [x - r + 1, x + r - 1, y - r + 1, y + r - 1]), ...obstacles], top - halo, bottom,
    [4, ...others.map(() => 1), 2]);
  // (A word's box: its digits' ink and halo, the baseline by under the point.)
  const boxOf = (/** @type {number} */ i, /** @type {number} */ dx, /** @type {number} */ by) => {
    const [x, y] = all[i], wd = tw(labels[i]) / 2; return [x + dx - wd - halo, x + dx + wd + halo, y + by - cap - halo, y + by + halo]; };
  const mid = (/** @type {number[]} */ b) => [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2];
  // (Clearly its own: its middle at most 0.8 of the way to any other point.)
  const mine = (/** @type {number} */ i, /** @type {number[]} */ b) => { const [cx, cy] = mid(b), d = Math.hypot(cx - all[i][0], cy - all[i][1]);
    return all.every(([ox, oy], j) => j === i || d <= 0.8 * Math.hypot(cx - ox, cy - oy)); };
  const cands = (/** @type {number} */ i) => {
    const wd = tw(labels[i]) / 2, r = dotR + 1.8, st = 0.3 * f, out = /** @type {{ s: number, dx: number, by: number, pen: number }[]} */ ([]);
    // (Shifted along in sixteenths of its width: on the Mac card's cirrhosis patient the confluence value clears the right
    // portal vein's by 3.7 px at nine sixteenths and misses it by 0.1 px at a half.)
    for (let k = 0; k <= 5; k++) for (const sx of [0, ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24].flatMap((m) => [m / 16, -m / 16])]) {
      out.push({ s: -1, dx: sx * wd, by: -r - halo - k * st, pen: 0 });
      out.push({ s: 1, dx: sx * wd, by: r + cap + halo + k * st, pen: 0.25 * f });
    }
    for (let k = -5; k <= 5; k++) for (const sd of [1, -1]) {
      out.push({ s: 0, dx: sd * (r + 1 + wd + halo), by: 0.36 * f + k * st, pen: 0.4 * f });
      out.push({ s: 0, dx: sd * (r + 10 + wd + halo), by: 0.36 * f + k * st, pen: 0.8 * f });   // (past a mark beside it)
    }
    // (A place with another line between the value and its dot reads as that line's: never a clear place, and in the
    // fallbacks after every other.)
    const across = (/** @type {number[]} */ b) => { const [x, y] = all[i], [cx, cy] = mid(b), q = [Math.max(b[0], Math.min(x, b[1])), Math.max(b[2], Math.min(y, b[3]))];
      return cx === x && cy === y ? false : between.some((l) => l.slice(1).some((p, k) => segsCross(l[k], p, [x, y], q))); };
    return out.map((c) => ({ ...c, b: boxOf(i, c.dx, c.by) })).filter((c) => c.b[0] >= left && c.b[1] <= right)
      .map((c) => ({ ...c, x: across(c.b) })).map((c) => ({ ...c, d: Math.hypot(...mid(c.b).map((v, k) => v - all[i][k])) + c.pen + (c.x ? 10 * f : 0) })).sort((a, b) => a.d - b.d);
  };
  const C = all.map((_, i) => cands(i));
  const ok = (/** @type {number} */ i, /** @type {{ x: boolean, b: number[] }} */ c) => !c.x && mine(i, c.b) && place.cost(c.b) === 0;
  const S = C.map((cs, i) => cs.filter((c) => ok(i, c)).slice(0, 80));
  const order = all.map((_, i) => i).filter((i) => S[i].length).sort((a, b) => S[a].length - S[b].length || a - b);
  const rest = all.map((_, i) => i).filter((i) => !S[i].length);
  const sides = /** @type {{ s: number, dx: number, by: number, box: number[], tier: number, across: boolean }[]} */ ([]);
  // (First every value in a clear place at once: the fewest choices first, each nearest first, stepping back where a
  // later one finds none left.)
  let steps = 0;
  /** @type {(k: number, order: number[]) => boolean} */
  const fit = (k, order) => {
    if (k === order.length) return true;
    const i = order[k];
    for (const c of S[i]) {
      if (++steps > 20000) return false;
      if (place.cost(c.b) !== 0) continue;
      place.take(c.b);
      // (A place that leaves a later value no clear place of its own is not tried further: on a Mac card where three lines
      // meet at the right, a value over its dot can hem in its three neighbours, and the search ran out of steps finding out.)
      if (order.slice(k + 1).some((j) => !S[j].some((o) => place.cost(o.b) === 0))) { place.boxes.pop(); continue; }
      sides[i] = { s: c.s, dx: c.dx, by: c.by, box: c.b, tier: 0, across: c.x };
      if (fit(k + 1, order)) return true;
      place.boxes.pop();
    }
    return false;
  };
  let placed = fit(0, order), giveUp = /** @type {number[]} */ ([]);
  // (Where they cannot all have one, every value but one does, the one with the most choices given up first; it then takes
  // the best place left.)
  for (let j = order.length - 1; !placed && j >= 0; j--) {
    place.boxes.length = 0; steps = 0;
    if (fit(0, order.filter((_, k) => k !== j))) { placed = true; giveUp = [order[j]]; }
  }
  if (!placed) { place.boxes.length = 0; giveUp = order; }
  for (const i of [...giveUp, ...rest]) {
    let c = C[i].find((c) => ok(i, c)), tier = 0;
    // (No clear place, as where three lines crowd a small chart: across its own line only, right by its dot; else across
    // the axis too, under its dot; else across another line, clear of every word; else the least crowded.)
    const by = (/** @type {(typeof C)[number][number]} */ c) => !c.x && Math.hypot(...mid(c.b).map((v, k) => v - all[i][k])) < 1.9 * f && mine(i, c.b);
    if (!c) { tier = 1; c = C[i].find((c) => by(c) && place.cost(c.b) === 4); }
    if (!c) { tier = 2; c = C[i].find((c) => by(c) && [2, 6].includes(place.cost(c.b))); }
    // (Across a line, clear of every word, on its own dot's side of the others: a value past another line reads as its.)
    const far = (/** @type {(typeof C)[number][number]} */ c) => place.cost(c.b) + (c.x ? 100 : 0);
    /** @type {(a: (typeof C)[number][number]|undefined, c: (typeof C)[number][number]) => (typeof C)[number][number]} */
    const pickFar = (a, c) => (!a || far(c) < far(a) ? c : a);
    if (!c) { tier = 3; c = C[i].filter((c) => mine(i, c.b) && Number.isFinite(place.cost(c.b))).reduce(pickFar, undefined); }
    if (!c) tier = 4;
    c ??= C[i].reduce((a, c) => (place.crowd(c.b) + (mine(i, c.b) ? 0 : 1e7) + place.lineCost(c.b) * 1e6 < place.crowd(a.b) + (mine(i, a.b) ? 0 : 1e7) + place.lineCost(a.b) * 1e6 ? c : a), C[i][0]);
    place.take(c.b);
    sides[i] = { s: c.s, dx: c.dx, by: c.by, box: c.b, tier, across: c.x };
  }
  return sides;
}

/** The SVG path of the smooth line through pts (monotone: never overshoots a station). */
export function smoothD(/** @type {number[][]} */ pts) {
  const segs = monotoneSegs(pts), p = (/** @type {number} */ x, /** @type {number} */ y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  if (!segs) return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${p(x, y)}`).join('');
  return `M${p(pts[0][0], pts[0][1])}` + segs.map(([, , ax, ay, bx, by, x1, y1]) => `C${p(ax, ay)} ${p(bx, by)} ${p(x1, y1)}`).join('');
}

/** A bracket's label, always between its two ends (x0, x1): centred with a gap in the bar where it fits with 8 px of bar each
 *  side ('gap'); else centred between the ends with the bar left out, 4 px clear of each end ('tight'); else its name over its
 *  value, centred, the bar broken round the wider of the two where there is room ('stack'). wd: the label's width on one line;
 *  parts: the name's and the value's widths. → { mode, x (its middle), gap: [x0, x1] (where the bar breaks) | null } */
export const BR_CLEAR = 4;
export function bracketLabel(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ wd, parts = [wd, 0]) {
  const m = (x0 + x1) / 2, span = x1 - x0;
  if (span - wd >= 26) return { mode: /** @type {const} */ ('gap'), x: m, gap: [m - wd / 2 - 5, m + wd / 2 + 5] };
  if (wd <= span - 2 * BR_CLEAR) return { mode: /** @type {const} */ ('tight'), x: m, gap: [x0, x1] };
  const ws = Math.max(...parts);
  return { mode: /** @type {const} */ ('stack'), x: m, gap: ws + 20 <= span ? [m - ws / 2 - 5, m + ws / 2 + 5] : [x0, x1] };
}

/** How a bracket span px long lays out its label (judged from the widest value, 00, so nothing changes while the numbers ease):
 *  on one line with the bar each side, at the chart's type size f or smaller; else on one line with the bar left out; never under BR_MIN px (Mohammad,
 *  19 Oct: "HVPG can fit in one line inside the bracket, can make it smaller text"); else its name over its value at f.
 *  tw(t, weight): a text's width at f. → { mode (bracketLabel's), fs (the label's type size, px) } */
export const BR_MIN = 12;
export function bracketFit(/** @type {number} */ span, /** @type {string} */ name, /** @type {(t: string, weight?: number) => number} */ tw, /** @type {number} */ f) {
  const tail = spanTail(name), wd = tw(`${name} 00.0${tail}`, 700), parts = [tw(name, 600), tw(`00.0${tail}`, 700)];
  const at = (/** @type {number} */ fs) => bracketLabel(0, span, wd * fs / f, parts.map((q) => q * fs / f)).mode;
  // (The bar showing each side of it first, as the PPG's does, in smaller type where that keeps it (Mohammad, 19 Oct: "the bracket
  // horizontal lines should show for HVPG, if not make it a bit smaller"); else between the ends with the bar left out. Each the
  // largest size, to a tenth of a px, that does it.)
  const size = (/** @type {number} */ room) => Math.min(f, Math.floor(10 * f * room / wd) / 10);
  const fs = size(span - 26);
  if (fs >= BR_MIN && at(fs) === 'gap') return { mode: /** @type {const} */ ('gap'), fs };
  // (Too short for 8 px of bar each side of the widest value even at BR_MIN px: the size that keeps BAR_MIN px each side of it, or
  // BR_MIN px, the smallest, so the bar still shows each side of the values that leave it room (oneLineGap; Mohammad, 19 Oct, on
  // 8ebf324: "still no bracket on HVPG").)
  const small = Math.max(BR_MIN, size(span - 2 * (LABEL_PAD + BAR_MIN)));
  if (at(small) !== 'stack') return { mode: /** @type {const} */ ('tight'), fs: small };
  return { mode: /** @type {const} */ ('stack'), fs: f };
}

/** Where the bar of a bracket from x0 to x1 breaks round a one-line label lw px wide, centred: LABEL_PAD px each side of it, the bar
 *  drawn where BAR_MIN px of it or more shows each side; else [x0, x1] (no bar, the ends only). */
export const LABEL_PAD = 5, BAR_MIN = 4;
export function oneLineGap(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ lw) {
  const m = (x0 + x1) / 2;
  return (x1 - x0 - lw) / 2 - LABEL_PAD >= BAR_MIN ? [m - lw / 2 - LABEL_PAD, m + lw / 2 + LABEL_PAD] : [x0, x1];
}

/** A curly brace from xa to xb, its back at y0 and its tip d under it at the middle. */
export function braceD(/** @type {number} */ xa, /** @type {number} */ xb, /** @type {number} */ y0, /** @type {number} */ d) {
  const m = (xa + xb) / 2, r = Math.min(d, (xb - xa) / 8), y1 = y0 + d / 2, p = (/** @type {number} */ x, /** @type {number} */ y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return `M${p(xa, y0)}Q${p(xa, y1)} ${p(xa + r, y1)}L${p(m - r, y1)}Q${p(m, y1)} ${p(m, y0 + d)}Q${p(m, y1)} ${p(m + r, y1)}L${p(xb - r, y1)}Q${p(xb, y1)} ${p(xb, y0)}`;
}

/** (Legacy: the chart writes each value on its dot, numberSides, clear of the zones' names by the strip's own height; this is where the values
 *  would stand beside their dots, kept as the placer's checks use it, with the old LIVER word's box as its one obstacle.)
 *  Where the values go on the chart G (profileGeo) for the profile goal, with the healthy line hl and the earlier one bf
 *  (profiles or null): valueSides's answer. tw(t, weight): a text's width in px. */
export function placeValues(/** @type {Geo} */ G, /** @type {Tw} */ tw, /** @type {Goal} */ goal, /** @type {Prof | null} */ hl, /** @type {Prof | null} */ bf) {
  const { f } = G, dotR = Math.max(4, 0.36 * f);
  const yg = (/** @type {number} */ v) => G.Z - (G.Z - G.T) * Math.max(0, Math.min(v, goal.top)) / goal.top,
    ptsG = (/** @type {Prof} */ p) => p.v.map((v, i) => [G.x(i), yg(v)]);
  // (The strip over the liver's band, where its name stands, stays clear of values.)
  const i0 = STATIONS.indexOf(PATH.liver[0]), i1 = STATIONS.indexOf(PATH.liver[1]), cap = 0.72 * f, lw = (tw('LIVER', 600) + 0.3 * f) / 2;
  const overWords = i0 >= 0 ? [[(G.x(i0) + G.x(i1)) / 2 - lw - 2, (G.x(i0) + G.x(i1)) / 2 + lw + 2, G.T - 0.35 * f - cap - 2, G.T - 0.35 * f + 2]] : [];
  const pg = ptsG(goal);
  return valueSides(pg, /** @type {Prof[]} */ ([hl, bf].filter(Boolean)).map(ptsG), goal.v.map(one), f, (t) => tw(t), G.T - 1.3 * f,
    { bottom: G.Z, axis: G.Z, left: G.L + 2, right: G.R + 8, dotR, obstacles: overWords, dots: pg.map(([x, yy]) => [x, yy, dotR + 1]) });
}

/** Each station's value written where its dot would be, a whole number (Mohammad, 19 Oct: "use whole numbers here and put them
 *  instead of the dots with clearance around them"): the line stops NUM_PAD px short of it. → the sides placeValues would give,
 *  each value centred on its point, with its box. */
export const NUM_PAD = 4;
export const whole = (/** @type {number} */ v) => String(Math.round(v));
export function numberSides(/** @type {Geo} */ G, /** @type {Tw} */ tw, /** @type {Goal} */ goal) {
  const { f } = G, yg = (/** @type {number} */ v) => G.Z - (G.Z - G.T) * Math.max(0, Math.min(v, goal.top)) / goal.top;
  return goal.v.map((v, i) => {
    const x = G.x(i), y = yg(v), hw = tw(whole(v), 700) / 2;
    return { s: 0, dx: 0, by: 0.36 * f, box: /** @type {Box} */ ([x - hw, x + hw, y - 0.36 * f, y + 0.36 * f]) };
  });
}

/** A case's HVPG and PPG for a phone's pills (Mohammad, 23 Oct: "for the phone view, it should have the HVPG PPG pills"): [{ k, name, v, rate }],
 *  HVPG first, each v the whole mmHg the chart's bracket and pill read and rate the rating of the same cut-offs (spanRate), so a
 *  case's pills tint as the chart's do. [] where the fingerprint has no profile. */
export function pillReadings(/** @type {Fp | null | undefined} */ fp) {
  const p = profileOf(fp);
  return p ? (hasStent(fp) ? spansStented(SPANS) : SPANS).filter(([k]) => Number.isFinite(p[/** @type {'ppg'} */ (k)]))
    .map(([k, name]) => ({ k, name, v: one(p[/** @type {'ppg'} */ (k)]), rate: spanRate(k, name, p[/** @type {'ppg'} */ (k)], p.hvpg) })) : [];
}
/** The two readings as pills in the plot's top right (Mohammad, 22 Oct: "add two pills HVPG and PPG ... on top right for each card"):
 *  "HVPG 4" and "PPG 16", each as wide as its name and the widest value (00), so a number changing never moves an edge. → { w: [HVPG's,
 *  PPG's], h, pad } in px. */
export const PILL_GAP = 4;
export function pillSize(/** @type {Geo} */ G, /** @type {Tw} */ tw) {
  const { f } = G, pad = 0.6 * f;
  return { w: (G.spans || SPANS).map(([, name]) => tw(`${name} 00.0${spanTail(name)}`, 700) + 2 * pad), h: 1.5 * f, pad };
}
/** Where the two pills stand on the chart G for the goal profile (hl, bf: the healthy and the earlier line; sides: numberSides; brk: the
 *  brackets' rows, where they are settled first): the nearest place to the plot's top right corner (the slide left plus the slide down, a
 *  row of the two before a column of them) that keeps BR_PAD px clear of every line, dot, reading, block, zone name and bracket. The brackets
 *  and the lines' names then keep clear of them. → [HVPG's box, PPG's box] ([x0, x1, y0, y1]), or null where the plot has no such place. */
export function placePills(/** @type {Geo} */ G, /** @type {Tw} */ tw, /** @type {Goal} */ goal, /** @type {Prof | null} */ hl, /** @type {Prof | null} */ bf,
  /** @type {Side[]} */ sides, /** @type {number[] | null} */ brk = null) {
  const { f } = G, dotR = Math.max(4, 0.36 * f), { w, h } = pillSize(G, tw);
  const yg = (/** @type {number} */ v) => G.Z - (G.Z - G.T) * Math.max(0, Math.min(v, goal.top)) / goal.top,
    ptsG = (/** @type {Prof} */ p) => p.v.map((v, i) => [G.x(i), yg(v)]);
  const pg = ptsG(goal), runs = curveRuns([pg, .../** @type {Prof[]} */ ([hl, bf].filter(Boolean)).map(ptsG)]);
  const place = labelPlacer(runs, [], G.T, G.Z - BR_PAD, [], [BR_PAD, BR_PAD], BR_PAD);
  for (const [x, y] of pg) place.take([x - dotR - 1, x + dotR + 1, y - dotR - 1, y + dotR + 1]);
  for (const v of sides || []) if (v?.box) place.take(v.box);
  for (const i of blocksOf(goal, hl)) place.take(blockBox(G, tw, goal, i));
  for (const b of zoneBoxes(G, tw)) place.take(b);
  if (brk) for (let r = 0; r < w.length; r++) place.take(bracketBox(G, r, brk[r]));
  // (The pills in a row, the last at the corner and each before it a gap to its left, or in a column, each right-aligned under the one before.)
  const row = (/** @type {number} */ x1, /** @type {number} */ y) => {   // alloc-rare: only while a chart is planned, between frames
    const bs = /** @type {Box[]} */ (new Array(w.length));
    let e = x1; for (let k = w.length - 1; k >= 0; k--) { bs[k] = [e - w[k], e, y, y + h]; e -= w[k] + PILL_GAP; } return bs; };
  // alloc-rare: as row
  const col = (/** @type {number} */ x1, /** @type {number} */ y) => w.map((wk, k) => /** @type {Box} */ ([x1 - wk, x1, y + k * (h + PILL_GAP), y + k * (h + PILL_GAP) + h]));
  // (The nearest clear place to the corner: the distance is the slide left plus the slide down, a row before a column at the same distance.)
  let best = /** @type {{ d: number, bs: Box[] } | null} */ (null);
  for (let dx = 0; dx <= G.R - G.L - Math.min(...w) && (!best || dx < best.d); dx += 3) {
    for (let y = G.T + 3; y <= G.Z - h - 3 && (!best || dx + y - G.T < best.d); y += 2) {
      for (const mk of [row, col]) {
        const bs = mk(G.R - dx, y), d = dx + (y - G.T) + (mk === col ? 0.5 : 0);
        if ((!best || d < best.d) && bs.every((b) => b[0] >= G.L && b[3] <= G.Z - 3 && place.cost(b) === 0)) best = { d, bs };
      }
    }
  }
  return best ? best.bs : null;
}

/** The healthy and earlier lines named on the drawing, not in a key (Mohammad, 19 Oct): each name just over or under its own
 *  line, nearest the line's right end, BR_PAD px clear of every line, dot, value, bracket and the liver's name.
 *  → [{ t, c, x, y }] (x the middle, y the baseline), or null where one has no such place (the key then shows). */
export const NAME_REACH = 3;   // (rows of type a line's name may stand from its line when no place at the line is clear)
export function placeLineNames(/** @type {Geo} */ G, /** @type {Tw} */ tw, /** @type {Goal} */ goal, /** @type {Prof | null} */ hl, /** @type {Prof | null} */ bf,
  /** @type {Side[]} */ sides, /** @type {number[] | null} */ brk, bfName = 'Before', /** @type {Box[]} */ pills = []) {
  const named = /** @type {[Prof | null, string, 'hl' | 'bf'][]} */ ([[hl, 'Healthy', 'hl'], [bf, bfName, 'bf']]).filter(([p]) => p);
  if (!named.length) return [];
  const { f } = G, dotR = Math.max(4, 0.36 * f), cap = 0.72 * f;
  const yg = (/** @type {number} */ v) => G.Z - (G.Z - G.T) * Math.max(0, Math.min(v, goal.top)) / goal.top,
    ptsG = (/** @type {Prof} */ p) => p.v.map((v, i) => [G.x(i), yg(v)]);
  const pg = ptsG(goal), runs = curveRuns([pg, ...named.map(([p]) => ptsG(/** @type {Prof} */ (p)))]);
  const place = labelPlacer(runs, [], G.T, G.Z - BR_PAD, [], [BR_PAD, BR_PAD], BR_PAD);
  for (const [x, y] of pg) place.take([x - dotR - 1, x + dotR + 1, y - dotR - 1, y + dotR + 1]);
  for (const v of sides || []) if (v?.box) place.take(v.box);
  for (const i of blocksOf(goal, hl)) place.take(blockBox(G, tw, goal, i));   // (clear of the red blocks)
  for (let r = 0; r < (G.spans || SPANS).length; r++) place.take(bracketBox(G, r, brk ? brk[r] : G.brY(r)));
  for (const b of zoneBoxes(G, tw)) place.take(b);
  for (const b of pills) place.take(b);
  // (A snug placer holding the same boxes, 1 px clear of everything, for a plot too crowded for BR_PAD.)
  const snug = labelPlacer(runs, [], G.T, G.Z - BR_PAD, [], [1, 1], 1);
  place.boxes.forEach((b) => snug.take(b));
  const out = /** @type {LineName[]} */ ([]);
  for (const [, t, c] of named) {
    const run = runs[1 + out.length], w = tw(t, 500);
    let got = null, best = null;
    // (On its own line, unmistakably: a place at the line's right end with no other line within 1.2 em over or under the word; where the lines
    // crowd there (the earlier line running into the healthy one near the heart), the first such place from the line's left end, as "Healthy" and
    // "Before TIPS" stand on theirs, Rescue TIPS, 5 Nov. Else the search below, as ever.)
    const others = runs.filter((_, k) => k !== 1 + out.length),
      lone = (/** @type {number[]} */ b) => !others.some((o) => o.some(([ox, oy]) => ox >= b[0] - 4 && ox <= b[1] + 4 && oy >= b[2] - 1.2 * f && oy <= b[3] + 1.2 * f));
    // (The word stands just over or under its line where the line runs under the whole word, not only under its middle, and over it its descender keeps the pad too: the baseline taken at the middle,
    // with the descender's 0.2 em under it, put every place over the line within BR_PAD of it, so every one was refused and "Before TIPS" fell to the foot of the plot under the other lines,
    // Carvedilol 13
    // on the Mac, capture 94f3447 item 13.)
    const span = (/** @type {number} */ cx, /** @type {boolean} */ lo) => {
      let m = /** @type {number | null} */ (null);
      for (const [px, py] of run) if (px >= cx - w / 2 - 2 && px <= cx + w / 2 + 2) m = m == null ? py : lo ? Math.min(m, py) : Math.max(m, py); return m; };
    // (Every pass below takes its places over and under the line from here, `k` half-rows further off.)
    const bases = (/** @type {number} */ cx, /** @type {number} */ y, k = 0) =>
      [(span(cx, true) ?? y) - BR_PAD - 1.5 - 0.2 * f - 0.5 * f * k, (span(cx, false) ?? y) + BR_PAD + 1.5 + cap + 0.5 * f * k];
    const lead = (/** @type {number} */ q) => {
      const [x, y] = run[q], cx = Math.max(G.L + w / 2 + 2, Math.min(G.R - w / 2, x));
      for (const base of bases(cx, y)) {
        const b = [cx - w / 2, cx + w / 2, base - cap, base + 0.2 * f];
        if (place.cost(b) === 0 && lone(b)) return { t, c, x: cx, y: base, b };
      }
      return null;
    };
    got = lead(run.length - 1);
    for (let q = 0; q < run.length - 1 && !got; q++) got = lead(q);
    // (Where the lines run close, a clear place may still stand nearer another line than its own: "Before" between the two lines, Prehepatic 6. Every pass first takes only
    // places plainly its own line's, `mine`, then any clear place as before.)
    const gapOf = (/** @type {number[][]} */ r, /** @type {number[]} */ b) => {
      let m = Infinity;
      for (const [px, py] of r) if (px >= b[0] && px <= b[1]) m = Math.min(m, py >= b[2] && py <= b[3] ? 0 : Math.min(Math.abs(py - b[2]), Math.abs(py - b[3])));
      return m;
    };
    const mine = (/** @type {number[]} */ b) => { const g = gapOf(run, b); return others.every((o) => { const d = gapOf(o, b); return Math.abs(d - g) <= 0.25 || d >= g + 4; }); };
    for (const own of [true, false]) {
    for (let q = run.length - 1; q >= 0 && !got; q--) {
      const [x, y] = run[q], cx = Math.max(G.L + w / 2 + 2, Math.min(G.R - w / 2, x));
      for (const base of bases(cx, y)) {
        const b = [cx - w / 2, cx + w / 2, base - cap, base + 0.2 * f];
        if (place.cost(b) === 0 && (!own || mine(b))) { got = { t, c, x: cx, y: base, b }; break; }
        // (Never a key instead (Mohammad, 21 Oct: "Put healthy on the dashed line and then no need for a legend"): where no place is
        // clear, the least crowded one beside its own line, inside the plot.)
        // (A word or a dot under it is worse than any line through it: "Healthy" was written over RA's "3", Sites 3 on a phone, 31 Oct.)
        const cr = place.crowd(b), k = (cr > 0 ? 1e6 + cr : 0) + 1e4 * place.lineCost(b);
        if (b[2] >= G.T && b[3] <= G.Z && (!best || k < best.k)) best = { t, c, x: cx, y: base, b, k };
      }
    }
    // (No clear place at its own line's side: the nearest one a little further off, over or under the line (up to NAME_REACH rows of type), so the name
    // is not written over the line or a number (Healthy over the line between the 7 and the 5, Circulation 5 on a Mac and Sites 8 on an iPad, 1 Nov); and
    // in a plot too crowded even for that, the nearest place that merely stands clear of every line and word by 1 px. The places clear before are still
    // the ones taken.)
    for (const pl of [place, snug]) {
      for (let k = pl === place ? 1 : 0; k <= NAME_REACH * 2 && !got; k++) {
        for (let q = run.length - 1; q >= 0 && !got; q--) {
          const [x, y] = run[q], cx = Math.max(G.L + w / 2 + 2, Math.min(G.R - w / 2, x));
          for (const base of bases(cx, y, k)) {
            const b = [cx - w / 2, cx + w / 2, base - cap, base + 0.2 * f];
            if (pl.cost(b) === 0 && (!own || mine(b))) { got = { t, c, x: cx, y: base, b }; break; }
          }
        }
      }
    }
    }
    got = got || best;
    if (!got) continue;
    place.take(got.b); snug.take(got.b);
    out.push({ t: got.t, c: got.c, x: got.x, y: got.y, w });
  }
  return out;
}

/** A bracket's box, its bar at yy (G a profileGeo, r its row): the ticks and the label, a pixel round. */
export function bracketBox(/** @type {Geo} */ G, /** @type {number} */ r, /** @type {number} */ yy) {
  const [, , a, b] = (G.spans || SPANS)[r], { f } = G, x0 = G.x(STATIONS.indexOf(a)), x1 = G.x(STATIONS.indexOf(b));
  const up = G.brMode[r] === 'stack' ? 0.91 * f : 0.36 * f, down = G.brMode[r] === 'stack' ? 0.91 * f : 0.36 * f;
  return /** @type {Box} */ ([x0 - 1, x1 + 1, yy - up - 1, yy + down + 1]);
}

/** Where the HVPG and the PPG brackets stand inside the plot (Mohammad, 19 Oct: "put the HVPG and PPG brackets INSIDE the chart"):
 *  each as low as it can go, at least BR_PAD px from every line (the slide's, the healthy one, the earlier one), dot, value
 *  (sides: placeValues's answer), the zones' names, the pills (given), the axis and each other.
 *  → [yy of the HVPG's bar, yy of the PPG's], or null where the two have no such places (the plot then keeps a band for them). */
export const BR_PAD = 4;
/** The room between two brackets (their boxes, ticks and labels): twice the pad the rest keep, so the HVPG's and the PPG's never stand tangled (iPad play-test F28, 17 Nov 2026: 8 px between bars). */
export const BR_GAP = 10;
/** @param {Geo} G @param {Tw} tw @param {Goal} goal @param {Prof|null} hl @param {Prof|null} bf @param {Side[]} sides @param {number[]|null} [prev] @param {Box[]} [pills] */
export function placeBrackets(G, tw, goal, hl, bf, sides, prev = null, pills = []) {
  const { f } = G, dotR = Math.max(4, 0.36 * f);
  const yg = (/** @type {number} */ v) => G.Z - (G.Z - G.T) * Math.max(0, Math.min(v, goal.top)) / goal.top,
    ptsG = (/** @type {Prof} */ p) => p.v.map((v, i) => [G.x(i), yg(v)]);
  const pg = ptsG(goal), runs = curveRuns([pg, .../** @type {Prof[]} */ ([hl, bf].filter(Boolean)).map(ptsG)]);
  const place = labelPlacer(runs, [], G.T, G.Z - BR_PAD, [], [BR_PAD, BR_PAD], BR_PAD);
  for (const [x, y] of pg) place.take([x - dotR - 1, x + dotR + 1, y - dotR - 1, y + dotR + 1]);
  for (const v of sides || []) if (v?.box) place.take(v.box);
  for (const i of blocksOf(goal, hl)) place.take(blockBox(G, tw, goal, i));   // (clear of the red blocks)
  for (const b of zoneBoxes(G, tw)) place.take(b);
  for (const b of pills) place.take(b);
  // (Every clear height for each, then the pair standing lowest that keeps the two apart: under the curve where it has room,
  // else over it.)
  const nsp = (G.spans || SPANS).length;
  const ys = Array.from({ length: nsp }, (_, r) => {   // alloc-rare: only while a chart is planned, between frames
    const b0 = bracketBox(G, r, 0), out = /** @type {number[]} */ ([]);
    for (let yy = G.Z - BR_PAD - b0[3]; yy >= G.T - b0[2]; yy -= 1) if (place.cost(bracketBox(G, r, yy)) === 0) out.push(yy);
    return out;
  });
  if (nsp !== 2) return placeRows(G, ys, prev);
  const apart = (/** @type {number} */ p, /** @type {number} */ q) => {
    const a = bracketBox(G, 0, p), b = bracketBox(G, 1, q); return Math.max(b[0] - a[1], a[0] - b[1], b[2] - a[3], a[2] - b[3]) >= BR_GAP; };
  // (prev: the rows they stand on now, for a new state of the same chart (a what-if slider, the next slide). A bracket whose row is
  // still clear keeps it, so the brackets stay put while the numbers change (Mohammad, 19 Oct: "HVPG and PPG keep jumping up and
  // down"); one that must move takes the clear row nearest its old one.)
  if (prev) {
    // (A row stays put while its place is clear to within a pixel of the pad: a state a hair different moves a line by a fraction of a pixel,
    // and a bracket that stepped one pixel for it would read as a wiggle, the thing this keeps from happening.)
    const soft = (/** @type {number} */ r, /** @type {number} */ yy) => { const b = bracketBox(G, r, yy); return place.cost([b[0] + 1, b[1] - 1, b[2] + 1, b[3] - 1]) === 0; };
    const has = (/** @type {number} */ r) => ys[r].some((v) => Math.abs(v - prev[r]) < 0.01) || soft(r, prev[r]), keep = [has(0), has(1)];
    if (keep[0] && keep[1] && apart(prev[0], prev[1])) return prev.slice();
    const near = (/** @type {number} */ r, /** @type {(v: number) => boolean} */ ok) =>
      ys[r].filter(ok).reduce((a, v) => (a == null || Math.abs(v - prev[r]) < Math.abs(a - prev[r]) ? v : a), /** @type {number|null} */ (null));
    if (keep[1]) { const p = near(0, (v) => apart(v, prev[1])); if (p != null) return [p, prev[1]]; }
    if (keep[0]) { const q = near(1, (v) => apart(prev[0], v)); if (q != null) return [prev[0], q]; }
    let pair = null, d = Infinity;
    for (const p of ys[0]) for (const q of ys[1]) {
      const dd = Math.abs(p - prev[0]) + Math.abs(q - prev[1]);
      if (dd < d && apart(p, q)) { d = dd; pair = [p, q]; }
    }
    if (pair) return pair;
  }
  let best = null;
  for (const q of ys[1]) for (const p of ys[0]) if ((!best || p + q > best[0] + best[1]) && apart(p, q)) { best = [p, q]; break; }
  return best;
}

/** More than two brackets (the EUS-PPG's joins the HVPG and the PPG): the rows standing lowest that keep every two apart (BR_PAD px), as the pair
 *  above is found, else, for a new state of the same chart (prev), the rows nearest where they stood. ys: every clear height of each row, highest
 *  first. → the rows' bars, or null where there are no such places. */
function placeRows(/** @type {Geo} */ G, /** @type {number[][]} */ ys, /** @type {number[] | null} */ prev) {
  const n = ys.length, got = /** @type {(number | null)[]} */ (new Array(n).fill(null));   // alloc-rare: planning, between frames
  const apartAll = (/** @type {number} */ r, /** @type {number} */ y) => got.every((g, j) => {
    if (g == null || j === r) return true;
    const a = bracketBox(G, r, y), b = bracketBox(G, j, g);
    return Math.max(b[0] - a[1], a[0] - b[1], b[2] - a[3], a[2] - b[3]) >= BR_GAP;
  });
  // (A row that still stands on a clear height keeps it while the rest keep clear of it, so the brackets stay put as the numbers change.)
  if (prev && prev.length === n && prev.every((y, r) => ys[r].some((v) => Math.abs(v - y) < 0.01))) {
    let ok = true;
    prev.forEach((y, r) => { if (ok && apartAll(r, y)) got[r] = y; else ok = false; });
    if (ok) return prev.slice();
    got.fill(null);
  }
  // (Else the rows nearest where they stood (the 24 nearest clear heights of each), or, for a new chart, the lowest rows that keep apart.)
  const cand = ys.map((list, r) => (prev ? list.slice().sort((x, y) => Math.abs(x - prev[r]) - Math.abs(y - prev[r])).slice(0, 24) : list));
  let best = /** @type {number[] | null} */ (null), bestCost = 0;
  const walk = (/** @type {number} */ r, /** @type {number} */ cost) => {
    if (r < 0) { if (!best || cost < bestCost) { best = /** @type {number[]} */ (got.slice()); bestCost = cost; } return; }
    for (const y of cand[r]) {
      if (!apartAll(r, y)) continue;
      got[r] = y; walk(r - 1, cost + (prev ? Math.abs(y - prev[r]) : -y)); got[r] = null;
      if (!r && !prev) break;   // (the top row's highest clear place, as the pair takes it)
    }
  };
  walk(n - 1, 0);
  return best;
}


export { PATH, NI, LIVER_NAMES, SPOKEN, AT_FP, ZONE_LOOK, RATE_OF, zoneLines, zoneW };
