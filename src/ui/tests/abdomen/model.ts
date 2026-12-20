// Tests > Ascites (instruments.js createAbdomen; the one instrument layout, docs/approved/instrument-layout.md): the fluid as a belly that fills, the abdominal pressure as the dial beside it
// (Mohammad, 3 Dec 2026: the gauge returns), the tap's three numbers (SAAG, fluid protein, fluid albumin) as figure rows, and what the learner changes: serum albumin, diuretics, and paracentesis
// (litres, albumin, Drain). Pure here: the view of a frame, the belly's fill and the dial's frame.
import type { Frame, Shape } from '../../charts/scene.ts';
import { ascitesTrace } from './shown.ts';
import type { Palette } from '../../charts/palette.ts';
import type { Rgba } from '../../charts/colour.ts';
import { withAlpha } from '../../charts/colour.ts';
import { fmt, fmtG } from '../../charts/fmt.ts';
import { SAAG_PORTAL } from '../../../engine/hales/portal/ascites-cuts.js';
import { SEV, GRADE, GRADE_TIP, IAP_MAX, iapSev, IAP_WORD, IAP_SAY, r1 } from '../kit/abdomen-slice.js';
import type { M } from '../frame.ts';
import { ALBUMIN_PER_L, DIURETICS_PANE, LVP_OVER_L, PER_L_TEXT, litres1, lvpAlbuminText } from '../../../decks/lvp-albumin.ts';

export const FLUID_MIN_ML = 150;   // (below this there is nothing to tap: the original `a.volume > 150`)
export { IAP_MAX, IAP_SAY, IAP_WORD, GRADE, GRADE_TIP };

/** The original labels and tips this pane writes that are not tables (instruments.js createAbdomen). tests/b11-abdomen.test.ts checks each against the original source when it is at hand. */
export type AbTab = 'belly' | 'fluid';
export const WORDS = {
  drain: 'Drain', noAscites: 'No ascites', albumin: 'Albumin', optional: 'Optional', advised: 'Advised',
  serumAlbumin: 'Serum albumin', diuretics: 'Diuretics', diureticsSub: DIURETICS_PANE.sub,
  diureticsTip: DIURETICS_PANE.tip,
  iapKey: 'Intra-abdominal pressure', iap: 'IAP', iapTip: '≥12 mmHg: intra-abdominal hypertension · ≥20 mmHg: abdominal compartment syndrome',
  dialTip: 'Intra-abdominal pressure (IAP). IAP ≥12 mmHg: intra-abdominal hypertension (IAH). IAP ≥20 mmHg: abdominal compartment syndrome.',
  paracentesis: 'Paracentesis', volume: 'Volume to drain', volumeToDrain: 'Volume to drain, liters', decrease: 'Decrease volume to drain', increase: 'Increase volume to drain',
  // (the head's two views, Mohammad, 10 Dec 2026: "option 3" and "2" on the names: Abdomen | Fluid balance)
  views: [['belly', 'Abdomen'], ['fluid', 'Fluid balance']] as const, viewsAria: 'Ascites view',
  tiles: ['SAAG', 'Fluid protein', 'Fluid albumin'], unit: 'g/dL', none: 'No ascites to sample', little: 'Too little ascites to sample',
} as const;
// (the original card gives one dose, the rule's high end, ALBUMIN_PER_L[1]; the cut-off and the grams are the shared rule's, decks/lvp-albumin.ts)
const HI = ALBUMIN_PER_L[1];
export const albuminTip = (L: number, warn: boolean): string => (warn
  ? `For >${LVP_OVER_L} L, give albumin (${Math.round(L * HI)} g, ${HI} g per liter of ascites removed) to prevent post-paracentesis circulatory dysfunction.`
  : `Albumin ${HI} g per liter of ascites removed: advised for >${LVP_OVER_L} L, optional for ≤${LVP_OVER_L} L.`);
