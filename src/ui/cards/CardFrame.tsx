import { snapPx } from '../snap-px.ts';
import { wordsK } from '../../shared/words-size.ts';
import { readRect, readStyle, readMetric } from '../layout-snap.ts';
import { oneLineSize, glueFits, titleEms } from './title-breaks.ts';
import { titleSecondPx, titleRatioFor } from '../layout/device.ts';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type PointerEventHandler, type MouseEvent } from 'react';
import type { Rect } from '../layout/device.ts';
import { framePhase, type Entry } from './stack.ts';
import { reduced, motionFor } from '../a11y/motion.ts';
import { ARRIVE_CSS } from '../../clock/tween.ts';
import { rail, GLIDE_MS, STAGGER, PARALLAX, RAIL_MS, IN_MS, OUT_DONE, RAIL_CSS, type Dir } from './rail.ts';
import { useUi } from '../ui-store.ts';
import { closedPx, downPx } from './dock.ts';
import { CREDIT } from '../shell/words.ts';
import { useMark } from '../shell/marks.ts';
import { layoutOf, CARD_R, isSideways } from '../layout/card-rules.ts';
import { centredKind, centredBox, panelVisual, footRadius, footReserve, credRow, CRED_ROW } from '../layout/plan.ts';
import { observeThenFit } from '../layout/fit-later.ts';
import { carrierZoomOf, scaleOf } from '../charts/fit.ts';
import { heldBy, openCharts } from './card-want.ts';
import { CONTENT_RESIZED } from './content-resized.ts';
import { windowsOf, slideWindows, unclipWindows, sinkSpan, revealSpan } from './card-window.ts';
import { beginSink, beginReveal, finishSink, finishReveal, settle, committed, shiftWords, type GlideHost } from './card-glide.ts';
import { onFontsLoaded } from './font-recheck.ts';
import { waitsForCharts, boxOf, noteGrew, freezeOf, tellsLayer, BOX_START, type Frozen } from './box-lock.ts';
import { dataStepOf } from './frame-props.ts';
import { floorOf } from './card-fit.ts';
import { isChartPanel, flexesArt, artWidth } from './art-flex.ts';
import { smallestPx } from './text-floor.ts';

import { clock } from '../../clock/frame.ts';
import { emptyOnly } from './card-zoom.ts';
import { Standing } from '../live/standing.ts';
interface Props {
  entry: Entry;
  /** Where the card goes (its height is the one measured; 0 until measured). */
  rect: Rect;
  /** Reports the natural height of the content (px, border included) whenever it changes, and `want`: that height with every picture held to its room at the height it wanted (Plan 43; = h when none is held). */
  onHeight(key: string, width: number, h: number, want?: number, open?: number, el?: Element | null): void;
  onGone(key: string): void;
  /** a kept data card's new slide needs a taller box than it landed with: the layer replaces it with a fresh card at its final size instead of growing it */
  onOutgrown?(key: string): boolean;
  children: ReactNode;
  label?: string;
  pointer?: { onPointerDown: PointerEventHandler; onPointerUp: PointerEventHandler; onPointerCancel: PointerEventHandler };
  overflow?: boolean;
  /** the data card's own state classes (tiles-only, col, has-tool, tool-only: presenter.js dataIn), written on the data card only */
  extra?: string;
  /** a tap on the card (a case card is lifted by a tap, as by Next) */
  onTap?(e: MouseEvent<HTMLDivElement>): void;
  /** a visual panel's visual (table, plane, walls…) */
  visual?: string;
  /** the whole group of cards on this slide is measured and its fonts are in: a card comes in only then, so the cards arrive together and at their final size */
  go?: boolean;
  /** the card is the data card (it comes in 40 ms behind the words and travels a little less far: the stagger, plus a slight parallax) */
  data?: boolean;
  /** the first cards of a talk fade in where they stand; every later one slides in */
  fresh?: boolean;
  /** a tap on the card's empty part zooms it to the middle (a wide screen; card-zoom.js) */
  zoomable?: boolean;
  /** the words are changing while this card stays (the data card kept across a slide): it moves to its new place with the new cards, on their curve, never before and never out and back in */
  swap?: boolean;
  /** the data card is docked (the dock): it stays up, slid away to its handle, its words faded; a tap on its edge brings it back */
  tuck?: boolean;
  /** words on top (plan.ts wordsOnTop): the data card stands at the foot, with the pill and the credit, and tucks downward. A card keeps the one it was made with. */
  top?: boolean;
  /** a phone on its side: the card column is scrolled, so this card rests slid up by this many px (the same for both cards: the instrument in the middle, the words bleeding off the top) */
  lift?: number;
  /** custom properties written on the card's box (the pair's steps: --pz-tk on the words, --pz-dk on the data card) */
  vars?: CSSProperties;
  /** a new value measures the card again at once (a step that changes no height still has to be judged afresh) */
  remeasure?: string;
  /** the card is on one of several pages (a summary table that paged by whole rows): its fit never zooms, the pages take the strain, so every page has the same size of lettering */
  paged?: boolean;
  /** the card can still take another page (the opening card's outline, the quick check's questions): its fit does not zoom it, it is measured whole and the layer cuts it into one more page first */
  canPage?: boolean;
  /** false from the render its slide goes in, before the card is marked leaving: what is in it keeps its last picture and words (live/standing.ts) */
  stands?: boolean;
}

