// What a station's label says besides its name: the unit, the change badge, the lens's own reading and its alerts. A copy of the pressureRuns and layerRuns (stage-label-items.js 91-162),
// the one rule in one place, pure: node judges it with a frame and a few flags (tests/labels-readings.test.ts), the label layer feeds it the engine's newest frame.
//   pressure lens (and every lens that reads pressure): the number, then the unit ("mmHg") only on a slide or on the selected station, then the change badge "+7.9" where it is asked for;
//   flow lens: blood entering the station, L/min, and its change as a share ("+31%");
//   velocity lens: the fastest Doppler velocity in a vessel at the station, cm/s, with "no flow" or "stasis" after it, or "microcirculation" / "collaterals closed" where there is no single velocity;
//   oxygen lens: the saturation the lens colours by, % O2;
//   pressure drop lens: the pressure lost along the station's vessel, mmHg; congestion lens: the pressure above healthy, mmHg (Mohammad, 4 Dec: "The drop the key names").
import { EDGES, NODES, tiedOff } from '../../engine/hales/portal/topology.js';
import { FIGURE_EDGES } from '../../engine/vessel-data.ts';
import { STATION_VESSEL, judgeFlow, dopplerVel } from '../lenses/vel-normal.js';
import { oxygenSat, type OxygenResult } from '../lenses/blood-model.ts';
import { labelUnit, LENS_UNIT, changeUnit } from './unit-rule.ts';

type Edge = { id: string; from: string; to: string; kind: string };
// (a station reads the vessels the figure draws at it, the arterial plexus collapsed: the hepatic artery meets the Sinusoids station, engine/vessel-data.ts;
//  a flow balance reads the engine's own ends, where the plexus feeds the sinusoids once)
const edges = FIGURE_EDGES as Edge[];
const engineEdges = EDGES as Edge[];
const NI = new Map((NODES as { id: string }[]).map((n, i) => [n.id, i]));
const EI = new Map(edges.map((e, i) => [e.id, i]));
/** The stations that are heart chambers (topology kind 'heart'). */
export const CHAMBERS: ReadonlySet<string> = new Set((NODES as { id: string; kind: string }[]).filter((n) => n.kind === 'heart').map((n) => n.id));

/** The change badge appears at `on` and goes only below `off` (change-badge.js): a value at the threshold would add and drop it every beat. Next to the healthy reference it is 5 mmHg (off at 4);
 *  while comparing with a pinned moment every change from it (1, off at 0.7). */
export const DELTA_MIN = 5;
export const badgeOn = (cmp: boolean): number => (cmp ? 1 : DELTA_MIN);
export const badgeOff = (cmp: boolean): number => (cmp ? 0.7 : DELTA_MIN - 1);

/** The pressure lost along a station's vessel, end to end (mmHg, never negative; NaN where it has none), as the Pressure drop lens colours that vessel (model.ts computeLens 'drop').
 *  The Anatomy's labels and the Circuit's read it. */
export function dropAt(id: string, f: { P: ArrayLike<number>; Pf?: ArrayLike<number>; Q: ArrayLike<number>; Qf?: ArrayLike<number> }, veinShown: (edge: string) => boolean): number {
  const k = dropVessel(id, f.Qf ?? f.Q, veinShown), Pn = f.Pf ?? f.P, e = k >= 0 ? edges[k]! : null;
  const a = e ? Pn[NI.get(e.from) ?? -1] : undefined, b = e ? Pn[NI.get(e.to) ?? -1] : undefined;
  return a != null && b != null && Number.isFinite(a) && Number.isFinite(b) ? Math.abs(a - b) : NaN;
}
/** The station's pressure above healthy (mmHg, never below 0; NaN with no pressure), as Congestion colours it (model.ts: max(0, P − ref)): counted from the healthy reading of the very number the
 *  label prints (`refStation`), else the reference's node pressure; with no reference, 0. */
export function heatAt(id: string, P: number | null, env: Pick<ReadEnv, 'refStation' | 'refP'>): number {
  if (P == null || !Number.isFinite(P)) return NaN;
  const ref = env.refStation?.(id) ?? (env.refP ? env.refP[NI.get(id) ?? -1] : undefined);
  return Math.max(0, P - (ref != null && Number.isFinite(ref) ? ref : P));
}