const IAP_RESERVE_L = 20;
/** What a slide's paracentesis has taken off so far, in words (Ascites 13): the litres removed, and the albumin to give. Baveno VIII: 6 to 8 g per liter removed when more than 5 L is removed; under that it is optional. */
export const tapWords = (removedL: number): { removed: string; dose: string } => {
  const r = litres1(removedL), g = lvpAlbuminText(r);
  return { removed: `${fmt(r, 1)} L removed`, dose: g ? `Albumin ${g} (${PER_L_TEXT} per liter)` : `Albumin optional under ${LVP_OVER_L} L` };
};
/** The longest and the shortest the two lines of a slide's paracentesis can read (nothing taken off, the most the belly holds): the lines' box holds the tallest and widest of them from the first frame, so the card never grows as the litres go. */
/** The most the belly held since the paracentesis began (Ascites 13: "7.7 L removed" under words that say the LVP drains the whole 5.9 L, capture 84496815). The count starts WHEN the procedure does (`began`: the render
 *  its name first stands in the card): the pane is kept from the slide before (Tense ascites, a 120-day lapse whose belly the clock was still filling), and a peak that lived on from that slide was counted as litres taken off.
 *  `prev` is the peak so far, `litres` the belly now (NaN: no reading). Pure; tests/abdomen-tap-peak.test.ts. */
export const tapPeak = (prev: number, litres: number, began: boolean): number => (Number.isFinite(litres) ? (began ? litres : Math.max(prev, litres)) : prev);

/** The litres a slide's paracentesis takes off in the model: the belly of the state before the slide less the slide's own (the very two states its run morphs between,
 *  ui/deck/procs-link.ts snapsOfSlide), in liters; 0 while either is unknown. Pure. */
export const tapDrainL = (beforeML: unknown, ownML: unknown): number =>
  (typeof beforeML === 'number' && typeof ownML === 'number' && Number.isFinite(beforeML - ownML) ? Math.max(0, (beforeML - ownML) / 1000) : 0);

/** The litres taken off as the card counts them: the belly's fall since the procedure began, never more than the model's drained volume (`drainL`, tapDrainL),
 *  and the whole of it once the procedure is done, so the count, the dose beside it and the slide's words are one number
 *  (capture 2274649a, Albumin 3: "0.8 L removed" after an LVP of 5.1 L). `drainL` 0 (unknown): the fall alone. Pure. */
export const tapRemoved = (fall: number, drainL: number, done: boolean): number => (drainL > 0 ? (done ? drainL : Math.min(drainL, Math.max(0, fall))) : Math.max(0, fall));

export const TAP_RESERVE: readonly { removed: string; dose: string }[] = [tapWords(0), tapWords(IAP_RESERVE_L)];
export const albuminText = (L: number, on: boolean): string => (on ? `${Math.round(L * HI)} g` : L > LVP_OVER_L ? WORDS.advised : WORDS.optional);
/** The Albumin row's small line (the layout's settings row: "40 g · optional for ≤5 L"): the grams when it is on, and whether the rule advises it for these litres. */
export const albuminLine = (L: number, on: boolean): string => {
  const rule = L > LVP_OVER_L ? `advised for >${LVP_OVER_L} L` : `optional for ≤${LVP_OVER_L} L`;
  return on ? `${Math.round(L * HI)} g · ${rule}` : `${rule[0]!.toUpperCase()}${rule.slice(1)}`;
};

export interface AbView {
  num: string; grade: string; gradeTip: string; sev: string; trend: string; rate: string; rateDir: 'up' | 'down' | 'steady';
  iap: number; iapNum: string; iapV: string; iapWord: string; iapRate: string; iapSev: string;
  tapped: boolean; saag: string; protein: string; albumin: string; tipSaag: string | null; why: string;
  fluid: boolean; fill: number; serum: number | null; diuretics: boolean;
}

