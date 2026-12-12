// The static renderer's position rule (docs/snapshot.md, "Static method"), pure of the page: where the talk's stop and beat pointer must stand for a compiled slide state, decided from the
// talk's own stop list and nothing else, so the page is set there in one step and no earlier slide is walked (a Node test drives it: tests/static-apply.test.ts).

/** What the rule reads of a stop (presenter-machine `Stop`: only its kind and, for a slide, its beat count). */
export interface PosStop { kind: string; beats?: number }
export interface DirectPos { stop: number; beat: number }

/** The presenter's own pointer for the state, or null when the stop list cannot reach it (not a slide, past the end, a beat the slide does not have): the caller then walks as before. */
export function directPos(stops: readonly PosStop[], stop: number, beat: number): DirectPos | null {
  const s = stops[stop];
  if (!s || s.kind !== 'slide' || !Number.isInteger(stop) || !Number.isInteger(beat)) return null;
  const n = s.beats ?? 1;
  if (beat < 0 || beat >= n) return null;
  return { stop, beat };
}

/** True when the pointer already stands where the state wants it (nothing to set, nothing to wait for). */
export const atPos = (p: DirectPos, want: DirectPos): boolean => p.stop === want.stop && p.beat === want.beat;

/** Which way the cards enter from, as the store's `go` and `move` set it: forward when the target is the same stop or later. */
export const dirTo = (from: DirectPos, to: DirectPos): 1 | -1 => (to.stop > from.stop || (to.stop === from.stop && to.beat >= from.beat) ? 1 : -1);

/** The one switch of the direct apply: off by default, so the walk of host-slide.ts behaves as it always has. */
let on = false;
export const setStaticApply = (v: boolean): void => { on = v; };
export const staticApplyOn = (): boolean => on;
