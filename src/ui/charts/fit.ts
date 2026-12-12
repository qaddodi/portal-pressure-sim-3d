import type { Frame } from './scene.ts';
import { readStyle } from '../layout-snap.ts';
import type { Palette } from './palette.ts';
import { ROLL_GLIDE } from '../../clock/tween.ts';
import { motionFor } from '../a11y/motion.ts';
// The zoom a chart's box lives under (the card's fit), so a chart sizes itself in its own pixels, not the screen's.

/** The zoom a box lives under: the product of its ancestors' CSS `zoom` (the card's fit puts `zoom: var(--pz-fit)` on the card's contents, and a ladder grid its own), 1 when there is none.
 *  A rect is in screen pixels, so a chart that sized itself from one drew too wide for its own box by the zoom's inverse. */
export function fitOf(el: Element): number {
  let k = 1;
  for (let a: Element | null = el; a && a !== el.ownerDocument.body; a = a.parentElement) {
    const z = parseFloat(getComputedStyle(a).getPropertyValue('zoom'));
    if (z > 0 && Number.isFinite(z)) k *= z;
    // a ladder's cell draws its chart once at the instrument's own size and scales it down as one piece (`.pz-cc > .pz-prof { transform: scale(var(--lad-k)) }`, 2D presenter.js fitChart): the rect is the scaled
    // width, the chart's own box the unscaled one. Measured scaled, the chart was laid out at the cell's width and then scaled down again.
    if (a.classList?.contains('pz-cc')) { const ls = parseFloat((a as HTMLElement).style.getPropertyValue('--lad-k')); if (ls > 0 && Number.isFinite(ls)) k *= ls; }
  }
  return k;
}


/** The zoom a box lives under that is a TRANSFORM, not layout: the card zoom (`card-zoom.ts`) writes an inline `scale` on the card and its plate, and a rect read inside it
 *  is that many times too large (the layout box, and the
 *  chart's and the card's own sizes taken from a rect, are not). Everything that sizes itself from a rect divides this out too: read at 2.2 times, a chart laid itself out 2.2 times too wide (cut at the right edge) and the card
 *  was then sized to the taller chart, and so grew again under the zoom (the zoomed card ran past the screen and over its neighbour, 22 Nov). 1 when there is none. */
export function scaleOf(el: Element): number {
  let k = 1;
  for (let a: Element | null = el; a && a !== el.ownerDocument.body; a = a.parentElement) {
    const sc = parseFloat((a as HTMLElement).style?.getPropertyValue('scale') ?? '');
    if (sc > 0 && Number.isFinite(sc)) k *= sc;
  }
  return k;
}

/**
 * The zoom a card's carrier (.dk-pos) lives under once a card zoom has landed (card-zoom-settle.ts lays the card out at its zoomed size with `zoom`, not a scale): a rect read inside it is that many
 * times the card's own size. `fitOf` counts it for a chart's width already (it multiplies every ancestor's zoom); the card's own height, measured from a rect, divides it out with `scaleOf`.
 * 1 when the card is not zoomed.
 */
export function carrierZoomOf(el: Element): number {
  const pos = el.closest?.('.dk-pos');
  const z = pos ? parseFloat(readStyle(pos).getPropertyValue('zoom')) : 1;
  return z > 0 && Number.isFinite(z) ? z : 1;
}

/** The box's width in its own pixels: its rect divided by the zoom it lives under (the card's fit, `fitOf`, passed when already read) and by the transform scale (`scaleOf`). */
export const ownWidth = (el: Element, z: number = fitOf(el)): number => Math.round(el.getBoundingClientRect().width / (z * scaleOf(el)));

/** Runs jobs that each read the page and give back what to write: every job reads before any writes, so the page's styles are recalculated once for them all, not once for
 *  each (Chart.tsx, the ladders' cells). */
export function readThenWrite(jobs: Iterable<() => () => void>): void {
  const writes = [...jobs].map((job) => job());
  for (const write of writes) write();
}

const MOTION = /(?:^|;)\s*(?:translate|scale|transform-origin|transform|opacity)\s*:[^;]*/g;
const stripped = (s: string | null) => (s ?? '').replace(MOTION, '').replace(/[;\s]+/g, ' ').trim();
/** Whether style attributes changed in something other than motion (`translate`, `scale`, `transform`, `opacity`: the clock's per-frame writes and the card zoom). Those
 *  never change the size of a box or the zoom it lives
 *  under, so a pass that looks again "when the card's style changes" ignores them: it ran on every frame of a card zoom and of a rail glide (needs `attributeOldValue`). */
