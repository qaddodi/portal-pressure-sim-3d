// Help › Touch's rows (07-interactions I-06): plain data, so node tests read the words the Guide shows (tests/help-touch.test.ts).
import { HOLD_MS, DOUBLE_TAP_MS, TURN_HOME_MS } from '../surface/gesture.ts';

const sec = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
/**
 * Help > Touch (controls audit, 2 Dec 2026): what a finger does, in one list. The times are the gesture table's (surface/gesture.ts), so the words and the recognisers cannot drift apart;
 * the rest is what scene/gesture/controller.ts, the Play bar, the context menu (docs/approved/context-menu.md) and the slider row (docs/approved/sliders.md) do. tests/help-touch.test.ts.
 */
export const TOUCH_GESTURES: readonly { how: string; what: string }[] = [
  { how: 'Tap', what: 'Opens what is under your finger: a vessel, an organ, the belly\u2019s fluid or a label.' },
  { how: 'Drag', what: 'Moves the figure. Fit brings it home.' },
  { how: 'Two fingers', what: 'Pinch to zoom, and move the figure with the same two fingers.' },
  { how: `Double tap (within ${sec(DOUBLE_TAP_MS)})`, what: 'Zooms in on that point.' },
  { how: 'Double tap, hold, slide', what: 'Zooms with one finger: slide down to zoom in, up to zoom out.' },
  { how: `Hold still (${sec(HOLD_MS)}), then drag`, what: `Turns the figure instead of moving it. It turns back by itself ${sec(TURN_HOME_MS)} after you lift.` },
  { how: 'Hold Play', what: 'Opens the speed menu.' },
  { how: 'Hold a vessel or an organ, then lift', what: 'Opens its card on a phone; on an iPad, the list of what you can do with it.' },
  { how: 'Tap a slider\u2019s number', what: 'Gives \u2212 and + for one step at a time; they fold back after a few seconds.' },
  { how: 'Drag, pinch or double tap in a talk', what: 'Moves nothing: the slide holds the figure. A tap still opens what is under your finger.' },
  { how: 'Swipe sideways on a slide', what: 'Goes on (left) or back (right) while you present.' },
  { how: 'Hold on the figure while presenting', what: 'Shows the laser pointer where you hold.' },
  { how: 'Apple Pencil', what: 'Works as a finger everywhere.' },
];
