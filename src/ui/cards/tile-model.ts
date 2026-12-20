// A slide's data-card tiles, as the original's bigTiles builds them (src/ui/presenter-cards.js buildTiles / write / paintBands, card-tiles.js, presenter-case.js respFp,
// presenter-question.js deltaOf / refOf), as pure functions so a test can hold every tile of every slide to the numbers: which tiles the slide shows, each tile's name, number and unit, its
// rating word and colour class, its scale bar (bands, cut-off ticks and numbers, where the number and its start sit) and the line that says where it started. The page only draws this.
// Nothing here is typed per slide: the tiles, their ratings and their scales come from the original tables (src/ui/deck/kit/table-marks.js, card-tiles.js), the numbers from the slide's own state.
import { NO_ASC, cutDp, tileOf, tileShown, tipsGoal } from '../deck/kit/table-marks.js';
import { RESPONSE_CUT, bandsOf, rateOf, scaleOf, type ResponseRule } from './ratings.ts';
import { headKeys, tileKeys, toolOnly } from '../deck/kit/card-tiles.js';
import { bpText } from '../tests/kit/vital-read.js';
import { fmt, NOT_SHOWN, tightUnit } from '../charts/fmt.ts';
import type { CopiedSlide } from '../../decks/hp/types.ts';
import { changes } from '../../decks/hp/numbers.ts';
import { NOT_MEASURABLE, PSG, hvpgBesideStent, hvpgNotMeasurable, readingNotMeasurable, stentedBy, absentWord } from '../cuts.ts';

export type Fp = Record<string, number | null | undefined>;

export interface BarView {
  zones: { left: number; width: number; rate: string }[];
  ticks: number[];
  labels: { left: number; text: string }[];
  /** where the number sits on the bar, 0 to 100; null when the tile has no number */
  now: number | null;
  /** where the slide it is counted from sat; null without one */
  was: number | null;
}
export interface TileView {
  k: string;
  /** the tile's name (the original: TILE[k].t) and its short form for a narrow tile (TILE[k].n) */
  name: string;
  short: string | null;
  unit: string;
  pct: boolean;
  text: string;
  none: boolean;
  /** the rating class on the tile: ok, mid, hi, info, plain or none (the original: data-rate) */
  rate: string;
  /** the rating's word ("High", "CSPH"…) */
  word: string;
  key: boolean;
  bar: BarView | null;
  /** the line under the rating: where the tile started ("from 7.4"), "No change", or ''; always present so every tile is one height */
  delta: string;
  /** the same reading for the header row of an instrument card: short name, number, unit */
  head: { name: string; text: string; unit: string };
}

const at = (k: string, v: number, f?: Fp | null): number => {
  const s = scaleOf(k, f)!, x = tileOf(k)?.x ?? 1;
  return Math.min(100, Math.max(0, ((v * x - s[0]) / (s[1] - s[0])) * 100));
};

/** A tile's number as the original prints it (presenter-cards.js tileVal). */
export function tileVal(k: string, v: number | null | undefined, f: Fp | null = null): string {
  if (v == null) return '—';
  const T = tileOf(k);
  const floor = absentWord(k, v);
  if (floor) return floor;
  return T?.bp ? bpText(f?.sbp, f?.dbp, v) : fmt(v * (T?.x ?? 1), T?.d ?? 1);
}

/** The rating of a tile's number as printed (presenter-cards.js ratedShown): the word judges the number the tile shows; after TIPS the PPG is read against its 12 mmHg line, in the short words ("Below 12 mmHg": the long "… reference" wrapped to a second row and stood over the value in a narrow tile, TIPS follow-up 25). */
export function ratedShown(k: string, f: Fp, tips = false): [string | null, string] {
  const rated = (g: Fp): [string | null, string] => (tips && k === 'ppg' && g.ppg != null ? tipsGoal(g.ppg, true) : rateOf(k, g)) as [string | null, string];
  return f[k] != null ? rated({ ...f, [k]: tileShown(k, f[k]) }) : rated(f);
}

/** Which slide the tiles' change counts from (presenter-question.js deltaOf): the slide's own `delta`, else the slide before when this one changes the patient without bringing a new one. */
export const deltaOf = (s: CopiedSlide, i: number, changes: (s: CopiedSlide) => boolean): string | boolean | null => s.delta ?? (i > 0 && !s.preset && changes(s) ? true : null);