/** The station's pressure against the reference (mmHg, signed; NaN with no pressure), as the Change lens colours it (model.ts: P − ref, the same reference Congestion counts from); with no
 *  reference, 0. UI review 4 Dec, B-02 (decided): under the Change and Since keys (−12 … +12 mmHg) the labels print this, "+7.9", not the absolute pressure. */
export function changeAt(id: string, P: number | null, env: Pick<ReadEnv, 'refStation' | 'refP'>): number {
  if (P == null || !Number.isFinite(P)) return NaN;
  const ref = env.refStation?.(id) ?? (env.refP ? env.refP[NI.get(id) ?? -1] : undefined);
  return ref != null && Number.isFinite(ref) ? P - ref : 0;
}
/** A change as the Change key writes its ends: a true plus or minus, "0.0" with none. */
export function fmtChange(v: number): string {
  if (!Number.isFinite(v)) return '—';
  const a = (Math.round(Math.abs(v) * 10) / 10).toFixed(1);
  return Number(a) === 0 ? '0.0' : `${v > 0 ? '+' : '−'}${a}`;
}

/** The lenses that give a station a reading of their own (the rest read pressure). Pressure drop and Congestion count in mmHg as pressure does, but of another quantity: the drop across the
 *  station's vessel, and the pressure above healthy (Mohammad, 4 Dec, bug hunt M4, his pick "The drop the key names": the labels under those keys printed the absolute pressure). */
export type ReadingLens = 'pressure' | 'drop' | 'heat' | 'delta' | 'flow' | 'velocity' | 'oxygen';
export const readingLensOf = (lens: string): ReadingLens =>
  (lens === 'since' ? 'delta' : lens === 'drop' || lens === 'heat' || lens === 'delta' || lens === 'flow' || lens === 'velocity' || lens === 'oxygen' ? lens : 'pressure');

/** The vessel whose drop a station prints under the Pressure drop lens (the lens colours each vessel by the pressure lost along it, model.ts): the vessel the station is named for (STATION_VESSEL),
 *  else the shown vein through the station that carries the most blood, else the liver bed or any vessel at it that carries the most. -1: none. */
export function dropVessel(id: string, Q: ArrayLike<number>, veinShown: (edge: string) => boolean): number {
  // (a heart chamber is a pool, not a vessel: it has no drop of its own, and the vein that empties into it is not it; the right atrium printed the IVC's drop as its own, owner's audit
  // 14 Dec 2026, "Right atrium 11.9 mmHg drop")
  if (CHAMBERS.has(id)) return -1;
  const own = (STATION_VESSEL as Record<string, string>)[id], ok = own ? EI.get(own) : undefined;
  if (ok !== undefined && veinShown(own!)) return ok;
  let best = -1, bestQ = -1, any = -1, anyQ = -1;
  for (let k = 0; k < edges.length; k++) {
    const e = edges[k]!;
    if ((e.from !== id && e.to !== id) || e.kind === 'wedge' || e.kind === 'artery' || e.kind === 'arteriole') continue;
    const q = Math.abs(Q[k] ?? 0);
    if (q > anyQ) { anyQ = q; any = k; }
    if (e.kind !== 'liver' && e.id !== 'TIPS' && e.id !== 'DIPS' && veinShown(e.id) && q > bestQ) { bestQ = q; best = k; }
  }
  return best >= 0 ? best : ok ?? any;
}

