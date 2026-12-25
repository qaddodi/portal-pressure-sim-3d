// @ts-check

import { hvpgNotMeasurable, stentedMetrics } from '../../../engine/hv-flag.ts';

// What lets a loop that runs while nothing changes skip its work, and nothing else: the picture it draws stays the same.
// (No DOM needed to import: the unit tests load it in Node.)

// The Pressure chart's glide: whether another display frame should be drawn. The chart draws its eased copy of the model's
// beat-filtered pressures (premium-feel R4: the shown state's filter, util.js createEaser), which settles once the model does
// (a drift under what it prints is taken at once), so the glide runs only while the line or the axis is on its way.

// The comparison line's deltas as shown, [label, text]: what the line is rebuilt from, and only when one of them changes.
// The rows (and the list of them) are kept and handed back each time, rewritten in place: a caller that keeps a result reads the
// latest. A row's text is built only when its number (or the formatter) is not the one it was built from.
/** @typedef {(v: number, d: number) => string} Fmt */
/** @typedef {Record<string, number>} CompareSide the frame metrics of one side; hvpg, liverPerfPct and shuntFraction are read. */
const CMP_ROWS = /** @type {[label: string, text: string][]} */ ([['HVPG', ''], ['Liver flow', ''], ['Shunting', '']]);
const cmpFrom = /** @type {(number | undefined)[]} */ ([undefined, undefined, undefined]), cmpFmt = /** @type {(Fmt | null)[]} */ ([null, null, null]),
  cmpShown = /** @type {[label: string, text: string][]} */ ([]);
function cmpRow(/** @type {number} */ i, /** @type {number} */ v, /** @type {number} */ digits, /** @type {string} */ unit, /** @type {Fmt} */ fmt) {
  const row = CMP_ROWS[i];
  if (!Object.is(cmpFrom[i], v) || cmpFmt[i] !== fmt) {
    cmpFrom[i] = v; cmpFmt[i] = fmt;
    // alloc-rare: only when this delta's number (or the formatter) differs from the one its text was built from
    row[1] = `${v > 0 ? '+' : ''}${fmt(v, digits)} ${unit}`;
  }
  cmpShown[cmpShown.length] = row;
}
export function compareRows(/** @type {CompareSide} */ a, /** @type {CompareSide} */ b,
  /** @type {boolean} */ hvpg, /** @type {boolean} */ model, /** @type {Fmt} */ fmt) {
  cmpShown.length = 0;
  // (no change from a pinned moment whose HVPG was not shown, a blocked vein or a stent: compare/model.ts)
  if (hvpg && !hvpgNotMeasurable(a) && !stentedMetrics(a)) cmpRow(0, b.hvpg - a.hvpg, 1, 'mmHg', fmt);
  if (model) {
    cmpRow(1, b.liverPerfPct - a.liverPerfPct, 0, 'pts', fmt);
    cmpRow(2, (b.shuntFraction - a.shuntFraction) * 100, 0, 'pts', fmt);
  }
  return cmpShown;
}

// The classes a pan, a pinch or a slide's camera glide puts on and takes off. GESTURE_LOOK: what they change is no label's own look
// (the stage view's: the cursor, panning; the label layer's opacity as a whole, pinch-hide; the
// leaders' layer's opacity as a whole while a small move carries the labels, lb-ride; the app's: the floating buttons' fade,
// stage-busy, and the phone's bars and zoom pill, figure-focus).
// (And off-home, which a slide's glide puts on as it leaves the fit: it brings the zoom pill to full ink, no label's look. Counted, it made
// every label and mark read its style again on every frame of the first 0.7 s of the glide.)
export const GESTURE_LOOK = new Set(['panning', 'stage-busy', 'figure-focus', 'pinch-hide', 'lb-ride']);
GESTURE_LOOK.add('off-home');
// A pressure colour's bin (0.5 mmHg) with hysteresis, for a colour the organ layer reads from the page (the caudate's lumen, the varices'
// and gastric varices' --vx): the bin moves only once the value is 0.4 mmHg from the one shown. The beat-filtered pressure breathes
// across a bin's edge, and the colour then flipped between the same two shades a few times a second, each flip a write the organ layer
// painted again for. (The vessel ends already hold their bins this way: stage.js qHold.) `prev` NaN: no bin yet.