/** Under this much fluid the belly has just been tapped (or has none): the model's instant balance there is the first minutes of a refill
 *  (2,700 mL/day an hour after a tap, about 350 mL/day over the 14 days that follow), a rate no patient has, so the card prints none
 *  (owner, 27 Nov 2026, C15; tests/abdomen-refill-rate.test.ts). The 14-day average needs the engine: reports/ext-review-3531bdfa/FINDINGS.md C15. */
export const REFILL_HIDE_L = 0.5;
/** The daily balance in words; nothing while the pool is under REFILL_HIDE_L (`litres`), where the instant rate is a transient. */
export const rateText = (b: number | null, litres: number): string => (b == null || !(litres >= REFILL_HIDE_L) ? '' : b === 0 ? 'Steady' : `${fmtG(Math.abs(b), 0)} mL/day`);

/** The tap's numbers, one source: the belly card's SAAG (serum albumin less the fluid's, each to a tenth as printed) and fluid protein, which the SAAG plane card plots
 *  (the abdomen picture) as it plots nothing of its own. `tapped`: there is fluid to sample. The model's frame and a fingerprint (aalb, salb) hold the same four numbers. */
function tapOf(volume: number, fluidAlbumin: number, serumAlbumin: number | null | undefined, totalProtein: number): { tapped: boolean; volume: number; saag: number; tp: number } {
  return { tapped: volume > FLUID_MIN_ML, volume, saag: r1(r1(serumAlbumin) - r1(fluidAlbumin)), tp: totalProtein };
}
function tapNumbers(m: unknown, params: unknown): ReturnType<typeof tapOf> | null {
  const a = (m as { ascites?: { volume: number; albumin: number; totalProtein: number } } | null)?.ascites;
  return a ? tapOf(a.volume, a.albumin, (params as { albumin?: number } | null)?.albumin, a.totalProtein) : null;
}

/** The pane's readings from a frame's metrics and the patient's settings (the original createAbdomen update). `rate` is the held balance (balance-hold.js), or null before one.
 *  `course`: the balance in mL a day a playing case says for its day (case/rate.ts, from the course's days); it stands in for the live rate in the line and the words under the litres, so the
 *  card reads the same on every device and at every moment of a stop. */
export function abView(m: M, params: M, held: number | null, course: number | null = null): AbView | null {
  const a = m?.ascites;
  if (!a) return null;
  const tapped = a.volume > FLUID_MIN_ML;
  const r = course ?? a.ratePerDay, trend = Math.abs(r) < (course != null ? 50 : 20) ? 'steady' : r > 0 ? 'building up' : 'resolving';
  const rk = Number.isFinite(r) ? Math.round(r) : r;
  const sev = iapSev(a.iap), p = params ?? {};
  const saag = tapNumbers(m, params)!.saag;
  const b = course != null ? Math.round(course / 100) * 100 || 0 : held;
  const iapN = Math.max(0, Math.round(a.iap) || 0);
  return {
    num: fmt(a.volume / 1000, 1), grade: a.grade > 0 ? 'Ascites' : ascitesTrace(a) ? 'Trace fluid' : 'No free fluid', gradeTip: '',   /* (the volume alone: a clinical grade needs an examination or an ultrasound, which a gauge has not done; reviewer, 24 Nov 2026) */ sev: (SEV as string[])[a.grade] || 'danger',
    trend: `${r > 0 ? '+' : ''}${fmt(rk, 0)} mL a day · ${trend}`,
    rate: rateText(b, a.volume / 1000), rateDir: b == null || b === 0 || !(a.volume / 1000 >= REFILL_HIDE_L) ? 'steady' : b > 0 ? 'up' : 'down',
    iap: a.iap, iapNum: `${fmt(iapN, 0)} mmHg`, iapWord: (IAP_SAY as string[])[a.iap >= 20 ? 2 : a.iap >= 12 ? 1 : 0]!, iapSev: sev,
    iapV: fmt(iapN, 0), iapRate: sev === 'ok' ? '' : (IAP_WORD as Record<string, string>)[sev]!,
    tapped, saag: tapped ? fmt(saag, 1) : '—', protein: tapped ? fmt(a.totalProtein, 1) : '—', albumin: tapped ? fmt(a.albumin, 1) : '—',
    tipSaag: tapped ? `SAAG ${fmt(r1(p.albumin), 1)} − ${fmt(r1(a.albumin), 1)} = ${fmt(saag, 1)} g/dL. SAAG ≥${SAAG_PORTAL} g/dL indicates portal hypertension.` : null,
    why: a.volume < 1 ? WORDS.none : WORDS.little,
    fluid: tapped, fill: Math.round(tapped ? 15 + Math.max(0, Math.min(1, a.volume / 8000)) * 70 : 0) / 100,
    serum: Number.isFinite(p.albumin) ? p.albumin : null, diuretics: !!p.diuretics,
  };
}