/** The HVPG response tile's inputs (presenter-case.js respFp): the percent fall in the HVPG from the slide `hvpgResp` names (true: the one before). */
export function respFp(s: CopiedSlide, f: Fp | null, base: number | null | undefined): Fp | null {
  if (!s.hvpgResp || !f) return f;
  const b = base ?? 0;
  // (the fall that counts as a response is the slide's own use: ≥10% before any bleed, ≥20% after one, owner 11 Dec 2026; ratings.ts RESPONSE_CUT)
  const respCut = RESPONSE_CUT[(s.hvpgRule as ResponseRule | undefined) ?? 'primary'];
  // (no fall is counted from, or to, an HVPG nobody can measure)
  const known = b > 0 && f.hvpg != null && !hvpgNotMeasurable(f);
  return known ? { ...f, hvpgFall: ((b - f.hvpg!) / b) * 100, respFrom: b, respAt: tileShown('hvpg', f.hvpg), respCut } : { ...f, hvpgFall: null, respFrom: null, respAt: null, respCut };
}

/** The rating of each band of a tile's bar (presenter-cards.js paintBands: a band takes the rating of its middle). */
export function bandRates(k: string, f: Fp, tips = false): string[] {
  const bands = bandsOf(k, f);
  if (!bands) return [];
  return bands.map((z) => (tips && k === 'ppg' ? tipsGoal(z.m) : rateOf(k, { ...f, respAt: null, asc: Math.max(f.asc ?? 0, NO_ASC), [k]: z.m }))[0] || 'info');
}

/** One tile, as buildTiles and write make it. `f` is the slide's reading (the fingerprint, with the response fields when it has them), `ref` the earlier state it is counted from. */
export function tileView(k: string, f: Fp, o: { ref?: Fp | null; key?: boolean; tips?: boolean } = {}): TileView {
  const T = tileOf(k) ?? { t: k, s: '', u: '' };
  const S = scaleOf(k, f);
  const tips = !!o.tips, ref = o.ref ?? null;
  // (a blood pressure that has fallen from the state this tile counts from is rated on that fall too, table-marks.js MAP_WATCH)
  const [cls, word] = ratedShown(k, k === 'map' && ref?.map != null ? { ...f, mapFrom: tileShown('map', ref.map) } : f, tips);
  const none = cls == null && (k === 'saag' || k === 'tp');
  // (the HVPG of a blocked hepatic vein is a word, in no band: no number, no needle on the bar, no rating, no change; ui/cuts.ts)
  const nm = readingNotMeasurable(k, f);
  // (a stent is in: the HVPG is hidden and the gradient across the stent, this patient's PPG, is the PSG: hv-flag.ts PSG, F-17)
  // (`tips` is the parameters' own answer (stentedBy: every shunt the HVPG is not read beside); a fingerprint that carries no stent flow must not name the same gradient the PPG
  // beside a word that rates it against the PSG's line)
  const beside = tips || hvpgBesideStent(f), st = k === 'hvpg' && beside, psg = k === 'ppg' && beside;
  const on = !none && !nm && !st && f[k] != null;
  const x = T.x ?? 1, dg = T.d ?? 1;
  const r0 = k === 'hvpgFall' ? null : ref?.[k];
  const ok = on && r0 != null;
  // (the number's place keeps its dash and the rating's place says why, as the Tests readouts do: no word the size of a number to fit in a tile)
  const text = nm || st || none ? NOT_SHOWN : tileVal(k, f[k], f);
  let delta = '';
  if (k === 'hvpgFall') delta = f.respFrom == null ? '' : `from ${fmt(f.respFrom, 1)} mmHg`;
  else if (ok && f[k] != null) {
    const rd = (v: number) => +(v * x).toFixed(dg);
    delta = Math.abs(rd(f[k]!) - rd(r0!)) < 0.5 * 10 ** -dg ? 'No change' : `from ${fmt(r0! * x, dg)}${T.u === '%' ? T.u : ''}`;
  }
  const rates = bandRates(k, f, tips);
  const bands = bandsOf(k, f) || [];
  const bar: BarView | null = S ? {
    zones: bands.map((z, i) => ({ left: at(k, z.a / x, f), width: at(k, z.b / x, f) - at(k, z.a / x, f), rate: rates[i]! })),
    ticks: S[2].map((c) => at(k, c / x, f)),
    labels: S[2].map((c) => ({ left: at(k, c / x, f), text: fmt(c, cutDp(c)) })),
    now: on ? at(k, f[k]!, f) : null,
    was: ok ? at(k, r0!, f) : null,
  } : null;
  return {
    k, name: psg ? PSG.name : T.t, short: psg ? PSG.short : T.n ?? null, unit: none || nm || st || absentWord(k, f[k]) ? '' : T.u, pct: tightUnit(T.u), text, none: none || nm || st,
    rate: nm || st ? 'none' : cls || (none ? 'none' : 'plain'),
    word: nm ? NOT_MEASURABLE : st ? PSG.instead : word, key: !!o.key, bar: st ? null : bar, delta: st ? '' : delta,
    head: { name: psg ? PSG.short : T.n || T.t, text: nm ? NOT_MEASURABLE : text, unit: none || nm || st || absentWord(k, f[k]) ? '' : headUnit(k, T.u) },
  };
}

