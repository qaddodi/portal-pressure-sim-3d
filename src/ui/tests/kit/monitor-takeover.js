// @ts-check

// The pressure monitor taking a picture's place for one measurement, and giving it back (Mohammad, 15 Nov 2026: "the monitor should REPLACE the
// scope, then once the reading is done it fades away and the scope render comes back"). Two measurements play the monitor on a card of their own
// (Tests › Scope's EUS-PPG, eus-ppg.js; Tests › HVPG's PPG by IR, ir-ppg.js). Before this, each kept the monitor up for good once it had run: the
// EUS-PPG's panel stayed over the scope until the next run, the PPG by IR's stood in the HVPG tracing's place until the HVPG was measured again.
// One rule for both, here:
//   run   the measurement is playing: the monitor stands in the picture's place.
//   hold  the reading is done: the monitor stays up with the result for HOLD_MS (a tap takes it away sooner), so the number can be read.
//   idle  the monitor has faded away and the picture is back.
// createTakeover is the clock of that (pure: the timer is injected, tests/monitor-takeover.test.js). createSwap does the hand-over on the page:
// the one that leaves fades out, then the one that comes fades in, so nothing pops in or out (Reduce Motion keeps the fade: a cross-fade is allowed,
// an instant swap is not).

/** @typedef {number | ReturnType<typeof setTimeout>} Timer */
/** How long a finished reading stays up, ms. */
export const HOLD_MS = 6000;   // motion-scale: not a move (a wait: the time to read the result)

/**
 * The phases of one takeover: 'idle' → 'run' → 'hold' → 'idle'. `onChange(phase)` is called on every change of phase.
 */

/** @param {{ hold?: number, onChange?: (phase: string) => void, timer?: { set(f: () => void, ms: number): Timer, clear(id: Timer): void } }} [o] */
export function createTakeover({ hold = HOLD_MS, onChange = () => {}, timer = { set: (f, ms) => setTimeout(f, ms), clear: (id) => clearTimeout(/** @type {number} */ (id)) } } = {}) {
  let phase = 'idle', id = /** @type {Timer} */ (0);
  const go = (/** @type {string} */ next) => { if (next === phase) return; phase = next; onChange(phase); };
  const stop = () => { if (id) { timer.clear(id); id = 0; } };
  return {
    phase: () => phase,
    /** The monitor is standing in the picture's place (a run, or its result held). */
    shown: () => phase !== 'idle',
    /** A measurement starts: the monitor takes the place (a result still held goes at once, the new run being under way). */
    start() { stop(); go('run'); },
    /** The measurement ended: `done` (it reached its result) holds the result, anything else (stopped, cancelled) gives the place back. */
    finish(/** @type {boolean} */ done) { stop(); if (phase === 'idle') return; if (!done) { go('idle'); return; } go('hold'); id = timer.set(() => { id = 0; go('idle'); }, hold); },
    /** Give the place back now (a tap on the held result, a new patient, the card going away); a run in play is left to finish its own way. */
    close() { stop(); if (phase === 'hold') go('idle'); },
    /** Give the place back whatever the phase (the card goes away, a new patient is loaded). */
    reset() { stop(); go('idle'); },
    dispose() { stop(); },
  };
}