export interface FrameIn { P: ArrayLike<number>; Pf?: ArrayLike<number>; Q: ArrayLike<number>; Qf?: ArrayLike<number>; D: ArrayLike<number> }
export interface ReadEnv {
  f: FrameIn;
  /** The healthy patient (its flows give the flow lens's change). */
  healthy: { Q: ArrayLike<number> } | null;
  /** The node pressures a change counts from (REF(): a pinned moment's, a slide's, else the healthy patient's). */
  refP: ArrayLike<number> | null;
  /** Where `refP` is the healthy patient's: the healthy reading of what a station prints (its bar's), so a change is counted from the same quantity. Absent: the node's pressure. */
  refStation?: ((id: string) => number | null) | null;
  /** The lens the figure wears ('delta' too: the Change lens, or Compare's Change view). */
  lens: string;
  /** The lens whose colour key the slide shows on the figure (names the unit its labels then leave bare, unit-rule.ts); absent: none. */
  key?: string | null;
  /** Comparing with a pinned moment (compareSnap). */
  cmp: boolean;
  /** The change counts from an earlier state of this patient (a slide's Since reference), not the healthy one: its words say "vs before". */
  before?: boolean;
  /** A talk is on. */
  presenting: boolean;
  /** This station is the selected one. */
  selected: boolean;
  /** The slide's words light this station (termTone). */
  lit: boolean;
  /** Whether a vessel (a topology edge id) is drawn and is a vein, not an artery or a hidden piece (`x.vis && !x.isArt && !x.ghost`). */
  veinShown(edge: string): boolean;
  /** The patient's params (the Warren shunt's tied-off coronary vein reads a dash). */
  params?: unknown;
}

export interface Extras {
  /** The lens the reading is of (its widest number sets the box). */
  lens: ReadingLens;
  /** The number in place of the pressure (flow, velocity, saturation, or the dash of a tied-off vein); null: the station's own pressure stands. */
  number: string | null;
  /** The unit, said only where the label carries it (a slide, or the selected station; a pressure's "mmHg"). */
  unit: string;
  /** The change badge, "+7.9" / "−12%" ("" none) and which way. */
  delta: string; up: boolean;
  /** "no flow" or "stasis" (velocity lens). */
  alert: string;
  /** Words standing in place of the number: "microcirculation" (a bed has no single velocity) or "collaterals closed" (a station whose only vessels are closed collaterals). */
  note: string;
  /** The number in place of the pressure before it was formatted, where it is in mmHg (a drop, a rise above healthy, a change): the printed notes round it once from here (controller.ts). */
  raw?: number;
  /** The change badge's value before it was formatted, where it is in mmHg (a pressure above or below its reference): the printed notes round it once from here. */
  deltaRaw?: number;
  /** What the station read at the slide this one compares with (earlier.ts), as the label prints it: it stands before the number, "25.5 to", and no change badge beside it. */
  was?: string;
  /** A stent point's number colour and whether the Doppler samples it (stent-labels.ts). */
  tint?: string; gate?: boolean;
}
export const NO_EXTRAS: Extras = Object.freeze({ lens: 'pressure' as ReadingLens, number: null, unit: '', delta: '', up: false, alert: '', note: '' });

/** What a change is a change from: the state the compare card holds, or a healthy patient (a bare "+12.9" next to a reading said neither: Where is the resistance 4, reviewer 24 Nov 2026). */
const versus = (env: { cmp: boolean; before?: boolean; lens?: string }): string => (comparesWithBefore(env) ? 'vs before' : 'vs healthy');
/** Whether a change counts from an earlier state of this patient, not from the healthy one: Compare's pinned moment, or the state the slide's Since lens holds
 *  (a Since figure printed "+2.9 mmHg vs healthy" over a change from one unit of blood to three; reviewer, 14 Dec 2026). */
export const comparesWithBefore = (env: { cmp: boolean; before?: boolean; lens?: string }): boolean => env.cmp || !!env.before || env.lens === 'since';
/** A signed change as the labels write it: a true plus or minus. */
export const signed = (d: number, txt: string): string => `${d > 0 ? '+' : '−'}${txt}`;
const fmt1 = (v: number): string => (Math.round(Math.abs(v) * 10) / 10).toFixed(1);
/** fmtFlow: a flow under 0.05 L/min but above nothing reads "< 0.1". */
export function fmtFlow(v: number): string {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a > 0.0005 && a < 0.05) return v < 0 ? '−< 0.1' : '< 0.1';
  return (v < 0 && Number(a.toFixed(1)) !== 0 ? '−' : '') + a.toFixed(1);
}

/** Blood entering a node per minute (L/min), from every model vessel. The portal vein's station reads the portal vein's own flow, as the tile does. */
export function throughput(Q: ArrayLike<number>, id: string): number {
  if (id === 'CONF') return (Q[EI.get('PV_TRUNK')!] ?? 0) * 0.06;
  let sum = 0;
  for (let k = 0; k < engineEdges.length; k++) {
    const e = engineEdges[k]!;
    if (e.kind === 'wedge') continue;
    const q = Q[k] ?? 0;
    if (e.to === id && q > 0) sum += q;
    else if (e.from === id && q < 0) sum -= q;
  }
  return sum * 0.06;
}

