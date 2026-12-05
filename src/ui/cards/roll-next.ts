import { STAGGER } from './rail.ts';
import { reduced } from '../a11y/motion.ts';
// What a card's Roll shows next when its text changes (Roll.tsx). Pure, so a node test reads it.
export interface RollState { cur: string; prev: string | null; n: number }
/** The next state for a new text. A value that comes while a roll runs joins it: the coming number takes the newest text where it stands and the leaver goes on fading.
 *  A new roll there remounted the half-arrived number as a leaver at full opacity, so a drag flickered (4 Dec M-07). */
export const rollNext = (s: RollState, text: string): RollState => (s.cur === text ? s : s.prev !== null ? { ...s, cur: text } : { cur: text, prev: s.cur, n: s.n + 1 });

// Numbers roll in the order the change travels (owner's pick 4, UI critique 5 Dec 2026: "Yes, 40 ms steps"). Every number that starts a roll in the same moment joins one batch; the
// batch finds the site of the change (the reading on the circuit that moved most, for its size) and each number starts its same roll one step later per station it stands from that
// site, along the circuit gut to heart. A sinusoidal block rolls the sinusoid and the wedge first, the portal side after; the hepatic veins, IVC and RA do not move and so do not roll.
// A reading off the circuit (a flow, a score) starts with the first. Reduce Motion keeps one moment for all. The step is the card rail's own stagger (rail.ts STAGGER).
// The delay is written once per roll as --roll-delay on the number's box, read by the roll's animations (deck-ui.css .dk-roll-in/out, the Readouts' .odo); never per frame.

export const ROLL_STEP_MS = STAGGER;
/** The most steps a number waits: the far end of the circuit starts at most this many steps after the site. */
export const ROLL_MAX_STEPS = 4;

/** Where each reading stands on the circuit, gut to heart (the stations of the Gut to Heart chart). A gradient stands where its larger end is measured. */
export const STATION: Readonly<Record<string, number>> = {
  smv: 0, sv: 0, spl: 0, gut: 0, splanchnic: 0,
  varix: 0.5, gv: 0.5, wall: 0.5,
  pv: 1, ppg: 1, pvVel: 1, pvFlow: 1,
  sin: 2, whvp: 2, hvpg: 2,
  fhvp: 3, hv: 3,
  ivc: 4,
  ra: 5,
};

export interface RollChange { k: string | null | undefined; from: number; to: number }

/** The delay (ms) of each change's roll, in the order given. Pure: a node test reads it. */
export function causalDelays(changes: readonly RollChange[], step = ROLL_STEP_MS, maxSteps = ROLL_MAX_STEPS): number[] {
  const pos = changes.map((c) => (c.k != null && c.k in STATION ? STATION[c.k]! : null));
  let site: number | null = null, best = -1;
  changes.forEach((c, i) => {
    const p = pos[i];
    if (p == null || !Number.isFinite(c.from) || !Number.isFinite(c.to)) return;
    const rel = Math.abs(c.to - c.from) / Math.max(Math.abs(c.from), 1e-6);
    if (rel > best) { best = rel; site = p; }
  });
  return pos.map((p) => (p == null || site == null ? 0 : Math.min(maxSteps, Math.round(Math.abs(p - site))) * step));
}

/** The first number in a text ("16.4", "−2.1", "114/68" reads 114), or NaN. */
export const numberIn = (t: string): number => { const m = /[-−]?\d+(?:[.,]\d+)?/.exec(t); return m ? Number(m[0].replace('−', '-').replace(',', '.')) : NaN; };

type Item = { el: HTMLElement; change: RollChange };
let batch: Item[] = [];
/** A number's box starts a roll from text `from` to `to`: it joins this moment's batch, and its --roll-delay is written before the frame is painted. */
export function queueRoll(el: HTMLElement | null, k: string | null | undefined, from: string, to: string): void {
  if (!el) return;
  batch.push({ el, change: { k, from: numberIn(from), to: numberIn(to) } });
  if (batch.length === 1) queueMicrotask(flush);
}
function flush(): void {
  const items = batch; batch = [];
  const ds = reduced() ? items.map(() => 0) : causalDelays(items.map((x) => x.change));
  items.forEach((x, i) => { if (ds[i]) x.el.style.setProperty('--roll-delay', `${ds[i]}ms`); else x.el.style.removeProperty('--roll-delay'); });
}