/** The belly's fluid, as the original writes it (instruments.js riseTxt: risen by sliding up inside the belly, whole percents; `fill` is 0 to 1). */
export const riseTxt = (fill: number): string => `0px ${100 - Math.round(fill * 100)}%`;
/** The daily balance's arrow (the original rateLabel). */
export const RATE_ARROW = { up: '▲', down: '▼', steady: '' } as const;

const sevTok = (s: string): string => (s === 'danger' ? 'danger' : s === 'caution' ? 'caution' : 'ok');
const ink = (pal: Palette, tok: string): Rgba => (pal.has(`${tok}-ink`) ? pal.tok(`${tok}-ink`) : pal.tok(tok));

/** The dial's readout stack, in the drawing's own units (76 × 128): the number's centre, half the height its digits take (25 u type, digits about 0.85 of the em), and the gap under it
 *  before the unit. The unit's place is worked from the number's bottom edge, never from a fixed number: the small words grow when the dial is drawn small (the 12 px floor), and the
 *  old fixed 74 put them over the digits (Mohammad, iPhone, 21 Nov: "19 mmHg is overlapping"). */
export const DIAL_NUM_Y = 63, DIAL_NUM_HALF = 0.5 * 25 * 0.85, DIAL_GAP = 3.5;

/** The abdominal pressure as the left half of a dial: 0 at the bottom, 30 mmHg at the top, green below 12, amber to 20, red above; the coloured arc fills to the reading and a knob rides the ring.
 *  One drawing in a 76 × 128 box (the original iapDial), scaled to the box. `shown` is the knob's value as it glides, the reading otherwise. */
