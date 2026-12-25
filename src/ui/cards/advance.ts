import { stepNext, useUi } from '../ui-store.ts';
import { finishTalk } from './finish.ts';
import { clock } from '../../clock/frame.ts';

/** How long the first swipe past the last slide stays armed: the second swipe within this finishes the talk (owner, 19 Dec: "A: check mark, word on Mac"). */
export const ARM_MS = 4000;
let armed: { at: string; until: number } | null = null;
const here = (): string => { const s = useUi.getState(); return `${s.deck?.id ?? ''}:${s.pos.stop}`; };

/** The first swipe past the end has bumped the card and the next one finishes (a different slide, or the time out, disarms it). */
export const swipeEndArmed = (): boolean => armed !== null && armed.at === here() && clock.now() < armed.until;

export type Advance = 'moved' | 'finished' | 'armed';

/** From the last stop a press (button, arrow key, clicker, notes window) finishes at once; a swipe arms the first time (the card eases back) and a second finishes. */
export function endTalk(how: 'press' | 'swipe'): Advance {
  if (how === 'swipe' && !swipeEndArmed()) { armed = { at: here(), until: clock.now() + ARM_MS }; return 'armed'; }
  armed = null;
  finishTalk();
  return 'finished';
}

/** Next, everywhere: a step of the talk, or from its last stop the end (E-3, E-4: one decision site for the button, the keys, the swipe and the notes window). */
export const advance = (how: 'press' | 'swipe' = 'press'): Advance => (stepNext() === 'moved' ? 'moved' : endTalk(how));
