// The two small rules the Story (Story.tsx) and its tests share, kept out of the component so a node test can drive them.
import { useShell } from '../shell/store.ts';

/** The Chart sheet goes from where it is drawn when the figure or Compare is to be seen (it covers the figure: bigtime.css). One door for every card's actions; it never closes another menu. */
export const leaveChart = (): void => { const sh = useShell.getState(); if (sh.sheet === 'timeline') sh.close(); };

/** The moment whose card the story rests on for a pin at `day`: the last one at or before it (the first when the pin is before them all). */
export function momentFor(days: readonly number[], day: number): number {
  let at = 0;
  for (let k = 0; k < days.length; k++) { if (days[k]! <= day + 1e-9) at = k; else break; }
  return at;
}
