// What lets a loop that runs while nothing changes skip its work, and nothing else: the picture it draws stays the same.
// (No DOM needed to import: the unit tests load it in Node.)

// The Pressure chart's glide: whether another display frame should be drawn. The chart draws its eased copy of the model's
// beat-filtered pressures (premium-feel R4: the shown state's filter, util.js createEaser), which settles once the model does
// (a drift under what it prints is taken at once), so the glide runs only while the line or the axis is on its way.

// The comparison line's deltas as shown, [label, text]: what the line is rebuilt from, and only when one of them changes.
// The rows (and the list of them) are kept and handed back each time, rewritten in place: a caller that keeps a result reads the
// latest. A row's text is built only when its number (or the formatter) is not the one it was built from.
const CMP_ROWS = [['HVPG', ''], ['Liver flow', ''], ['Shunting', '']];
const cmpFrom = [undefined, undefined, undefined], cmpFmt = [null, null, null], cmpShown = [];
function cmpRow(i, v, digits, unit, fmt) {
  const row = CMP_ROWS[i];
  if (!Object.is(cmpFrom[i], v) || cmpFmt[i] !== fmt) {
    cmpFrom[i] = v; cmpFmt[i] = fmt;
    // alloc-rare: only when this delta's number (or the formatter) differs from the one its text was built from
    row[1] = `${v > 0 ? '+' : ''}${fmt(v, digits)} ${unit}`;
  }
  cmpShown[cmpShown.length] = row;
}
export function compareRows(a, b, hvpg, model, fmt) {
  cmpShown.length = 0;
  if (hvpg) cmpRow(0, b.hvpg - a.hvpg, 1, 'mmHg', fmt);
  if (model) {
    cmpRow(1, b.liverPerfPct - a.liverPerfPct, 0, 'pts', fmt);
    cmpRow(2, (b.shuntFraction - a.shuntFraction) * 100, 0, 'pts', fmt);
  }
  return cmpShown;
}

// The classes a pan, a pinch or a slide's camera glide puts on and takes off. GESTURE_LOOK: what they change is no label's own look
// (the stage view's: the cursor, panning; the label layer's opacity as a whole, pinch-hide; the
// leaders' layer's opacity as a whole while a small move carries the labels, lb-ride; the app's: the floating buttons' fade,
// stage-busy, and the phone's bars and zoom pill, figure-focus). GESTURE_MOVE_FREE: those of them that also move, size, hide or fade
// no placed piece (PLACED), so no box a layout watch's readers measure changes with them.
// (And off-home, which a slide's glide puts on as it leaves the fit: it brings the zoom pill to full ink, no label's look. Counted, it made
// every label and mark read its style again on every frame of the first 0.7 s of the glide.)
export const GESTURE_LOOK = new Set(['panning', 'stage-busy', 'figure-focus', 'pinch-hide', 'lb-ride']);
GESTURE_LOOK.add('off-home');
export const GESTURE_MOVE_FREE = new Set(['panning', 'pinch-hide', 'lb-ride']);
/** Whether two class attribute values differ only by classes in `set` (the same, too). */
export function onlyClasses(a, b, set) {
  const A = new Set((a || '').split(/\s+/).filter(Boolean)), B = new Set((b || '').split(/\s+/).filter(Boolean));
  for (const c of A) if (!B.has(c) && !set.has(c)) return false;
  for (const c of B) if (!A.has(c) && !set.has(c)) return false;
  return true;
}
/** A class record whose change, from its old value to the class as it stands now, is only classes in `set`. */
export const classOnly = (r, set) => r.type === 'attributes' && r.attributeName === 'class' && onlyClasses(r.oldValue, r.target.getAttribute('class'), set);