/** The one reading rule. Keeps the badges' on/off state between calls (a station's key), so a value at a threshold does not flicker its badge. */
export class StationExtras {
  private readonly badges = new Map<string, boolean>();
  private oxy: { Q: ArrayLike<number>; res: OxygenResult } | null = null;

  private badge(key: string, v: number, on: number, off: number): boolean {
    const shown = v >= on || (!!this.badges.get(key) && v >= off);
    this.badges.set(key, shown);
    return shown;
  }
  /** deltaHere: on a slide only the stations its words point at; else the selected station, the Change lens, and while comparing. */
  static deltaHere(env: Pick<ReadEnv, 'presenting' | 'lit' | 'selected' | 'lens' | 'cmp'>): boolean {
    return env.presenting ? env.lit : env.selected || env.lens === 'delta' || env.cmp;
  }

  /** The extras of station `id` (a topology node id), whose own pressure is `P` (mmHg, null when unknown). */
  read(id: string, P: number | null, env: ReadEnv): Extras {
    if (id === 'HA') return NO_EXTRAS;   // (the hepatic artery's label is its name only)
    if (tiedOff(env.params as never, id)) return { ...NO_EXTRAS, number: '—' };
    const lens = readingLensOf(env.lens);
    // the unit is said once: by the lens key where the slide shows one that counts in it (the label stands bare), else by the label, on a slide or when selected (unit-rule.ts labelUnit)
    const sayOf = (unit: string) => labelUnit({ selected: env.selected, presenting: env.presenting, key: env.key, unit });
    const sayUnit = env.selected || env.presenting;
    const dHere = StationExtras.deltaHere(env);
    if (lens === 'pressure') {
      let delta = '', up = false, deltaRaw: number | undefined;
      const ref = env.refStation?.(id) ?? (env.refP ? env.refP[NI.get(id) ?? -1] : undefined);
      if (P != null && ref != null && Number.isFinite(ref) && dHere && this.badge((env.cmp ? 'pc:' : 'p:') + id, Math.abs(P - ref), badgeOn(env.cmp), badgeOff(env.cmp))) {
        delta = signed(P - ref, sayUnit ? `${fmt1(P - ref)}${sayOf('mmHg') ? ' mmHg' : ''} ${versus(env)}` : fmt1(P - ref));
        up = P > ref; deltaRaw = P - ref;
      }
      return { ...NO_EXTRAS, unit: sayOf('mmHg'), delta, up, ...(deltaRaw != null ? { deltaRaw } : {}) };
    }
    const Q = env.f.Qf ?? env.f.Q;
    if (lens === 'drop') {
      // (a chamber has no drop: its label says so with a dash and no unit, as a tied-off station does)
      if (CHAMBERS.has(id)) return { ...NO_EXTRAS, lens: 'drop', number: '—' };
      const v = dropAt(id, env.f, env.veinShown);
      return { ...NO_EXTRAS, lens: 'drop', number: Number.isFinite(v) ? fmt1(v) : '—', unit: sayOf(LENS_UNIT.drop), ...(Number.isFinite(v) ? { raw: v } : {}) };
    }
    // (the change is the number: no badge beside it)
    if (lens === 'delta') {
      const c = changeAt(id, P, env);
      return { ...NO_EXTRAS, lens: 'delta', number: fmtChange(c), unit: sayOf(changeUnit(comparesWithBefore(env))), ...(Number.isFinite(c) ? { raw: c } : {}) };
    }
    if (lens === 'heat') {
      const v = heatAt(id, P, env);
      return { ...NO_EXTRAS, lens: 'heat', number: Number.isFinite(v) ? fmt1(v) : '—', unit: sayOf(LENS_UNIT.heat), ...(Number.isFinite(v) ? { raw: v } : {}) };
    }
    if (lens === 'oxygen') {
      if (!this.oxy || this.oxy.Q !== Q) this.oxy = { Q, res: oxygenSat(Q, env.f.Pf ?? env.f.P) };
      const sat = this.oxy.res.node[NI.get(id) ?? -1] ?? NaN;
      return { ...NO_EXTRAS, lens: 'oxygen', number: Number.isFinite(sat) ? String(Math.round(sat * 100)) : '—', unit: sayOf('% O₂') };
    }
    if (lens === 'flow') {
      const v = throughput(Q, id);
      let delta = '', up = false;
      if (env.healthy && !env.cmp) {
        const r = throughput(env.healthy.Q, id);
        if (r > 0.02 && dHere && this.badge('q:' + id, Math.abs(v - r) / r, 0.3, 0.25)) {
          // (the flow's change always counts from the healthy patient's flow, whatever the pressures count from)
          delta = signed(v - r, `${Math.round((Math.abs(v - r) / r) * 100)}%${sayUnit ? ` ${versus({ cmp: false })}` : ''}`);
          up = v > r;
        }
      }
      return { ...NO_EXTRAS, lens: 'flow', number: fmtFlow(v), unit: sayOf('L/min'), delta, up };
    }
    // velocity: the fastest the Doppler would read in a vessel at the station (a station named for a vessel reads that vessel)
    let best = 0, bestK = -1, tubes = 0, bed = false;
    for (let k = 0; k < edges.length; k++) {
      const e = edges[k]!;
      if (e.from !== id && e.to !== id) continue;
      if (e.kind === 'liver') { if (env.veinShown(e.id)) bed = true; continue; }
      if (!env.veinShown(e.id) || e.id === 'TIPS' || e.id === 'DIPS') continue;   // (the stents have their own labels)
      tubes++;
      const v = Math.abs(dopplerVel(env.f, k) as number);
      if (bestK < 0 || v > best) { best = v; bestK = k; }
    }
    const own = (STATION_VESSEL as Record<string, string>)[id], ok = own ? EI.get(own) : undefined;
    if (ok !== undefined && env.veinShown(own!)) { bestK = ok; best = Math.abs(dopplerVel(env.f, ok) as number); }
    if (!tubes) return { ...NO_EXTRAS, lens: 'velocity', note: bed ? 'microcirculation' : 'collaterals closed' };
    const jf = judgeFlow(best, null, null);
    return { ...NO_EXTRAS, lens: 'velocity', number: String(Math.round(best)), unit: sayOf('cm/s'), alert: jf.none ? 'no flow' : jf.stasis ? 'stasis' : '' };
  }
}

