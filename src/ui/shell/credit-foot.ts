// Where the credit stands in a talk on a wide or short screen (a laptop, a desktop, a tablet on its side): one fixed place in the screen's foot band, under the left edge of the words' card.
// The hunt among the bare figure (Credit.tsx, free play) judged rectangles that were still moving, so on a Mac it landed on figure labels and table rows; a fixed place cannot. Pure: node judges it.
export interface FootIn {
  vw: number; vh: number; safe: { top: number; right: number; bottom: number; left: number };
  /** the credit's line height, px */
  h: number;
  /** the layout's margin (card-rules margin): the cards stand this far from the screen's edge */
  margin: number;
}

/** The credit's top-left corner: the cards' left edge, the line's foot 2 px above the screen's (or its safe area's) bottom. The cards keep `margin` (16 px at least) off that edge, so the line stands in the band under them, at most a few px into their foot padding. */
export function footCredit(i: FootIn): { x: number; y: number } {
  return { x: Math.round(Math.max(i.safe.left, i.margin)), y: Math.round(i.vh - Math.max(i.safe.bottom, 0) - 2 - i.h) };
}

/** A talk's floating line on a phone or an upright iPad: 'floats' at the foot, 'carried' while a card holds the credit in its own row (`row` px: the line is hidden, so it claims no room on the
 *  figure), null where neither rule speaks (another screen, or a short phone whose cards have no such row). Pure. */
export const talkLine = (o: { talk: boolean; lay: string; inCard: boolean; row: number }): 'floats' | 'carried' | null =>
  !o.talk || (o.lay !== 'stack' && o.lay !== 'tab') ? null : !o.inCard ? 'floats' : o.row > 0 ? 'carried' : null;

export interface Box { l: number; t: number; r: number; b: number }
/** Whether the credit's line (its top-left corner `at`, `w` wide, `h` high) stands clear of every box by `gap` px. A phone on its side keeps a card's drawer (the strip of the other card) along the screen's foot,
 *  under the line's own row: the line then stays out of sight (it fades, as credit.js hides it with no free spot) and never prints over the drawer's words (review a56feaf2, item 12). Pure. */
export function footClear(at: { x: number; y: number }, w: number, h: number, boxes: readonly Box[], gap = 4): boolean {
  return !boxes.some((q) => at.x - gap < q.r && q.l < at.x + w + gap && at.y - gap < q.b && q.t < at.y + h + gap);
}

/** What of a card's content shows: the part of `r` inside the card's own box (a card clips what lies outside it), or null when none of it does. A word or picture that stands outside its card, a chart's hidden
 *  layer or a label parked off the card, is not drawn, so it is not a thing the credit keeps clear of. Root of the missing © on the iPad's chart slides (Circuit 10, Choose treatment 12: the credit judged "covered" with no
 *  card, bar or word anywhere near its foot corner, capture 84496815). Pure; tests/credit-clip-to-card.test.ts. */
export function clipTo(r: Box, within: Box | null): Box | null {
  if (!within) return r;
  const l = Math.max(r.l, within.l), t = Math.max(r.t, within.t), rr = Math.min(r.r, within.r), b = Math.min(r.b, within.b);
  return rr > l && b > t ? { l, t, r: rr, b } : null;
}

/** The iPhone's home indicator stands about 8 px up from the screen's foot and is 5 px high: the line keeps its foot at least this far up. */
export const HOME_BAR_CLEAR = 13;
/**
 * Free play on a phone held upright (a stacked or tabbed layout, not the talk, the frame-rate counter off) is where the credit
 * tries the band under the bottom bar first; every other case leaves the line to the hunt.
 */
export const takesFootBand = (o: { talk: boolean; thumb: boolean; fps: boolean; lay: string }): boolean =>
  !o.talk && o.thumb && !o.fps && (o.lay === 'stack' || o.lay === 'tab');
/** Where the credit stands in free play on a phone held upright: in the empty band under the bottom bar (the thumb dock),
 *  above the home indicator, centred between the two (Mohammad, 25 Nov: "all the way under the timeline bar").
 *  Null where the band is too thin to hold the line (no home indicator; an upright iPad's band is 26 px) or `others`
 *  (the boxes that stand below the dock's foot edge) cover it: the hunt over the bare figure then keeps the line shown.
 *  The line is centred under the dock (Mohammad, 25 Nov, second look: "in the center below the time bar"). Pure. */
export function underDock(i: { vw: number; vh: number; dock: Box; h: number; w: number; others: readonly Box[] }): { x: number; y: number } | null {
  const top = i.dock.b, room = i.vh - HOME_BAR_CLEAR - top;
  if (room < i.h + 4) return null;
  const at = { x: Math.round((i.dock.l + i.dock.r - i.w) / 2), y: Math.round(top + (room - i.h) / 2) };
  if (at.x < 0 || at.x + i.w > i.vw - 4) return null;
  return footClear(at, i.w, i.h, i.others.filter((q) => q.b > top + 1), 1) ? at : null;
}

/**
 * Where the credit stands on a phone held upright when the band under the bottom bar cannot hold it (no home indicator:
 * an iPhone SE, a phone seen with no safe area, the capture's 390 x 844): one fixed place, the figure's top-left corner
 * just under whatever the top bar puts over it, never a hunt. The hunt judged the figure's names and cards as they stood
 * now, so while a case played the line hopped from y 57 to y 330 between two stops and landed on "IVC 4.8" (capture
 * 0bc14020, B11). The home reads only the screen's chrome (the safe area, the top bar's boxes), which does not move
 * between stops, and the credit's box is claimed (scene/labels/credit-claim.ts), so the names place around it.
 * `chips` are the top bar's boxes; one that stands over the line's width pushes it below it. Pure.
 */
export function topHome(i: { left: number; top: number; inset: number; gap: number; w: number; h: number; chips: readonly Box[] }): { x: number; y: number } {
  const x = Math.round(i.left + i.inset);
  const over = i.chips.filter((q) => q.l < x + i.w + i.gap && q.r > x - i.gap && q.b > i.top);
  return { x, y: Math.round(Math.max(i.top + i.inset, ...over.map((q) => q.b + i.gap))) };
}

/** The credit's width as drawn, or null when it is not drawn at all (display: none, as the Lecture notes' figure frame has it: global.css html.pps-notes-frame). A credit that is not drawn
 *  places nothing and claims no room: it once took 220 px for granted, so the hidden line still claimed the frame's bottom-left corner and the Lobule's tract names there were left out
 *  ("Portal venule 21.5", NCPH 8 in the printed notes, 13 Dec 2026). */
export const drawnWidth = (offsetWidth: number): number | null => (offsetWidth > 0 ? offsetWidth : null);