// Whether mutation records leave anything different from before them. The figure writes the same attribute values over and
// over on its model frames (a transform, a path); a write of the value already there changes nothing, and a value changed
// and changed back within the batch does not either. (Each attribute is compared once: its first record holds the value it
// had before the batch.)
// (The map of what each target has been seen to change, and the sets in it, are kept and emptied: a batch makes none. The map is
// emptied before this returns, so it holds no node between calls; nothing in here calls back into it.)
const seenTargets = new Map(), seenSets = [];
/** The record netChanged last found changed (its element and the attribute, '#text' or 'children'), for the ?perf organ line: who wrote. */
export const netWho = { target: null, key: '' };
export function netChanged(records) {
  seenTargets.clear();
  let used = 0, changed = false;
  for (const r of records) {
    if (r.type === 'childList') { if (r.addedNodes?.length || r.removedNodes?.length) { changed = true; netWho.target = r.target; netWho.key = 'children'; break; } continue; }
    const key = r.type === 'characterData' ? '#text' : r.attributeName;
    let s = seenTargets.get(r.target);
    if (!s) {
      s = seenSets[used] || (seenSets[used] = new Set());   // alloc-rare: the pool grows only to the most targets one batch has touched
      used++; s.clear(); seenTargets.set(r.target, s);
    }
    if (s.has(key)) continue;
    s.add(key);
    const now = r.type === 'characterData' ? r.target.data : r.target.getAttribute(r.attributeName);
    if (r.oldValue !== now) { changed = true; netWho.target = r.target; netWho.key = key; break; }
  }
  seenTargets.clear();
  return changed;
}

// A pressure colour's bin (0.5 mmHg) with hysteresis, for a colour the organ layer reads from the page (the caudate's lumen, the varices'
// and gastric varices' --vx): the bin moves only once the value is 0.4 mmHg from the one shown. The beat-filtered pressure breathes
// across a bin's edge, and the colour then flipped between the same two shades a few times a second, each flip a write the organ layer
// painted again for. (The vessel ends already hold their bins this way: stage.js qHold.) `prev` NaN: no bin yet.

// The attributes that can move or hide a card, sheet or bar the framing and labels keep clear of (on it, or on a parent).
export const PLACE_ATTRS = ['class', 'hidden', 'style', 'data-safe', 'data-safe-pad', 'data-safe-rest', 'data-full-h', 'data-folding', 'open'];
// The pieces watched: what the home framing (data-safe, the zoom pill), the labels (stage blockers, the slide's glass) and the
// corner credit (its obstacles) measure. (Base selectors, without a state like :not([hidden]): a piece leaving that state counts.)
// Transition properties that paint without moving a box; and ones that do not move the box of a piece they run inside of.
export const PAINT_ONLY = new Set(['color', 'background-color', 'background', 'border-color', 'outline-color', 'box-shadow', 'text-shadow', 'fill', 'stroke', 'filter', 'backdrop-filter']);
export const INNER_FREE = new Set(['transform', 'translate', 'rotate', 'scale', 'opacity', 'visibility']);
export const PLACED = '[data-safe], .stage-blocker, .pz-shade, #zoomPill, .pz-fk, .stage-clock, .menu, .umenu, .why-pop, .modal-back, .home, .scan-probe, .dop-probe, .pz-prog, .toast-wrap.foot, #topbar, #vdock';

/**
 * A watch over what measured layout depends on, so a check that reads boxes (forcing a layout in the middle of the model's
 * frames) runs only when something it measures may have moved: due() is true from any change until `settle` ms after the
 * last one (a card's slide or fade ends inside that, and its last place is read), then false until the next change.
 * Changes: a net change inside the measured SVG groups (addGroup); a placed piece (PLACED) or one of its parents changing an
 * attribute that places it, or one coming or going; a placed piece or the stage changing size; a transition or an animation
 * on, in or around a placed piece; and whatever the caller reports with touch() (resizes, the store, fonts).
 * exclude(node): nodes never looked at: by default SVG content (the figure's drawing, rewritten every frame, holds no placed piece).
 */
const SVG_NS = 'http://www.w3.org/2000/svg';
export const inSvg = (n) => n.namespaceURI === SVG_NS;
// The records an observer was handed, followed by those still queued on it (in the order they happened).
const withQueued = (given, mo) => { const q = mo.takeRecords(); return given?.length ? (q.length ? [...given, ...q] : [...given]) : q; };

// One watch for the page, shared by the stage's framing and labels and by the corner credit.
let shared = null;
