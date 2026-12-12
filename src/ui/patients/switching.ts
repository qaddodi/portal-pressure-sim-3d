// A patient is being switched: the numbers shown roll to the new patient's instead of landing at once (the model's own numbers never blend; only what is shown travels).
// Set when the load starts, cleared a moment after the new patient's first frames are in, so the first change of each tile happens inside the window.
import { create } from 'zustand';

import { clock, type TimerId } from '../../clock/frame.ts';
import { lazyPart } from '../../boot/lazy-part.ts';

/** The session a switch would lose, kept and put back (keep.ts): a chunk of its own, read in the first time a patient is switched (the boot entry is at its file ceiling, tests/boot-entry.test.ts).
 *  A read that fails leaves the switch as it was, with no Undo: a patient is never held back for it. */
export const keepPart = lazyPart<typeof import('./keep.ts')>(() => import('./keep.ts'));
export const SWITCH_WINDOW_MS = 900;
export const useSwitching = create<{ on: boolean }>(() => ({ on: false }));
let timer: TimerId | undefined;
export function switchBegins(): void { clock.cancel(timer); useSwitching.setState({ on: true }); timer = clock.after(switchEnds, 4000); }   // (a load that never answers lets go)
export function switchLands(): void { clock.cancel(timer); timer = clock.after(switchEnds, SWITCH_WINDOW_MS); }
export function switchEnds(): void { clock.cancel(timer); useSwitching.setState({ on: false }); }

// Which patient choice is the newest (12 Dec 2026 outside review, H2). Every way of changing the patient takes a ticket when it is ASKED FOR, before any wait: a tap in the menu, a command, a link
// pasted into the address, a restart. A choice that has to wait (a link's patient is saved first, a case asks, a session is kept) checks its ticket after each wait, and one that has been overtaken
// does nothing more: no patient, no settings, no camera. The engine's own load counter (patients/index.ts loadGen) is taken late, so a slower earlier choice could otherwise be the last to reach it
// and win over the one the learner made after it.
let latest = 0;
/** Take a ticket now; the function says whether it is still the newest choice. */
export function beginNavigation(): () => boolean {
  const mine = ++latest;
  return () => mine === latest;
}