export function sizeStyleMoved(records: readonly MutationRecord[], host?: Element): boolean {
  return records.some((r) => {
    // A class on an ANCESTOR of the chart (`col`, `tool-open`, a layout step) switches a `zoom` rule on or off with no style written and no size of the box changed: the chart stood laid out for the
    // zoom it was measured under (Prehepatic 7: words 1.85 times their size once the card's zoom went). Only a class on the chart's own ancestors counts: a class elsewhere never moves its zoom.
    if (r.attributeName === 'class') return !!host && (r.target as Element).contains(host) && r.oldValue !== (r.target as Element).getAttribute('class');
    // (A style written on something that does not hold the chart cannot move the zoom it lives under: the box's own size has its observer. The six ladder cells write --lad-k, --lad-s and the heads'
    //  sizes on each other's parts, and every one of the card's fourteen charts measured itself again for each: 77 measures, each a walk of getComputedStyle up the page, 3 Dec.)
    if (host && !(r.target as Element).contains(host)) return false;
    return stripped(r.oldValue) !== stripped((r.target as Element).getAttribute('style'));
  });
}

// The box a chart drew at last, by its `memo` name and width. A card whose readings are not worked out yet (a state is being solved again)
// draws an EMPTY box this tall, never nothing. A card is measured and locked with what it holds when it lands, and one with no chart
// came in at its header alone and stood clipped when the readings arrived (Mohammad, 28 Nov, Hyperdynamic 2 on return from 3).
// `fallback` is the height the chart would take with no data when nothing has been drawn yet.
const drawn = new Map<string, number>();
export const rememberBox = (memo: string, w: number, h: number): void => { drawn.set(`${memo}|${Math.round(w)}`, h); };
export const pendingFrame = (memo: string, w: number, fallback: number, label = '', wait?: WaitCtx): Frame => {
  const h = drawn.get(`${memo}|${Math.round(w)}`) ?? fallback;
  const f: Frame = { w: Math.max(160, w), h: Math.max(1, Math.round(h)), shapes: [], label };
  return wait ? waitingFrame(f, wait) : f;
};

// A chart whose numbers are still being worked out (external card review #7, 1 Dec 2026: a cold card's first visible frame was its title and footer round a blank plot). The frame says so, in one
// quiet line centred in the box it will fill, so the card is intelligible from its first frame and stands at its final size; it is marked `pending`, so Chart.tsx marks its host
// `data-chart-waiting`. The line goes when the
// numbers come: the chart's next frame has no such line. One wording for every chart.
export const WAIT_WORDS = 'Working this out for the patient on screen';
/** The mark Chart.tsx sets on a chart's host while its frame is `pending`: the one signal that a card's numbers have not come (a capture waits on it, never on the words). */
export const WAITING_ATTR = 'data-chart-waiting';
/** True while a chart on a card under `root` is still working out the patient on screen. */
export const chartsWaiting = (root: Pick<ParentNode, 'querySelector'>): boolean => !!root.querySelector(`.dk-card [${WAITING_ATTR}]`);
export interface WaitCtx { pal: Palette; type: { sm: number } }
export function waitingFrame(f: Frame, c: WaitCtx, words = WAIT_WORDS): Frame {
  const note = {
    k: 'text' as const, x: f.w / 2, y: f.h / 2, s: words, size: Math.max(12, c.type.sm), weight: 500, color: c.pal.tok('text-3'),
    anchor: 'middle' as const, baseline: 'middle' as const, font: 'ui' as const,
  };
  return { ...f, shapes: [...f.shapes, note], pending: true, label: f.label ? `${f.label}. ${words}.` : `${words}.` };
}

// A rolling number's box eases to its new width over the roll's own time (rec 74 follow-up, 1 Dec: "the half-digit move when the roll lands is a snap"). A reading with a reserve
// (cards/roll-reserve.ts) never changes width; one without takes the new number's width when it changes, and the words beside it would step by the difference. The box starts at the width it
// showed and eases to the new one with the roll (MOTION.rollMs, the arrive curve), the same time and curve the chart's words use (charts/text-layer.ts `ends`), so a number in a card
// and a number in a chart move as one. Read once per change, never per frame.
const isWidth = (a: Animation) => (a as Animation & { id?: string }).id === 'roll-width';

/** Ease `box` from the width it showed to the width it has now. `last` is the width it had when it last settled, in its own pixels (ownWidth: the card's fit and zoom
 *  are left out, so a card zoomed between two changes never starts it from a stale width), or 0 before it has one; returns the width it settles at. A change that comes while the box is still
 *  easing starts from where it is (the running ease is read, then let go), so it never jumps back. */
export function easeWidth(box: HTMLElement, last: number, reduce: boolean): number {
  const running = (box.getAnimations?.() ?? []).filter(isWidth);
  const from = running.length ? ownWidth(box) : last;
  running.forEach((a) => a.cancel());
  const to = ownWidth(box);
  // (Reduce Motion: a resize is the same reveal over D_SMALL, never a step of the words beside it, a11y/motion.ts 'resize', 4 Dec M-25)
  if (from > 0 && Math.abs(from - to) > 0.5 && typeof box.animate === 'function') {
    const a = box.animate([{ width: `${from}px` }, { width: `${to}px` }], { ...ROLL_GLIDE, duration: motionFor('resize', ROLL_GLIDE.duration, reduce).ms });
    (a as Animation & { id?: string }).id = 'roll-width';
  }
  return to;
}