/** markLong (presenter.js): a title that sets in more than 2.4 lines is a long one and takes the smaller step (`.pz-h.long`, --s-big), so a long title never fills the card.
 *  Judged at the full size each time (the class is taken off, measured, put back), so a resize or a new title is judged afresh. A phone's stacked card has its own small title. */
/** The longest a leaving card waits for the cards replacing it before it goes anyway. */
export const HOLD_OUT_MS = 700;

export function markLong(root: HTMLElement | null, on: boolean): void {
  // (every title the card holds: a compare button's other titles stand in the same cell, hidden, and must be judged the same way so the card's reserve is the tallest one's)
  // (all taken off, then all measured, then marked: one layout for every title, not one each. Taken off and put back title by title, each measure laid the page out again, 67 ms of the
  //  12 Dec circ-ladder profile; a title's height is its own words at the card's width, whatever the other titles' classes)
  const titles = [...(root?.querySelectorAll<HTMLElement>('.pz-h') ?? [])];
  for (const ttl of titles) ttl.classList.remove('long');
  if (!on) return;
  const long = titles.filter((ttl) => { const lh = parseFloat(getComputedStyle(ttl).lineHeight) || ttl.offsetHeight; return ttl.offsetHeight > lh * 2.4; });
  for (const ttl of long) ttl.classList.add('long');
}

/** A title sets in at most two lines (owner, 3 Dec 2026), at one of two sizes (owner, 3 Dec 2026, card "One second size, reword the rest"): the size its card gives
 *  it, or, when that sets in more than two lines, ONE second size, his floor for the screen (titleSecondPx: the card's body text x FLOORS.titleRatio). Never a step in between and never
 *  smaller (the 3 % steps to 1.25 x the body are gone). A title markLong took to `.long` takes the second size too, so a card shows a title at one of two sizes only. Decided here, in the
 *  card's full pass, before it lands, so a title never changes size on screen. A title that still runs over at the second size is worded shorter (tests/title-two-lines.test.ts). */
export function unfitTitles(root: HTMLElement | null): void {
  root?.querySelectorAll<HTMLElement>('.pz-h').forEach((t) => { t.style.removeProperty('--pz-tfit'); delete t.dataset.fit; });
}
/** A title that sets in two lines with the second nearly empty, on a narrow line, is set smaller to fit one (title-breaks.ts oneLineSize; pick B, 12 Dec 2026). Its unbroken width is measured
 *  in place (inline-block, no wrap) and the style put back; true when the title now stands in one line at its new size. */
function nearOneLine(ttl: HTMLElement, second: number, lines: () => number): boolean {
  const avail = readRect(ttl).width, held = ttl.style.cssText, full = parseFloat(readStyle(ttl).fontSize);
  const widthAt = (px: number): number => {
    ttl.style.cssText = held;
    ttl.style.setProperty('--pz-tfit', `${px}px`); ttl.dataset.fit = '1';
    // (set unbroken by a measuring mark the sheet reads, app-05-presenter-cards.css [data-measure]: never style.display, which is how a node pops, tests/no-pop.test.ts)
    ttl.dataset.measure = '1';
    const w = readRect(ttl).width;
    delete ttl.dataset.measure;
    return w;
  };
  const px = oneLineSize(widthAt, avail, full, second);
  ttl.style.cssText = held; ttl.style.removeProperty('--pz-tfit'); delete ttl.dataset.fit;
  if (px === null) return false;
  ttl.style.setProperty('--pz-tfit', `${px}px`); ttl.dataset.fit = '1';
  if (lines() === 1) return true;
  ttl.style.removeProperty('--pz-tfit'); delete ttl.dataset.fit;
  return false;
}
export function fitTitles(root: HTMLElement | null, ratio: number, narrow = false): void {
  if (!root) return;
  const body = root.querySelector<HTMLElement>('.pz-line');
  // (Large text sizes the words only: the second title size is set from their Normal size)
  const bodyPx = body ? parseFloat(readStyle(body).fontSize) / (body.closest('.pz-text') && !body.hasAttribute('data-plain') ? wordsK() : 1) : 0;
  if (!bodyPx) return;
  const second = titleSecondPx(bodyPx, ratio);
  // (reads first, then writes: each title's line count read after the last title's write laid the card out again, one layout a title, and the fit of a card with several titles (a compare
  //  button's others stand in the same card) took 110 ms of the 14 Dec circ-ladder profile. A title's size at the card's width is its own words, whatever the other titles' sizes)
  const lines = (ttl: HTMLElement): number => { const cs = readStyle(ttl); return Math.round((readRect(ttl).height - (parseFloat(cs.paddingBottom) || 0)) / (parseFloat(cs.lineHeight) || 1)); };
  const needs = [...root.querySelectorAll<HTMLElement>('.pz-h')].filter((ttl) => {
    // (the title's own bottom padding is not a line)
    const long = ttl.classList.contains('long');
    if (narrow && !long && lines(ttl) === 2 && nearOneLine(ttl, second, () => lines(ttl))) return false;
    return long || lines(ttl) > 2;
  });
  // (its full size, before the long step: the second size is never larger than the size the card gave it. Taken off every long one, read once, put back)
  const longOnes = needs.filter((ttl) => ttl.classList.contains('long'));
  longOnes.forEach((ttl) => ttl.classList.remove('long'));
  const fulls = needs.map((ttl) => parseFloat(readStyle(ttl).fontSize));
  longOnes.forEach((ttl) => ttl.classList.add('long'));
  needs.forEach((ttl, i) => {
    ttl.style.setProperty('--pz-tfit', `${Math.min(fulls[i]!, second)}px`);
    ttl.dataset.fit = '1';
  });
}