/** The widest a number of this lens ever sets (the box is laid out at it: `pad: 3` on a velocity or saturation, so "9" and "112" keep one box). */
export const WIDEST: Record<ReadingLens, string> = { pressure: '00.0', drop: '00.0', heat: '00.0', delta: '+00.0', flow: '0.0', velocity: '000', oxygen: '000' };
/** The number as the layout reserves it: the lens's widest, or the number itself where it prints wider (a flow under 0.05 L/min writes "< 0.1", a reversed one "−< 0.1", past the '0.0' the
 *  flow lens reserves: the text ran out of its box; UI review 4 Dec, B-09). Character for character, as the box is laid out in the same digits. */
export function reservedNumber(lens: ReadingLens, number: string): string {
  const w = WIDEST[lens];
  return number.length > w.length ? number.replace(/\d/g, '0') : w;
}
/** The widest change badge a lens ever sets (laid out once the badge may appear). */
export const WIDEST_DELTA: Record<ReadingLens, string> = { pressure: '+00.0', drop: '', heat: '', delta: '', flow: '+000%', velocity: '', oxygen: '' };
/** The change badge as the layout reserves it: the widest number the lens sets, then whatever words follow the number in the badge now. On a slide (or a selected station) the badge says its unit and what it is
 *  against ("+8.3 mmHg vs healthy"); the number alone was reserved, so those words ran past the label's box and off the screen's edge (Next bleed 9 on an iPhone, capture 2c00c0ce). */
export function reservedDelta(lens: ReadingLens, actual: string): string {
  const w = WIDEST_DELTA[lens];
  if (!w) return actual;
  const tail = /^[+−-]?[\d.,]+%?(.*)$/.exec(actual)?.[1] ?? '';
  return w + tail;
}
