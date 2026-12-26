import { stepNext } from '../ui-store.ts';
import { finishTalk } from './finish.ts';

export type Advance = 'moved' | 'finished';

/** From the last stop every way of going on finishes at once, a swipe included (docs/approved/finish-next.md, 25 Dec). */
export function endTalk(): Advance {
  finishTalk();
  return 'finished';
}

/** Next, everywhere: a step of the talk, or from its last stop the end (E-3, E-4: one decision site for the button, the keys, the swipe and the notes window). */
export const advance = (): Advance => (stepNext() === 'moved' ? 'moved' : endTalk());