/** What a slide's data card holds (presenter.js dataIn, card-tiles.js): the tiles' keys, which are the instrument card's header readings instead, and whether the card is the instrument alone. */
export function cardOf(s: CopiedSlide, phone: boolean) {
  const keys = tileKeys(s, phone) as string[];
  return { keys, head: headKeys(s, phone) as string[], toolOnly: toolOnly(s) as boolean, key: (s.key ?? []) as string[] };
}

/** A reading in a card's header stands beside other readings, so its unit has to say what the percent is a percent of: the liver's blood flow is a share of the HEALTHY liver's,
 *  which the portal-flow bar under it (a share of the portal blood) could be mistaken for (Gastric varices 3: "LIVER FLOW 52 %" over a bar whose Liver segment says 39%). */
const headUnit = (k: string, u: string): string => (k === 'liver' && u === '%' ? '% of healthy' : u);

export interface SlideTiles { keys: string[]; head: string[]; toolOnly: boolean; tiles: TileView[] }

/** Every tile of slide `s` from its state `f` (and `ref`, the state its change counts from). */
export function slideTiles(s: CopiedSlide, f: Fp | null, o: { ref?: Fp | null; respBase?: number | null; phone?: boolean; tips?: boolean } = {}): SlideTiles {
  const c = cardOf(s, !!o.phone);
  const g = respFp(s, f ?? {}, o.respBase);   // (no state yet: every tile stands, its number a dash, so the card keeps its height)
  const tiles = g ? c.keys.map((k) => tileView(k, g, { ref: o.ref, key: c.key.includes(k), tips: o.tips })) : [];
  return { keys: c.keys, head: c.head, toolOnly: c.toolOnly, tiles };
}

/** Slide i's tiles out of a deck's states (results[j] is slide j's engine step: its fingerprint and parameters). A slide that changes nothing stands on the last state that did, the state its
 *  change counts from is the slide before's (or the one `delta` names), and the HVPG response tile counts from the slide `hvpgResp` names: presenter-question.js refOf, presenter-case.js respFp. */
export function tilesAt(slides: readonly CopiedSlide[], results: readonly ({ fp: Fp; params?: unknown } | undefined)[] | undefined, i: number, phone: boolean): SlideTiles | null {
  const s = slides[i];
  if (!s) return null;
  const { stateOf, fpAt, ref } = refsOf(slides, results, i);
  // (the slide's own reading is its own result's: one that changes nothing holds the same numbers as the slide it stands on, and a pressed control's state is laid on THIS slide's, shown-state.ts)
  const here = results?.[i]?.fp ?? fpAt(i);
  const base = s.hvpgResp ? ref(s.hvpgResp as string | boolean)?.hvpg : null;
  const tips = stentedBy(results?.[stateOf[i]!]?.params);   // (every shunt the HVPG is not read beside: hv-flag.ts, one rule)
  return slideTiles(s, here, { ref: ref(deltaOf(s, i, changes as (x: CopiedSlide) => boolean)), respBase: base, phone, tips });
}

/** The state slide i counts from, the one its tiles say "from" under (its `delta`, else the slide before when it changes the patient: deltaOf); null for none. */
export function deltaFpAt(slides: readonly CopiedSlide[], results: readonly ({ fp: Fp; params?: unknown } | undefined)[] | undefined, i: number): Fp | null {
  const s = slides[i];
  return s ? refsOf(slides, results, i).ref(deltaOf(s, i, changes as (x: CopiedSlide) => boolean)) : null;
}

function refsOf(slides: readonly CopiedSlide[], results: readonly ({ fp: Fp; params?: unknown } | undefined)[] | undefined, i: number) {
  let last = 0;
  const stateOf = slides.map((x, j) => (j === 0 || changes(x) ? (last = j) : last));
  const fpAt = (j: number): Fp | null => (j >= 0 ? results?.[stateOf[j]!]?.fp ?? null : null);
  const ref = (d: string | boolean | null): Fp | null => (d === true ? (i > 0 ? fpAt(i - 1) : null) : typeof d === 'string' ? fpAt(slides.findIndex((x) => x.id === d)) : null);
  return { stateOf, fpAt, ref };
}

/** The deck's states with slide `i`'s reading replaced by the live one (its parameters stay: the live figure's own settings are not the slide's). */
export function liveResults(results: readonly (object | undefined)[] | undefined, i: number, fp: Fp): ({ fp: Fp; params?: unknown } | undefined)[] {
  const out = [...(results ?? [])] as ({ fp: Fp; params?: unknown } | undefined)[];
  out[i] = { ...(results?.[i] ?? {}), fp };
  return out;
}
