// A value that changes under a fade (the original's swapFade): the old fades out on the exit curve, the new is put in, and it fades in. The one way a rating word (and the colour that goes
// with it) changes on a card: the Readouts' rows and the data card's tiles both read it, so a word never changes, or turns colour, in one frame (HUMANIZED-DESIGN s2; UI critique 5 Dec, item 3).
// `instant` puts the new value in at once (a band the model has not yet faded to, a row being built). Opacity only, on the compositor.
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { D_FLIP, D_SMALL, EASE_ARRIVE, EASE_IN } from '../motion.ts';

export function useSwapped<T>(target: T, ref: RefObject<HTMLElement | null>, instant: boolean): T {
  const [shown, setShown] = useState(target);
  const latest = useRef(target); latest.current = target;
  const pend = useRef(false);
  useLayoutEffect(() => {
    if (Object.is(shown, target) || pend.current) return;
    const el = ref.current;
    if (instant || !el || !el.animate || !el.isConnected) { setShown(target); return; }
    pend.current = true;
    const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D_FLIP, easing: EASE_IN, fill: 'forwards' });
    const done = () => { pend.current = false; setShown(latest.current); a.cancel(); el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: D_SMALL, easing: EASE_ARRIVE }); };
    void a.finished.then(done, done);
  }, [target, shown, instant, ref]);
  return shown;
}

/** Several strings that change together under one fade (a rating word and its rate, a word and its "not measured" mark), as one value useSwapped can compare, and back.
 *  The parts are joined by a character no word holds, so a part keeps every character it has: a flag written as a leading "1" ate the "1" of "10 or more" (5 Dec capture, PPG). */
const SEP = '\u0000';
export const swapKey = (...parts: readonly string[]): string => parts.join(SEP);
export const swapParts = (key: string): string[] => key.split(SEP);

