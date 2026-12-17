// What the capture's still check (capture-settle.ts `arriving`) says while it waits, kept apart from the page so a Node test and the snapshot's waiter (snapshot/readiness.ts
// waitKind) read the kind of a wait without loading React.
import { circuitChangeWaiting } from './settle-circuit.ts';

/** What `arriving` says while the page waits on something that is coming (data, a camera), by kind. A waiter that gives each kind its own patience (the snapshot's
 *  WAIT_CAPS) reads the kind from here, never from the wording: the chart reason once said "working out" where the snapshot's pattern looked for "working this out" and waited
 *  the 3 s of motion for data (12 Dec review). A reason not in this table is motion. */
export const WHY = {
  press: "a control's press has not reached the slide yet",
  camera: 'the camera is moving',
  reading: 'a reading on a card is still "…" (its number has not arrived)',
  chart: 'a chart on a card is still working out the patient on screen',
  menu: 'the treatment menu has not worked out its dots yet',
  beat: "the pressure strip has not caught up with the slide's numbers (its history is still coming, or the model is still easing to the slide)",
  figure: "the figure has not reached the slide's state yet (its labels would print the slide before's patient)",
  cue: 'a "Preparing…" cue is up (the lobule, a pane or a dive is still being made)',
  liver: "the liver's scars are still being laid (it is drawn smooth until they are)",
  noCard: 'no card is up yet',
} as const;
const WHY_KIND: Record<keyof typeof WHY, 'data' | 'camera'> = {
  press: 'data', camera: 'camera', reading: 'data', chart: 'data', menu: 'data', beat: 'data', figure: 'data', cue: 'data', liver: 'data', noCard: 'data',
};
const CAMERA_TOO = [circuitChangeWaiting({ moving: true })];
/** The kind of one reason `arriving` gave ('' when it is motion or not one of its own); a joined reason takes its first part's kind. */
export const whyKind = (why: string): 'data' | 'camera' | '' => {
  const first = why.split('; ')[0] ?? '';
  if (CAMERA_TOO.includes(first)) return 'camera';
  for (const k of Object.keys(WHY) as (keyof typeof WHY)[]) if (first.startsWith(WHY[k])) return WHY_KIND[k];
  return '';
};
const esc = (w: string): string => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The reasons that say the page is not yet showing the slide's own state (a press, the figure, the pressure strip, the menu's dots): a picture taken with one of them up is FAILED and
 *  retaken (capture-all.ts). Made from the words above, so a reworded reason cannot fall out of it. */
export const STATE_WHY = new RegExp([WHY.press, WHY.figure, WHY.beat, WHY.menu].map(esc).join('|'));
