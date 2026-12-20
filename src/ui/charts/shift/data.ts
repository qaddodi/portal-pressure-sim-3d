// The change-from-healthy chart's inputs from the 3D engine (original: tool-shift.js configure/pin/progress read the deck's states; here the caller hands the same things over).
// A slide's state is what the engine's 'sequence' gives (client.sequence: fp, trail, start); the trail keys a time-lapse slide keeps are SHIFT_KEYS (original shiftTrail).
import type { SeqStep } from '../../../engine/client.ts';
import { SHIFT_KEYS, SHIFT_LINE, MOVED, shiftStages, stageVals, type ShiftSlide, type Readings, type Stage, type StageState, type Trail } from './model.ts';

/** The keys a time-lapse slide under this chart keeps day by day (original shiftTrail): every reading the chart draws. false for a slide with no time-lapse. */
export const shiftTrail = (s: { lapse?: unknown } | null | undefined): readonly string[] | false => (s?.lapse ? SHIFT_KEYS : false);

/** The chart's SVR is MAP ÷ CO, as the slide's equation ("MAP = CO × SVR") and its notes teach it ("93 ÷ 5 in health"). The engine's own svr is (MAP − RA) ÷ CO, which leaves out the right atrial pressure:
 *  on the chart CO 133 % × SVR 64 % came to 85 %, not the 91 % MAP it names (hyperdynamic 4). Taken here, once, for every state and every day of a trail, so the three lines multiply exactly. */
export const svrOfMapCo = (fp: Readings): Readings => (Number.isFinite(fp.map) && Number.isFinite(fp.co) && fp.co! > 0 ? { ...fp, svr: fp.map! / fp.co! } : fp);
const trailMapCo = (t: Trail): Trail => t.map((r) => { const i = SHIFT_KEYS.indexOf('svr') + 1, co = r[SHIFT_KEYS.indexOf('co') + 1]!, map = r[SHIFT_KEYS.indexOf('map') + 1]!; return co > 0 && Number.isFinite(map) ? r.map((v, j) => (j === i ? map / co : v)) : r; });

/** What the chart needs of a worked-out slide state (an engine 'seqStep'). */
export const stateOfStep = (st: Pick<SeqStep, 'fp'> & { trail?: unknown; start?: unknown }): StageState => {
  const start = (st.start as { fp?: Readings | null } | null) ?? null, trail = (st.trail as Trail | null) ?? null;
  return { fp: svrOfMapCo(st.fp as Readings), trail: trail ? trailMapCo(trail) : null, start: start ? { ...start, fp: start.fp ? svrOfMapCo(start.fp) : start.fp } : null };
};

export interface ShiftData { stages: Stage[]; vals: (Readings | null)[]; trails: (Trail | null)[] }
/** The chart's data from a deck's slides and each slide's state (by slide index; stateOf: the slide's state key when slides share one, else the slide index). */
export function shiftData(slides: readonly ShiftSlide[], states: (j: number) => StageState | null | undefined, stateOf?: readonly number[] | null): ShiftData {
  const named = shiftStages(slides, stateOf);
  const vals = named.map((s) => stageVals(s, states(s.j)));
  // (a state a slide's question names ("Is the heart failing?") is named by what changed from the state before it, as a textbook's table would: "CO up"; B5 of the notes review, 14 Dec 2026)
  const stages = named.map((s, i) => (/\?\s*$/.test(s.name) && i > 0 ? { ...s, name: changeName(vals[i - 1], vals[i]) } : s));
  return { stages, vals, trails: stages.map((s) => (s.start ? null : states(s.j)?.trail ?? null)) };
}

/** The state's name by its largest move off the one before: the reading and the way it went ("SVR down"), or "No change" when none moved. */
export function changeName(from: Readings | null | undefined, to: Readings | null | undefined): string {
  if (!from || !to) return 'Next state';
  const moves = SHIFT_KEYS.map((k) => ({ k, d: (to[k]! - from[k]!) / Math.max(Math.abs(from[k]!), 1e-6) }));
  const move = moves.filter((m) => Number.isFinite(m.d) && Math.abs(m.d) > MOVED).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
  return move ? `${SHIFT_LINE[move.k]![0]} ${move.d > 0 ? 'up' : 'down'}` : 'No change';
}