/** Which edge of a card stays where it is when its height changes: the foot (a phone's words card hangs from the screen's foot), the middle (a card the plan centres), or the top (the rest). */
type Anchor = 'foot' | 'mid' | 'top';
const ORIGIN: Record<Anchor, string> = { foot: '50% 100%', mid: '50% 50%', top: '50% 0%' };

/** What a card built out of sight (entry phase `pre`) wears in place of the names the page's queries and styles look for.
 *  Spread over the card's own attributes, so the card on screen is written exactly as it always was. */
const PRE_POS = { className: 'dk-pre' };
const PRE_PLATE = { className: 'dk-pre-plate', 'data-phase': undefined };
const PRE_CARD = (surface: string) => ({ className: `dk-pre-card ${surface}`, 'data-card': undefined, 'data-phase': undefined });

/** One card: placed by transform, sized exactly to its content with a glide, invisible until its words are laid out, then it rises in. */
// lint-ok long-line: the props of one signature, one more (canPage)
export function CardFrame({ entry, rect, onHeight, onGone, onOutgrown, children, label, pointer, overflow, extra, onTap, visual, go = true, data = false, fresh = false, zoomable = false, swap = false, tuck = false, lift, vars, remeasure, paged = false, canPage = false, top = false, stands = true }: Props) {
  const vp = useUi((s) => s.vp);
  const r = CARD_R;
  const [atTop] = useState(top);   // (a new setting brings fresh cards, card-key.ts: a leaving card stays as it stood)
  const foot = atTop ? data : !data;   // (the card that stands at a stacked screen's foot)
  // the foot card on an iPhone with rounded corners takes the screen's own corner (less its inset) at its bottom two corners
  const bottomR = foot && layoutOf(vp.w, vp.h) === 'stack' && !centredKind(entry.id) ? footRadius(vp) : null;
  const round = (n: number, b: number | null = bottomR) => `${n}px ${n}px ${b ?? n}px ${b ?? n}px`;
  const cardRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  // the glide's two windows (card-window.ts): A carries the drawn top edge, B the drawn foot, C puts the card back where it stands, so a glide is three translates and the card never repaints
  const winA = useRef<HTMLDivElement>(null), winB = useRef<HTMLDivElement>(null), winC = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);          // the card has landed: from now on a move of its place glides
  const shownH = useRef<number | null>(null);        // the height the card is drawn at (for the glide)
  const anims = useRef<Animation[]>([]);
  const grownN = useRef(0);   // (how many times this card took a taller lock itself: a new height frame for the freeze below)
  const waitsCharts = useRef(false);   // (a fresh measure of a landed card waited for a picture that had not drawn: box-lock.ts waitsForCharts)
  const lastStep = useRef<string | null>(null);      // the step part of the signature the card was last measured at (see stepKey)
  const box = useRef(BOX_START);                    // the card's lock (box-lock.ts): its height is decided before it shows and stands until a new key, width, step or viewport
  const now = useRef({ landed: false, live: false, out: false, overflow: false, r: 0, rr: '', anchor: 'top' as Anchor });   // (what the measuring callback, made once, needs to know of the latest render)
  const out = entry.phase === 'out';
  // A card of the next slide built out of sight (CardLayer, next-cards.ts) is no card on screen.
  // It has none of the names the page's queries and styles look for (`dk-pos`, `dk-plate`, `dk-card`, `data-card`, `data-phase`),
  // so no measure, glide, zoom, swipe or check ever meets it. Its names come with the commit that makes it `in`, which also runs its effects for the first time.
  const pre = entry.phase === 'pre';
  const ready = rect.h > 0;
  // A phone's (and an upright tablet's) words card stands on the screen's foot: its BOTTOM edge is the fixed one (the card hangs from the foot: deck-ui.css `[data-anchor]`), and a card the plan
  // centres (the quick check, a case, a panel) keeps its MIDDLE, so a card that grows
  // rises and one that shrinks sinks, by its own height, in the same frame, with no plan to wait for. Before, the card kept its top and grew down past the foot at its old place, and the plan's
  // new place came a React round trip later: the answer stood outside the card, then the card jumped up by the growth (eyes on c70021f, 20 Nov: "overshoots and jumps 65 px").
  const lay0 = layoutOf(vp.w, vp.h);
  const anchor: Anchor = centredKind(entry.id) ? 'mid' : foot && (lay0 === 'stack' || lay0 === 'tab') ? 'foot' : 'top';
  now.current = { landed: live, live, out, overflow: !!overflow, r, rr: round(r), anchor };

  // A card whose own words grow (an answer opens under its question) is that tall at once and revealed down to it by the same glide the rows under the question ease down by,
  // started in the measuring callback itself, before the frame is painted: the height the plan gives it comes a React round trip later, and until then the words stood below the
  // card's edge (Mohammad, 20 Nov: "the card is not expanding as fast as the text"). The plan's later height is the same, and finds the card already there.
  // the height glide's time and form: GLIDE_MS on the arrive curve, or under Reduce Motion a clip-only reveal over D_SMALL (a11y/motion.ts motionFor('resize'))
  const glideMotion = () => { const m = motionFor('resize', GLIDE_MS); return { travel: m.travel, o: { duration: m.ms, easing: ARRIVE_CSS, fill: 'forwards' } as KeyframeAnimationOptions }; };
  const growNow = (h: number) => {
    const card = cardRef.current, plate = plateRef.current, n = now.current, prev = shownH.current;
    if (!card || !plate || prev == null || !n.landed || n.out || n.overflow || h <= prev + 1 || typeof card.animate !== 'function') return;
    shownH.current = h;
    card.style.height = `${h}px`; plate.style.height = `${h}px`;
    if (n.anchor === 'mid' && winA.current) winA.current.style.top = `${-h / 2}px`;
    reveal(prev, h);
  };
  // the same for a card that gets shorter (an answer shuts): it is its new height at once for the words (they take their final places: the top padding stands in for the height it has lost),
  // and its frame sinks to it by the glide: clipped from the top (a card on the foot) or from the foot, its shadow plate scaled to match
  const shrinkNow = (h: number) => {
    const card = cardRef.current, n = now.current, prev = shownH.current;
    if (!card || prev == null || !n.landed || n.out || n.overflow || h >= prev - 1 || typeof card.animate !== 'function') return;
    shownH.current = h;
    sink(prev, h);
  };
  // the glide's one owner (card-glide.ts): every start, cancel and finish lets go of the held height and the words' shift together, so a glide cut short can never leave either behind
  const host: GlideHost = {
    cancelAnims: () => { anims.current.forEach((x) => x.cancel()); anims.current = []; unclipWindows(winA.current); },
    setAnimH: (h) => setAnimH(h),
    shiftWords: (px) => shiftWords(innerRef.current, px),
  };
  const sink = (prev: number, next: number, opts?: KeyframeAnimationOptions) => {
    const card = cardRef.current, plate = plateRef.current;
    if (!card || !plate) return;
    const m = glideMotion(), o = opts ?? m.o, d = prev - next, a = now.current.anchor, rr = now.current.rr, org = ORIGIN[a];
    // (the frame is still its old height, so the words are moved down by what the frame's top has still to lose: onto each child, never a transform on the inner, which would carry the name tab onto the title)
    const wins = windowsOf(winA.current, winB.current, winC.current);
    if (!wins) return;
    beginSink(host, prev, next, a);
    const plateClip: Keyframe[] = [{ clipPath: `inset(0 0 0 0 round ${rr})` }, { clipPath: a === 'foot' ? `inset(${d}px 0 0 0 round ${rr})` : a === 'mid' ? `inset(${d / 2}px 0 ${d / 2}px 0 round ${rr})` : `inset(0 0 ${d}px 0 round ${rr})` }];
    // (Reduce Motion: the same reveal over D_SMALL, the plate cut with the card rather than scaled: a11y/motion.ts motionFor('resize');
    //  the plate is the shadow alone, so its clip repaints no words or glass)
    anims.current = [
      ...slideWindows(wins, prev, [0, prev], sinkSpan(a, prev, d), rr, o),
      plate.animate(m.travel ? [{ transform: 'scaleY(1)', transformOrigin: org }, { transform: `scaleY(${next / prev})`, transformOrigin: org }] : plateClip, o),
    ];
    anims.current[0].onfinish = () => finishSink(host);
  };
  const reveal = (prev: number, next: number, opts?: KeyframeAnimationOptions) => {
    const card = cardRef.current, plate = plateRef.current;
    if (!card || !plate) return;
    const m = glideMotion(), o = opts ?? m.o;
    const a = now.current.anchor, rr = now.current.rr, org = ORIGIN[a], g = next - prev;
    const wins = windowsOf(winA.current, winB.current, winC.current);
    if (!wins) return;
    beginReveal(host, next);
    // (Reduce Motion: the plate is cut with the card rather than scaled, a11y/motion.ts motionFor('resize');
    //  the plate is the shadow alone, so its clip repaints no words or glass)
    const plateClip: Keyframe[] = [{ clipPath: a === 'foot' ? `inset(${g}px 0 0 0 round ${rr})` : a === 'mid' ? `inset(${g / 2}px 0 ${g / 2}px 0 round ${rr})` : `inset(0 0 ${g}px 0 round ${rr})` }, { clipPath: `inset(0 0 0 0 round ${rr})` }];
    anims.current = [
      ...slideWindows(wins, next, revealSpan(a, next, g), [0, next], rr, o),
      plate.animate(m.travel ? [{ transform: `scaleY(${prev / next})`, transformOrigin: org }, { transform: 'scaleY(1)', transformOrigin: org }] : plateClip, o),
    ];
    anims.current[0].onfinish = () => finishReveal(host);
  };

  // measure the words' natural height: the card is sized to it exactly
  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    // a centred card (the panel and case) keeps its padding on the card itself, so its height is its words' and that padding
    // `full`: the fit is made from scratch (the card's first measure, a new width, a new step). A pass the observer starts after the card is let in (`live`) only measures: it never changes a class, --pz-fit
    // or a chart's box in place unless the card is really past its room (Plan 43: nothing re-spaces while a card shows or moves). A card on its way out never measures: it keeps the layout it left with.
    let sameStepPass = false;   // (set around the one measure a kept data card makes when only its slide changed)
    const report = (full = true, fresh = false) => {
      if (now.current.out) return;
      // (a title takes the card's whole text width and is never held narrower: title-breaks.ts; a full pass only marks the long ones)
      const ratio = titleRatioFor(vp.w, vp.h);
      if (full) {
        unfitTitles(innerRef.current);
        markLong(innerRef.current, layoutOf(vp.w, vp.h) !== 'stack' && layoutOf(vp.w, vp.h) !== 'tab');
        // (a narrow line, a Mac's card: a title a little over one line is set smaller to fit it, title-breaks.ts oneLineSize)
        fitTitles(innerRef.current, ratio, !glueFits(titleEms(vp)));
      }
      const card = cardRef.current, cs = card && centredKind(entry.id) ? getComputedStyle(card) : null;
      const pad = cs ? (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) : 0;
      // the fit (presenter-zoom.js): a panel taller than its room zooms its contents down (--pz-fit, `.pz-panel > *`) until they fit, the words never under 12 px; only past that does the card split.
      // A pass the observer makes after the card landed fits to the box the card LANDED with when that is the smaller room (the box never grows, so what came after the lock, a late row, a title re-broken, a table's heads
      // set again, zooms down into it instead of standing clipped: A-D1, A-D2, C-D1 of capture 3531bdfa).
      if (card && cs && centredKind(entry.id) === 'panel') {
        const screenRoom = centredBox(vp, 'panel', panelVisual({ id: entry.id, visual })).maxH, size = () => el.getBoundingClientRect().height / (scaleOf(el) * carrierZoomOf(el)) + pad + 2 + heldBy(el);   // (+ what a picture held to its room still wants: the content zooms down until the picture has its height, never drawn past the panel, Plan 43)
        const landed = !full && gate.current && box.current.key === lockKey && box.current.h > 0 ? box.current.h : Infinity;
        const room = Math.min(screenRoom, landed);
        // (the closing check starts enlarged, --pz-big, and the fit brings it down from there)
        const big = parseFloat(cs.getPropertyValue('--pz-big')) || 1;
        const cur = parseFloat(card.style.getPropertyValue('--pz-fit')) || big;
        if (full) card.style.removeProperty('--pz-fit');
        // (every panel's floor is its own smallest lettering, never a teaching line's: a table's 12 px heads, a chart's ticks or an outline's kicker would otherwise be zoomed under 12 px,
        //  review 3 Dec P-11; a table that pages never zooms, text-floor.ts)
        if (entry.id === 'visual' && isChartPanel(visual)) {   // (a chart panel never zooms its words: its drawings take the room, art-flex.ts)
          card.style.removeProperty('--pz-fit');
          const arts = flexesArt(visual) ? [...card.querySelectorAll<HTMLElement>('[data-art]')] : [];
          if (arts.length) {
            const fullW = readMetric(arts[0]!.parentElement!, 'clientWidth'), ratio = parseFloat(arts[0]!.dataset.art ?? '') || 0.46;
            const set = (w: number) => { card.style.setProperty('--pz-art-w', `${w.toFixed(1)}px`); return size(); };
            const total = set(fullW);
            if (total > room) set(artWidth(total, room, arts.length, ratio, fullW));
          }
        } else {
          const smallest = smallestPx(card);
          const floor = (visual === 'table' && paged) || canPage ? 1 : floorOf(Number.isFinite(smallest) ? smallest : 0);
          let k = full ? big : cur, hgt = size();
          for (let n = 0; n < 8 && hgt > room && k > floor; n++) { k = Math.max(floor, k * Math.min(0.97, (room / hgt) ** 0.9)); card.style.setProperty('--pz-fit', k.toFixed(3)); hgt = size(); }
        }
      }
      const h = Math.ceil(el.getBoundingClientRect().height / (scaleOf(el) * carrierZoomOf(el)) + pad) + 2;   // (a card zoom is a transform: its rect is that many times the card's own height)
      // The box is decided once (box-lock.ts, Plan 45): once the card is let in, a measure the observer makes (a reading changed its width, a chart drew, a font swapped) never shrinks it or moves it;
      // a taller one still grows it by the glide (words are never clipped) and is logged for the audit. A new key, width, step or viewport (this effect's own first pass) takes the lock again.
      if (waitsForCharts(fresh, gate.current, openCharts(el), waitsCharts.current)) { waitsCharts.current = true; return; }
      const out = boxOf(box.current, { t: 'measure', key: lockKey, h, fresh, shown: gate.current });
      // (a kept card at the same step whose new slide needs more room than it landed with: no growth, a fresh card at its final size takes its place; the lock keeps what it landed with while this one leaves)
      // (and for a card whose content came after it was let in: a give-up let it in short, an instrument drew late. It grew past the box it locked and the box stands,
      //  so the rest would stand clipped for good; a fresh card at its final size takes its place, as for a kept card. CardLayer allows it twice a slide, then the lock stands)
      if (out.grew > 1 && onOutgrown && !now.current.out) {
        if (onOutgrown(entry.key)) return;
        // (no replacement left this slide: the card takes the taller height itself, by the glide, rather than stand clipped for good)
        const taken = boxOf(box.current, { t: 'measure', key: lockKey, h, fresh: true, shown: true });
        box.current = taken.state; noteGrew({ card: entry.id, slide: entry.key, px: out.grew });
        grownN.current++;
        growNow(h);
        onHeight(entry.key, Math.round(rect.w), h, h + heldBy(el), openCharts(el), el);
        return;
      }
      box.current = out.state;
      if (out.grew) noteGrew({ card: entry.id, slide: entry.key, px: out.grew });
      if (!out.report) {
        // (a measure the lock swallowed still tells the layer the card is measured at this slide's signature, at the height it stands: the camera and the new words wait for it)
        if (tellsLayer(fresh, sameStepPass, box.current.h)) onHeight(entry.key, Math.round(rect.w), box.current.h, box.current.h + heldBy(el), openCharts(el), el);
        return;
      }
      growNow(h); shrinkNow(h);
      onHeight(entry.key, Math.round(rect.w), h, h + heldBy(el), openCharts(el), el);
    };
    // (a kept data card's slide change is a new signature but the same step: judged as an observer's measure, the lock stands)
    const sameStep = lastStep.current === stepKey && lastStep.current !== null && gate.current;
    lastStep.current = stepKey;
    sameStepPass = sameStep; report(true, !sameStep); sameStepPass = false;
    // a chart that has drawn once tells the card (card-want.ts openCharts): the card judges whether it can come in at once, not at the next resize
    // (not `fresh` for a chart that draws after the card showed: a measure like any other; but one that a fresh pass waited for takes that pass again)
    const built = () => { const again = waitsCharts.current; waitsCharts.current = false; report(!now.current.live, again); };
    el.addEventListener('pz-chart-built', built);
    // words that change size inside a commit (an answer opening) tell the frame in that same task, so its glide starts in the frame the words change, not a timer later (content-resized.ts)
    el.addEventListener(CONTENT_RESIZED, built);
    // the fonts arriving re-measure the words even when the new font leaves the height as it was (the observer is silent then, and the card would wait on a measure taken in the fallback font)
    let alive = true;
    if (typeof document !== 'undefined' && document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(() => { if (alive) report(!now.current.live); });
    // (and a font that begins to load AFTER this effect ran, a chart's words, a numeral face, the figure's labels: every measure taken while it loads is marked not final,
    //  and the box usually keeps its size when it arrives, so the observer stays silent; measured again on each batch that arrives, font-recheck.ts)
    const offFonts = onFontsLoaded(typeof document !== 'undefined' ? document.fonts : undefined, () => { if (alive) report(!now.current.live); });
    const off = observeThenFit([el], () => report(!now.current.live));
    return () => {
      alive = false;
      el.removeEventListener('pz-chart-built', built); el.removeEventListener(CONTENT_RESIZED, built);
      offFonts(); off();
    };   // (the pass writes onto what it observes, its class and --pz-fit: never inside the observer's own delivery)
  }, [entry.key, Math.round(rect.w), remeasure]);

  // a card comes in only when its whole group can (every card measured at its final height, the fonts in), never on its own measure:
  // once let in it stays in, whatever the group does after
  const gate = useRef(false);
  // A KEPT data card (keep.ts: the same instrument carried across slides) is not a new card when the slide changes: its signature starts with the words' key (`wordsKey|pages|…`), which changes with every slide.
  // The box is judged afresh only when a step of its own changes (page, ladder step, fit, viewport), never because the words beside it did, so it keeps the height it landed with (Mohammad, 24 Nov: cards never grow
  // as a slide lands). Before, the slide change re-measured it afresh, its room (a chart held to what the new words leave) changed its height, and the card glided to the new one.
  const stepKey = data ? dataStepOf(remeasure) : remeasure ?? '';
  const lockKey = `${entry.key}|${Math.round(rect.w)}|${stepKey}`;
  if (go && ready && !out && !gate.current) { gate.current = true; box.current = boxOf(box.current, { t: 'show', key: lockKey }).state; }
  now.current.live = live || gate.current;   // (a card sliding in is on screen: a change of its height glides, it never snaps)
  // THE HEIGHT IS LOCKED FROM THE FIRST FRAME THE CARD SHOWS (Mohammad, 25 Nov, third report: "teaching/instrument cards arrive in their final height, they do NOT grow ever"):
  // `hOn` is the height the card is drawn at. Once the card is let in it is the height it landed with for as long as its own step (lockKey) and the viewport stand: a plan that gives it more room later
  // (a words card that measured after it, a fit that settled) is not followed; a room that gets smaller is not either (a card never changes size once landed). A new step of its own (a page, a ladder step) or a new viewport takes the new height, and the plan is
  // given a short while to catch up with it (it lags the card's own measure by a render or two).
  const fz = useRef<Frozen | null>(null);
  const fkey = `${lockKey}|${vp.w}x${vp.h}|${tuck ? 'tucked' : ''}|${grownN.current}`;   // (a card the reader tucks or brings back is a change of its own, like a page: it takes the plan's height, the strip's or its own; frozen at its landing height it stayed a tall empty pane with its words hidden, Lowering pressure 11, capture af88a9c2)
  let hOn = rect.h;
  if (gate.current && ready && !out) {
    fz.current = freezeOf(fz.current, fkey, rect.h, box.current.key === lockKey ? box.current.h : null);
    hOn = fz.current!.h;
  }
  // A change of height after landing glides, by the card's two sliding windows (card-window.ts: translates only, so nothing repaints per frame; P10-12, owner's pick 4 Dec) and a scaled shadow plate:
  // growing, the card is its new height at once and is revealed down to it; shrinking, it stays its old height, is clipped up to the new
  // one, and takes the new height only when the glide has finished.
  const [animH, setAnimH] = useState<number | null>(null);
  useLayoutEffect(() => {
    const card = cardRef.current, plate = plateRef.current;
    if (!card || !plate || !ready) return;
    const prev = shownH.current;
    shownH.current = hOn;
    if (out) { settle(host); return; }   // (a card on its way out is never clipped by a height glide)
    // (only a card that has landed glides to a new height: one that is still arriving takes its height at once, so no arrival ever shows a card growing from below)
    if (prev == null || prev === hOn || !live) return;
    if (typeof card.animate !== 'function') return;
    // (Reduce Motion: the glide is kept, short and clip-only, never skipped: a card never changes height in one frame)
    const opts: KeyframeAnimationOptions = swap && !reduced() ? { duration: IN_MS, delay: OUT_DONE, easing: RAIL_CSS, fill: 'both' } : glideMotion().o;
    if (hOn > prev) {
      reveal(prev, hOn, opts);
    } else {
      sink(prev, hOn, opts);
    }
  }, [hOn, ready, live, out]);
  // the new height is in place: let go of the glide (cancelled here, after the commit, so no frame shows the full old card)
  useLayoutEffect(() => { committed(host, animH); }, [animH]);

  const phase = framePhase(out, ready, gate.current);
  // A card that is going stays up, whole and readable, until the cards that replace it can come in (`go`: measured, fonts in), so no slide change shows an interval with nothing readable
  // (the old title gone, the case not yet there: review #14). Never for long: past HOLD_OUT_MS it goes anyway, and a card with nothing coming (the talk closing) is not held (go is not false).
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!out) { setLate(false); return; }
    if (go !== false) return;
    const t = clock.after(() => setLate(true), HOLD_OUT_MS);
    return () => clock.cancel(t);
  }, [out, go]);
  const leave = out && (go !== false || late);

  // The rail (rail.ts, the card throw): in from the side the talk comes from, out the way it goes, on the one clock; no CSS animation
  const dir: Dir = useUi((s) => s.dir);
  const par = data ? PARALLAX.data : PARALLAX.words;
    useLayoutEffect(() => {
    const card = cardRef.current, plate = plateRef.current;
    if (!card || !plate) return;
    const els = [card, plate], reduce = reduced();
    if (phase === 'in') rail.enter(els, { dir, delay: data ? STAGGER : 0, par, reduce, fresh, done: () => setLive(true) });
    else if (phase === 'out' && leave) rail.leave(els, { dir, par, reduce, done: () => onGone(entry.key) });
    else if (phase === 'wait' && out) onGone(entry.key);
  }, [phase, leave, out]);
  useLayoutEffect(() => () => { const card = cardRef.current, plate = plateRef.current; if (card && plate) rail.forget([card, plate]); }, []);
  // (the net, if the clock never reports a landing)
  useEffect(() => {
    if (!leave) return;
    const t = clock.after(() => onGone(entry.key), RAIL_MS + 500);
    return () => clock.cancel(t);
  }, [leave, entry.key, onGone]);
  // its own classes (src/ui/styles): the words' card is its glass `pz-shade` with `pz-text` inside; the data card is `pz-data`
  const lay = layoutOf(vp.w, vp.h), stackCls = lay === 'stack' ? ' stack' : lay === 'tab' ? ' stack tab' : '';
  // the outline, the quick check and a case stand alone in the middle on its own surfaces (`.pz-panel`, `.pz-case.on`); every other card is glass
  const alone = centredKind(entry.id);
  const more = extra ? ` ${extra}` : '';
  const surface = alone === 'panel' ? `pz-panel${more}` : alone === 'case' ? `pz-case on${more}` : entry.id === 'ladder' ? `pz-data${more}` : `pz-shade pz-card${stackCls}`;
  const onShade = surface.startsWith('pz-shade'), onPanel = surface.startsWith('pz-panel');
  const stackCred = foot && (onShade || (atTop && data)) && credRow(vp) > 0;
  const cred = lay === 'stack' || lay === 'tab' ? stackCred : !data && isSideways(vp.w, vp.h) && (onShade || onPanel);
  useMark(cardRef, '.deck-ui', 'cred', cred);   // (chrome-3d.css fades the floating credit while a card carries its own; a mark on the layer, never :has() on it)
  // (where the card's fixed edge stands, and how far a tuck or a scrolled column slides it)
  const standY = anchor === 'foot' ? rect.y + rect.h : anchor === 'mid' ? rect.y + rect.h / 2 : rect.y;
  const tuckY = atTop ? -downPx(rect.h, footReserve(vp)) : -closedPx(rect.h);
  const shift = tuck ? { translate: `0 ${snapPx(tuckY)}px` } : lift ? { translate: `0 ${snapPx(-lift)}px` } : null;
  const swapGlide = swap && !reduced() ? { transition: `transform ${IN_MS}ms ${RAIL_CSS} ${OUT_DONE}ms` } : null;
  return (
    <div className="dk-pos" {...(pre ? PRE_POS : null)} data-anchor={anchor !== 'top' ? anchor : undefined} data-live={live && !out} data-centred={alone || undefined}
      data-slot={data ? 'data' : 'words'} data-rect-h={Math.round(rect.h)} data-tucked={tuck || undefined} data-order={atTop ? (data ? 'foot' : 'head') : undefined}
      style={{ ...vars, width: rect.w, transform: `translate3d(${snapPx(rect.x)}px, ${snapPx(standY)}px, 0)`, ...shift, ...swapGlide }}>
      <div ref={plateRef} className="dk-plate" data-phase={phase} {...(pre ? PRE_PLATE : null)}
        style={{ height: ready ? (animH ?? hOn) : undefined, ...(bottomR != null ? { borderRadius: round(r) } : null) }} aria-hidden="true" />
      {/* the glide's windows (card-window.ts): plain boxes at rest (no clip, no transform), so the card inside lays out and paints as it did without them */}
      <div ref={winA} className="dk-win" style={anchor === 'mid' && ready ? { top: -(animH ?? hOn) / 2 } : undefined}><div ref={winB} className="dk-win-b"><div ref={winC} className="dk-win-c">
      <div ref={cardRef} data-glass className={`dk-card ${surface}`} data-card={entry.id} data-phase={phase} data-overflow={overflow || undefined}
        role="group" aria-label={label} onClick={onTap && emptyOnly(onTap)} data-zoomable={zoomable || undefined} data-visual={entry.id === 'title' ? 'outline' : entry.id === 'check' ? 'check' : entry.id === 'visual' ? visual || 'table' : undefined} style={{ ...({ '--cred-row': `${CRED_ROW}px` } as CSSProperties), height: ready ? (animH ?? hOn) : undefined, ...(bottomR != null ? { borderRadius: round(r) } : null) }} {...pointer}
        {...(pre ? PRE_CARD(surface) : null)}>
        <div ref={innerRef} className={entry.id === 'ladder' || alone ? 'dk-in' : 'dk-in pz-text'} style={tuck ? { opacity: 0 } : undefined}>
          <Standing.Provider value={!out && stands}>{children}</Standing.Provider>
        </div>
        {/* the handle in the data card's foot (a touch screen, both cards up): a push up on the card puts it away. Every data card has it (the summary table's too: it docks the same way) */}
        {/* An iPhone's credit: one line in the card foot, in the same place on every slide, never over the words (`.pz-cred`; the foot's padding and the pill leave its row, plan.ts CRED_ROW) */}
        {/* (drawn only where its row is kept: plan.ts credRow on a phone and an upright iPad, every card with words on a sideways phone) */}
        {cred && <span className="pz-cred" aria-hidden="true">{CREDIT}</span>}
        {(entry.id === 'ladder' || entry.id === 'table') && lay !== 'wide' && lay !== 'short' && <span className="pz-grip" aria-hidden="true" />}
      </div>
      </div></div></div>
    </div>
  );
}