export function dialFrame(iap: number, shown: number, w: number, h: number, pal: Palette): Frame {
  const k = w / 76, C = 64, R = 56, TX = 42, X = (x: number) => (x + 12) * k, Y = (y: number) => y * k;
  const pt = (v: number, r: number): [number, number] => { const t = Math.PI / 2 + (v / IAP_MAX) * Math.PI; return [C + r * Math.cos(t), C + r * Math.sin(t)]; };
  const arc = (a: number, b: number, r: number): number[] => {
    const n = Math.max(2, Math.ceil((b - a) * 2)), out: number[] = [];
    for (let i = 0; i <= n; i++) { const [x, y] = pt(a + ((b - a) * i) / n, r); out.push(X(x), Y(y)); }
    return out;
  };
  const shapes: Shape[] = [];
  const n = Math.max(0, Math.round(iap) || 0), v = Math.min(n, IAP_MAX), sev = iapSev(v);
  const bands: [number, number, string][] = [[0, 12, 'ok'], [12, 20, 'caution'], [20, 30, 'danger']];
  for (const [a, b, s] of bands) {
    const a1 = a ? a + 0.3 : a, b1 = b < IAP_MAX ? b - 0.3 : b, col = pal.tok(sevTok(s));
    shapes.push({ k: 'path', pts: arc(a1, b1, R), pen: { color: withAlpha(col, 0.2), w: 7 * k }, key: `band-${s}` });
    const to = Math.min(b1, Math.max(a1, shown));
    if (to > a1 + 1e-6) shapes.push({ k: 'path', pts: arc(a1, to, R), pen: { color: col, w: 7 * k }, key: `live-${s}` });
  }
  const f = Math.max(12.2 * (76 / w) , 8.5) * k;   // (the small words are 12 px on the screen at least, however small the dial is drawn)
  for (const tv of [12, 20]) {
    const [x0, y0] = pt(tv, R + 5), [x1, y1] = pt(tv, R + 9);
    shapes.push({ k: 'line', x1: X(x0), y1: Y(y0), x2: X(x1), y2: Y(y1), pen: { color: pal.tok('text-3'), w: 1.2 * k, cap: 'round' } });
    const rr = Math.max(R + 5 + 0.5 * (f / k), Math.min(R + 10 + 0.65 * (f / k), (C - (-12 + 2) - 0.6 * (f / k)) / Math.max(1e-6, Math.abs(Math.cos(Math.PI / 2 + (tv / IAP_MAX) * Math.PI)))));
    const [lx, ly] = pt(tv, rr);
    shapes.push({ k: 'text', x: X(lx), y: Y(ly), s: String(tv), size: f, weight: 600, color: pal.tok('text-3'), anchor: 'middle', baseline: 'middle', key: `tl-${tv}` });
  }
  // the knob, pointing into the belly at the reading
  const [kx0, ky0] = pt(shown, R - 12), [kx1, ky1] = pt(shown, R - 6), [kx, ky] = pt(shown, R);
  shapes.push({ k: 'line', x1: X(kx0), y1: Y(ky0), x2: X(kx1), y2: Y(ky1), pen: { color: pal.tok('text-2'), w: 2 * k, cap: 'round' } });
  shapes.push({ k: 'circle', cx: X(kx), cy: Y(ky), r: 4.6 * k, fill: pal.tok('surface'), pen: { color: pal.tok(sevTok(sev)), w: 2.6 * k } });
  const sizeK = f / k;
  shapes.push({ k: 'text', x: X(TX), y: Y(43), s: 'IAP', size: Math.max(8.5, sizeK) * k, weight: 600, color: pal.tok('text-3'), anchor: 'middle', baseline: 'middle', ls: 0.06, key: 'key' });
  shapes.push({ k: 'text', x: X(TX), y: Y(DIAL_NUM_Y), s: String(n), size: 25 * k, weight: 600, color: pal.tok('text'), anchor: 'middle', baseline: 'middle', ls: -0.015, key: 'n' });
  const yu = DIAL_NUM_Y + DIAL_NUM_HALF + DIAL_GAP + 0.5 * Math.max(8.5, sizeK);   // (the unit stands under the number's own bottom edge, whatever size the small words are drawn at)
  shapes.push({ k: 'text', x: X(TX), y: Y(yu), s: 'mmHg', size: Math.max(8.5, sizeK) * k, weight: 500, color: pal.tok('text-3'), anchor: 'middle', baseline: 'middle', key: 'unit' });
  const yw = yu + 3.5 + 0.72 * Math.max(9, sizeK);
  const word = (IAP_WORD as Record<string, string>)[sev]!, fw = Math.max(9, sizeK) * k;
  const tw = word.length * 0.58 * fw, dy = Math.max(Math.abs(yw - C), Math.abs(yw - 0.72 * Math.max(9, sizeK) - C)), half = Math.sqrt(Math.max(0, (R - 4) ** 2 - dy * dy));
  // (the word under the unit is left out when it no longer fits inside the half circle; the number's colour and the arc still say how high it is)
  if (!(tw / 2 / k > C - TX || TX - tw / 2 / k < C - half)) {
    shapes.push({ k: 'text', x: X(TX), y: Y(yw), s: word, size: fw, weight: 600, color: ink(pal, sevTok(sev)), anchor: 'middle', baseline: 'middle', key: 'word' });
  }
  return { w, h, shapes, label: `Intra-abdominal pressure ${n} mmHg, ${word.toLowerCase()}` };
}
