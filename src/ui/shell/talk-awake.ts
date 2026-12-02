// The talk screen holds the screen awake for as long as a talk is on (W6, 2 Dec 2026). Until now only the presenter's window asked for the lock (deck/presenter-window.ts), so an iPad
// presenting on its own, with no second window, dimmed and locked in the middle of a talk. A talk is on while `useUi.deck` is set (state/deck.ts), so this follows that one answer: every way a
// talk starts or ends (start, Finish, Esc, ✕, leaveTalk, a test) is covered without a call in each place. The lock itself has one owner, deck/from2d/wake-lock.js: it is asked for here
// and in the presenter window (the other page), and it asks again when a hidden page returns.
import { useUi } from '../ui-store.ts';
import { keepAwake } from '../deck/from2d/wake-lock.js';

let off: (() => void) | null = null;

/** Starts following the talk (once; safe to call again): holds the lock while a deck is open, lets go when it closes. Returns the stop, for a test. */
export function holdAwakeWhileTalk(): () => void {
  if (off) return off;
  let on = useUi.getState().deck !== null;
  keepAwake(on);
  const unsub = useUi.subscribe((s) => {
    const now = s.deck !== null;
    if (now === on) return;   // (a slide turning or a second talk starting over the first changes nothing)
    on = now;
    keepAwake(on);
  });
  off = () => { unsub(); off = null; keepAwake(false); };
  return off;
}
