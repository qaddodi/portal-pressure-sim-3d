// What the snapshot host knows of the model's saved state: the one the page last eased to (`saved`), the one the host last put back (`pinned`), and whether the page has moved the model since that
// pin. Pure, so a Node test drives the sequences (tests/pin-state.test.ts); host-pin.ts feeds it from the engine client's sends.
//
// Root cause of the 30 s waits after the choices (his brief capture of 9ee899b3, 13 Dec: Children with PVT 8 and Same pressure, different kidney 12 each lost 2 x 30 s, 122 s of a 200 s run): the pin
// was called stale only when `saved !== pinned`, by identity. A parameter button (setParams) leaves `saved` null and `pinned` on the slide's own state; pressing the slide's own button back is a
// morph to that very same state object, so `saved === pinned` and the press was taken for no move: the host waited for the morph to end with the model paused (it never does), 60 s, cut at the
// phase's 30 s. A morph or restore the page sends is a move of the model whatever state it names.
import type { ToWorker } from '../../engine/hales/host/protocol.d.ts';

export type Snap = { t?: number } & Record<string, unknown>;

/** What the page sends that leaves the live model somewhere other than one saved state: a new patient, new settings, an action, days, a step or a settle. */
export const UNPINS: ReadonlySet<ToWorker['type']> = new Set<ToWorker['type']>(['init', 'preset', 'reset', 'setParams', 'action', 'advance', 'lapse', 'lapseFast', 'step', 'settle', 'preroll']);
/** What changes the model after the saved state and must be sent again after it is put back (a slide that turns the breath off as it begins). */
export const AFTER: ReadonlySet<ToWorker['type']> = new Set<ToWorker['type']>(['breath']);

/** A capture's own press lands at once: the engine eases a change of patient over `ms`, and a picture waits that long behind a button (the choice rows' ui, 430 to 990 ms).
 *  Under the capture's still a morph is sent with no easing (the worker lands it whole, as a slide landing does); a learner's press keeps its ease. */
export function landedAtOnce(m: ToWorker, stillOn: boolean): ToWorker {
  if (!stillOn || m.type !== 'morph' || !(m.ms > 0)) return m;
  return { ...m, ms: 0 };
}

export interface PinState {
  /** the page eased to this saved state (a morph or restore), or null after anything that leaves the model elsewhere */
  readonly saved: Snap | null;
  /** the saved state last put back */
  readonly pinned: Snap | null;
  /** the page sent a morph or restore since the last pin, to whatever state: the model is off the pinned moment */
  readonly moved: boolean;
  /** a saved state that is not the pinned one, or any morph since the pin */
  stale(): boolean;
  /** one message the page sent to the engine; true when it moved the model */
  sent(m: { type: ToWorker['type']; snap?: unknown; running?: boolean }): boolean;
  /** the host put `snap` back and the page has not sent since */
  pin(snap: Snap): void;
}

export function createPinState(): PinState {
  const s = {
    saved: null as Snap | null, pinned: null as Snap | null, moved: false,
    stale(): boolean { return s.saved !== s.pinned || s.moved; },
    sent(m: { type: ToWorker['type']; snap?: unknown; running?: boolean }): boolean {
      if (m.type === 'morph' || m.type === 'restore') { s.saved = m.snap as Snap; s.moved = true; return true; }
      if (UNPINS.has(m.type)) { s.saved = null; return true; }
      if (AFTER.has(m.type)) return true;
      return m.type === 'run' && !!m.running;
    },
    // (a morph the page sent while the host waited for its own pin to be confirmed is not covered by it: only a pin of the state the page last saved clears the move)
    pin(snap: Snap): void { s.pinned = snap; if (s.saved === snap) s.moved = false; },
  };
  return s;
}
