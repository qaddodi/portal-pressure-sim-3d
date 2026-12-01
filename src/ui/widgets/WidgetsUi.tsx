// The widget cards (docs/approved/widget-cards.md, owner's picks M3 and P1, 1 Dec 2026).
//   Mac (and an iPad on its side): Cards in the top bar opens the gallery in the right column (the four groups in the one raised control, the group's cards in a column, each
//   live for the patient on screen, Pin in its head); Pin, or drag a card across the figure into the left column. Two at most, stacked; while the gallery is up each says Remove.
//   Phone and upright iPad: the Cards tab opens one card at the foot, the groups and "3 of 9" under it; swipe sideways or press the arrows to go card to card.
// Nothing here publishes a box to the figure's room (surface/room.ts): the figure never pans or zooms for a widget card (place.ts).
import { flushSync } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { useUi } from '../ui-store.ts';
import { Tabs } from '../surface/Tabs.tsx';
import { useSegGlide } from './glide.ts';
import { GrabBar } from '../surface/parts.tsx';
import { SheetClip } from '../shell/SheetClip.tsx';
import { useOutsidePress } from '../surface/outside.ts';
import { CardWidth, cardVars } from '../layout/slide-scale.ts';
import { CARD_MIN_H, pictureSize } from '../layout/card-size.ts';
import { publishPanel } from '../surface/room.ts';
import { leaveMs } from '../surface/motion.ts';
import { useBox } from '../bigtime/use-box.ts';
import { I } from '../shell/icons.tsx';
import { D_FLIP, D_SMALL, D_SURFACE, EASE_IN, EASE_MOVE, LEAVE_SLACK_MS } from '../motion.ts';
import { usePresence, usePresentList } from '../surface/presence.ts';
import { GROUPS, SLIDE_KIND, cardsOf, groupOf, titleOf, type CardId, type Group } from './catalogue-list.ts';
import { CardFault, CardPicture } from './catalogue.tsx';
import { usePatientKey } from './live.ts';
import { placeInGroup, stepCard, useWidgets } from './store.ts';
import { COL_FOOT, PIC_CLASSES, bodyTopIn, seenBody, columnRect, footPlace, galleryRect, pinsHere, pinsThatFit, waitingWords, widgetCardW } from './place.ts';
import { readBox, readMetric } from '../layout-snap.ts';
import { observeThenFit } from '../layout/fit-later.ts';
import { openCharts, waitingCharts } from '../cards/card-want.ts';
import { clock, type TimerId } from '../../clock/frame.ts';
import { LOCK_WAIT_MS, SWAP_MS, heldHeight, holdHeight, lockOf, mayShow, type Lock } from './card-lock.ts';
import { noteGrew } from '../cards/box-lock.ts';
import { LAND_MAX_MS, cardMenu, columnGlide, flyStill, moveAim, pinAim, reducedNow, watchTree, whenDrawn } from './column-glide.ts';
import { openContextMenu } from '../shell/context-menu/store.ts';
import { CardBack, FlipButton, useFlip } from './Flip.tsx';
import { PinnedReadings, ReadingsFull, ReadingsList, SectionWords } from './ReadingsUi.tsx';
import { useReadings } from './readings-store.ts';
import { useSheetSwipe } from '../shell/use-sheet-swipe.ts';
import { attachCardSwipe, ownsArrows, sidePlace, sidewaysHere, stageHeight } from './foot-swipe.ts';
import './widgets.css';

/** One card: the group over its name, an action in the head, the picture for the patient on screen. The same box in the gallery, the column and the phone's foot, so a pinned card
 *  is the card you picked, at the size it had. */
interface CardProps {
  id: CardId; square: number; act?: string | null; onAct?(): void; cls?: string; style?: CSSProperties;
  /** the action stands faded out (a pinned card's Remove while the gallery is shut): it fades in and out rather than popping (card rec 8) */ actHidden?: boolean;
  /** the card's place in its group, in its head ("1 of 7": the phone's card, Q2) */ count?: string;
  onPointerDown?(e: RPointerEvent<HTMLElement>): void;
  /** the card waits out of sight beside the one on screen (the phone's slots): nothing in it takes focus, a reader skips it, its "1 of 7" is not announced (rec 54) */ waiting?: boolean;
  /** the card's box, for whoever measures it (the phone's sheet: does it fit, or scroll) */ boxRef?: (el: HTMLElement | null) => void;
  /** false: the card is far from the gallery's view, so its picture is not drawn yet; it stands unseen at the height it last showed at (Fable rec 47) */ near?: boolean;
  /** a right-click on the card (rec 85): where, and the card's turn to its back (whether it has one, which face shows, the turn) */
  onMenu?(x: number, y: number, flip: { can: boolean; face: 'front' | 'back'; flip(): void }): void;
  /** a key on the card while it has the focus (a pinned card: Alt and the arrow keys move it, rec 85); it takes the focus when given */
  onKey?(e: ReactKeyboardEvent<HTMLElement>): void;
  /** the card on a phone's screen: it shows once its code and charts are in, without waiting for numbers still being worked out (their chart says so: charts/fit.ts waitingFrame), so the
   *  slot is never blank while they come (external card review #7) */
  eager?: boolean;
}
function SlidePicture({ id, square }: { id: CardId; square: number }) {
  return (
    <div className={`wg-pic ${PIC_CLASSES}`}>
      <div className="pz-data has-tool"><div className="pz-tool" data-kind={SLIDE_KIND[id]}><CardPicture id={id} square={square} /></div></div>
    </div>
  );
}

function WidgetCard({ id, act, onAct, cls = '', style, square, onPointerDown, count, boxRef, actHidden = false, waiting = false, near = true, onMenu, onKey, eager = false }: CardProps) {
  // (the slide cards' padding and corner on this screen, and the type of a slide card this card's width, layout/slide-scale.ts cardVars: rec 42, a 440 px card carries a 440 px card's
  // type on every screen; its width is widgetCardW on every host, the phone's sheet aside, whose card is a slide card's width and type already)
  const w = useUi((s) => s.vp.w), h = useUi((s) => s.vp.h), cardW = useUi((s) => widgetCardW(s.vp));
  // (the card in use is told by its name's weight on a Mac, rec 12; the phone's one card is always the one in use)
  const using = useWidgets((s) => s.inUse === id) && count == null && !cls.includes('dragging');
  // the card's size is decided once and stands (card-lock.ts): unseen until its pictures have drawn, then that size for this card on this screen, either way
  const own = useRef<HTMLElement | null>(null), lock = useRef<Lock | null>(null);
  // (the whole card turns, as D1 shows: its head, name and picture together)
  const fl = useFlip(id, () => own.current);
  // (a card being dragged is the gallery card already drawn, under the pointer at once)
  const [shown, setShown] = useState(cls.includes('dragging')), [lockH, setLockH] = useState(0);
  const key = `${id}|${w}x${h}`;
  useLayoutEffect(() => {
    const el = own.current;
    if (!el) return;
    // (a height this card already showed at on this screen stands from the first frame: card-lock.ts heldHeight, card rec 8)
    const h0 = heldHeight(key);
    lock.current = h0 ? { key, h: h0 } : null; setLockH(h0);
    // (not drawn yet: nothing to measure; it waits unseen at its kept height, or the least, until it nears the view)
    if (!near) return undefined;
    let out = false, live = true;
    let swapping = false;
    const look = () => {
      if (!live || swapping) return;
      // (a card waits, unseen, for its charts and for the numbers they are still working out, up to its longest wait; the phone's card on screen waits for the charts alone: review #7)
      const ready = mayShow(openCharts(el) + (eager ? 0 : waitingCharts(el)), out);
      if (!ready) return;
      // (the content's own height: the lock's height is let go for the read, so the card is measured as it needs, not as it stands)
      const was = el.style.height; el.style.height = '';
      const next = lockOf(lock.current, key, readMetric(el, 'offsetHeight'));
      el.style.height = was;
      lock.current = next.lock;
      holdHeight(key, next.lock.h);
      if (!next.fresh) { setLockH(next.lock.h); setShown(true); return; }
      // (the growth is logged with the slide cards' own, so a widget that outgrew its lock is found and fixed at its root: cards/box-lock.ts noteGrew, the audit's card-grew-live; rec 25)
      noteGrew({ card: `widget:${id}`, slide: key, px: next.grew });
      // a taller need is a fresh card, never a card growing on screen: out, the new height unseen, in (card-lock.ts)
      swapping = true;
      const fade = (from: number, to: number): Promise<void> => {
        if (typeof el.animate !== 'function') return Promise.resolve();
        return el.animate([{ opacity: from }, { opacity: to }], { duration: SWAP_MS, easing: 'ease', fill: 'forwards' }).finished.then(() => undefined);
      };
      void fade(1, 0).then(() => { if (!live) return undefined; el.style.height = `${next.lock.h}px`; setLockH(next.lock.h); return fade(0, 1); })
        .catch(() => undefined).finally(() => { swapping = false; });
    };
    const t = clock.afterReal(() => { out = true; look(); }, LOCK_WAIT_MS, 'widget-lock');
    look();
    // (the card's body too: a part that settles after the lock, not a chart, as the HVPG card's foot line with Measure did, stood 18 px past the card's own edge on a phone, under the
    // groups' row; the body is never held to the card's height, so its own size says when the card needs measuring again: external card review, 1 Dec, the fold sweep)
    const off = observeThenFit([el, ...el.querySelectorAll('.wg-body, [data-chart]')], look);
    el.addEventListener('pz-chart-built', look);
    return () => { live = false; clock.cancel(t); off(); el.removeEventListener('pz-chart-built', look); };
  }, [key, near, eager]);  // eslint-disable-line react-hooks/exhaustive-deps
  const ref = (el: HTMLElement | null) => { own.current = el; boxRef?.(el); };
  // (the whole card is under its own boundary, its head and back included, not only its picture: Fable rec 60; a new patient tries it again)
  const who = usePatientKey();
  const flowsShow = useWidgets((s) => s.tune.flows?.show);
  const title = titleOf(id, flowsShow);
  const flip = fl.can ? <FlipButton face={fl.face} onFlip={fl.flip} /> : null;
  const action = act ? (
    <button type="button" className={`wg-act${actHidden ? ' hid' : ''}`} onClick={onAct}
      onPointerDown={(e) => e.stopPropagation()} tabIndex={actHidden ? -1 : undefined} aria-hidden={actHidden || undefined}>{act}</button>
  ) : null;
  return (
    <article
      ref={ref} className={`wg-card ${cls}`.trim()} data-card={id} data-wait={shown && near ? undefined : ''} data-near={near ? '' : undefined} data-in-use={using || undefined}
      style={{ ...cardVars(w, h, cardW), minHeight: CARD_MIN_H, height: lockH || undefined, ...style }} onPointerDown={onPointerDown} aria-label={title}
      inert={waiting || undefined} aria-hidden={waiting || undefined}
      onContextMenu={onMenu ? (e) => { e.preventDefault(); onMenu(e.clientX, e.clientY, fl); } : undefined}
      tabIndex={onKey ? 0 : undefined} onKeyDown={onKey}>
      <CardFault id={id} resetKey={who}>
      {count != null ? (
        // the phone's card, one head line (rec 77, 1 Dec): its name on the left, "1 of 7", the flip and the action on the right;
        // the group's raised control at the sheet's foot already names the group
        <div className="wg-head one"><h3 className="wg-name">{title}</h3><span className="wg-count" aria-live="polite">{count}</span>{flip}{action}</div>
      ) : (
        // a Mac's card: one head line, its name and its action (owner, 1 Dec 2:44 PM: "like two lines for title and subtitle wtf"); the gallery's tab already names the group
        <div className="wg-head one"><h3 className="wg-name">{title}</h3>{flip}{action}</div>
      )}
      {/* the picture in a stacked data card's own boxes (PIC_CLASSES), so the lifted rules that size each picture to what it draws size it here; widgets.css takes away those boxes' own frame */}
      <div className="wg-body" data-face={fl.face}>
        {/* (the pictures that size themselves by their card read its width here: the scope's disc and its words, layout/card-size.ts scopeFit) */}
        <CardWidth.Provider value={cardW}>
          {near ? <SlidePicture id={id} square={square} /> : null}
          {near && fl.face === 'back' ? <CardBack id={id} /> : null}
        </CardWidth.Provider>
      </div>
      </CardFault>
    </article>
  );
}

/** The four groups in the app's segmented control; the chosen half glides (glide.ts). */
function GroupTabs({ value, onPick }: { value: Group; onPick(g: Group): void }) {
  const glide = useSegGlide();
  return <Tabs ref={glide} variant="text" className="wg-tabs" label="Card groups" value={value} onPick={(id) => onPick(id as Group)} items={GROUPS.map((g) => ({ id: g, label: g }))} />;
}

/** A card being dragged, out of the gallery or up and down the pinned column (Fable rec 49): where in the column it would land (null: outside the column, so a pinned card is removed
 *  there), whether it stands in the room left (a gallery card; a pinned card always does, it only moves), and its height (the slot the column opens for it). Where the pointer is goes
 *  straight to the dragged still's transform, never through React (rec 48). */
interface Drag { id: CardId; from: 'gallery' | 'pinned'; at: number | null; fits: boolean; h: number }
/** A press here works the control, never drags its card. */
const NO_DRAG = 'button, input, select, textarea, a, label, [role="slider"], [role="switch"], [contenteditable]';
/** The dragged card is a still of the card (Fable rec 48): a copy of its drawn box (its canvases' pixels copied in), so no third live copy of the card runs its charts while it moves. */
export function stillOf(src: HTMLElement, w: number, h: number): HTMLElement {
  const g = src.cloneNode(true) as HTMLElement;
  g.classList.remove('in-gallery', 'swap', 'src', 'lifted', 'leaving');
  g.classList.add('dragging');
  for (const a of ['data-card', 'data-in-use', 'data-wait', 'aria-label']) g.removeAttribute(a);
  for (const n of g.querySelectorAll('[id]')) n.removeAttribute('id');
  g.setAttribute('aria-hidden', 'true');
  g.inert = true;
  g.style.width = `${w}px`; g.style.height = `${h}px`;
  const from = src.querySelectorAll('canvas'), to = g.querySelectorAll('canvas');
  from.forEach((c, i) => { try { to[i]?.getContext('2d')?.drawImage(c, 0, 0); } catch { /* a canvas it cannot read stays blank in the still */ } });
  return g;
}

/** The room the column keeps round its cards for their lift (the glass shadow, 0 10px 24px -8px: 16 px aside, 26 below, 6 above), so its scroll box never cuts the shadow off
 *  (owner, 1 Dec 3:19 PM: "definitely some weird clipping of the shadows going on in the widgets pinned"). The cards stand where they did: the box grows out by it. */
const LIFT_X = 24, LIFT_TOP = 8;

function MacWidgets({ away }: { away: boolean }) {
  const vp = useUi((s) => s.vp), device = useUi((s) => s.device);
  const open = useWidgets((s) => s.open) && !away, pinned = useWidgets((s) => s.pinned), group = useWidgets((s) => s.group);
  const section = useReadings((s) => s.section), nReadings = useReadings((s) => s.readings.length), setSection = useReadings((s) => s.setSection);
  const { pin, unpin, pickGroup, close, toggle, setWorked, setInUse } = useWidgets.getState();
  // the card in use (rec 12, card-controls.md): the card last pressed, pinned or in the gallery, while it is on screen; one at a time, its device on the figure, its name told by weight
  const worked = useWidgets((s) => s.worked);
  const inUse = worked && (open || pinned.includes(worked)) && !away ? worked : null;
  useEffect(() => { setInUse(inUse); }, [inUse, setInUse]);
  useEffect(() => () => setInUse(null), [setInUse]);
  const col = columnRect(vp, device), gal = galleryRect(vp, device);
  const shown = usePresentList(pinned, D_SURFACE + LEAVE_SLACK_MS);
  // (the gallery leaves over a panel's time, as Treat and Tests do: surface/motion.ts leaveMs; card rec 11)
  const panel = usePresence(open, leaveMs('panel', 'float'));
  const [drag, setDrag] = useState<Drag | null>(null);
  // (a pinned card dragged out of the column: taken off at once and kept unseen while it leaves, so it is never on screen twice)
  const [gone, setGone] = useState<CardId | null>(null);
  const ghostHost = useRef<HTMLDivElement>(null);
  // (the card that came into the column under a still, by a drop or by Pin: it lands where the still stands, so it does not rise in again; rec 82)
  const [landed, setLanded] = useState<CardId | null>(null);
  // (the stills standing over the place their card lands in, until that card has drawn: each one's cancel, so none outlives the cards)
  const landing = useRef(new Set<() => void>());
  useEffect(() => () => { for (const c of landing.current) c(); landing.current.clear(); }, []);
  /** The still `s` stands over card `id`'s place in the column until the card there has drawn (or the cards' own wait), then goes: the card is never seen missing as it lands (rec 82). */
  const landOn = (id: CardId, s: HTMLElement) => {
    const col0 = colRef.current;
    if (!col0) { s.remove(); return; }
    const find = () => col0.querySelector<HTMLElement>(`:scope > .wg-card[data-card="${id}"]:not(.leaving):not(.lifted)`);
    // (the cap is past the card lock's own wait plus a surface's time: the card lock shows the card by LOCK_WAIT_MS at the latest, so the still never goes before it)
    const stop = whenDrawn(find, watchTree(col0), LAND_MAX_MS, () => { landing.current.delete(cancel); s.remove(); }, (fn, ms) => {
      const t = clock.afterReal(fn, ms, 'widget-land');
      return () => clock.cancel(t);
    });
    const cancel = () => { stop(); s.remove(); };
    landing.current.add(cancel);
  };
  // (ends the drag under way: its window listeners, its drop timer and its still go; rec 48)
  const dragEnd = useRef<(() => void) | null>(null);
  const colRef = useRef<HTMLDivElement>(null);
  // (what is left of the column's height under its cards, px: another card is pinned under them only when it stands in it, else Pin swaps the lowest; 3:19 PM)
  const [free, setFree] = useState(0);
  // (the cards' own height in the column, px, for the still box it publishes: card rec 4)
  const [stackH, setStackH] = useState(0);
  // How many pinned cards stand in the column (rec 43, his pick 1, 1 Dec): the first ones that fit its height with the readings and the Edit line; the rest wait off the column, still
  // pinned, and the Edit line says how many. Pins saved on a taller screen, a smaller window or a card pinned at its least height never make the column scroll or cut a card.
  const [stand, setStand] = useState(Number.POSITIVE_INFINITY);
  useEffect(() => {
    const el = colRef.current;
    if (!el) return;
    const look = () => {
      const kids = [...el.children] as HTMLElement[], isCard = (c: HTMLElement) => c.classList.contains('wg-card');
      const cards = kids.filter((c) => isCard(c) && !c.classList.contains('leaving') && !c.classList.contains('lifted'));
      const rows = kids.filter((c) => !isCard(c) && !c.classList.contains('wg-slot'));
      setStand(pinsThatFit(rows.map((c) => readMetric(c, 'offsetHeight')), cards.map((c) => readMetric(c, 'offsetHeight')), col.h + LIFT_TOP));
      // (the column's height is its rows' as they stand in it: a card waiting off the column, absolute and unseen, takes none; its foot under the last, place.ts COL_FOOT)
      const flow = kids.filter((c) => !c.classList.contains('off') && !c.classList.contains('lifted'));
      const sh = flow.reduce((m, c) => Math.max(m, readMetric(c, 'offsetTop') + readMetric(c, 'offsetHeight')), 0) + COL_FOOT;
      setFree(Math.max(0, Math.round(col.h + LIFT_TOP - sh)));
      setStackH(Math.max(0, Math.min(col.h, Math.round(sh - LIFT_TOP - COL_FOOT))));
    };
    look();
    return observeThenFit([el, ...el.children], look);
  }, [shown.length, col.h]);
  const square = pictureSize('pinned', vp, col.w).square;   // (the gallery's cards share the pinned column's: a pinned card is the card you picked)
  // (the pinned cards waiting off the column; the words keep the last count while they fade out, so they never change as they go)
  const waiting = Math.max(0, pinned.length - stand), saidWaiting = useRef(0);
  if (waiting > 0) saidWaiting.current = waiting;
  // the column's one glide (card rec 6): after every render and every change of a card's height, a card that moved eases from where it stood (column-glide.ts)
  const glide = useRef<ReturnType<typeof columnGlide> | null>(null);
  useLayoutEffect(() => {
    const el = colRef.current;
    if (!el) return;
    glide.current ??= columnGlide(el);
    glide.current.look();
  });
  const order = shown.map((s) => s.id).join(',');
  useLayoutEffect(() => {
    const el = colRef.current;
    if (!el || typeof ResizeObserver !== 'function') return;
    // (an upper card that takes a new height moves the ones under it: the look runs in the observer's delivery, before the paint; it writes only an animation, never a size)
    const ro = new ResizeObserver(() => glide.current?.look());
    for (const c of el.children) ro.observe(c);
    return () => ro.disconnect();
  }, [order]);

  // whether card `id` stands in what is left of the column: its height is its gallery card's (the same width, the same face), plus one gap
  const galRef = useRef<HTMLDivElement>(null);
  // The list waits unseen (`hold`) until every card near the view has drawn at its own height, then fades in once, together (Fable rec 46: before, a card met for the first time waited at
  // the least height and then took its own, shoving the cards under it); never longer than the cards' own wait (card-lock.ts LOCK_WAIT_MS). Cards already seen on this screen stand at their
  // kept height from the first frame, so the list comes in at once.
  const [hold, setHold] = useState(true);
  // the tab the press asked for: the highlight moves at once and the list fades under it (Fable rec 51); a second press while the list is fading only changes where it lands
  const [aim, setAim] = useState<Group | null>(null);
  const fading = useRef<{ to: Group } | null>(null);
  // a new group: the list fades out, the group changes unseen, the new cards fade in when they have drawn (card rec 8: the old cards no longer vanish in one frame)
  const pickGroupFaded = (g: Group) => {
    const el = galRef.current;
    if (fading.current) { fading.current.to = g; setAim(g); return; }
    if (g === group) { setAim(null); return; }
    if (!el || typeof el.animate !== 'function') { pickGroup(g); setHold(true); return; }
    setAim(g);
    fading.current = { to: g };
    const out = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D_FLIP, easing: EASE_IN, fill: 'forwards' });
    // (the list's hold takes over before the fade out's own is let go, so it never shows a frame at full strength between them)
    const land = () => { const to = fading.current?.to ?? g; fading.current = null; flushSync(() => { pickGroup(to); setHold(true); setAim(null); }); el.scrollTop = 0; out.cancel(); };
    out.finished.then(land).catch(land);
  };
  // the cards near the gallery's view (Fable rec 47): only those draw their pictures; the rest stand unseen at their kept height until the list scrolls them near (one screen ahead)
  const [near, setNear] = useState<ReadonlySet<CardId>>(() => new Set(typeof IntersectionObserver === 'function' ? cardsOf(group).slice(0, 2) : cardsOf(group)));
  useLayoutEffect(() => { setNear((n) => new Set([...n, ...cardsOf(group).slice(0, 2)])); }, [group]);
  useEffect(() => {
    const list = galRef.current;
    if (!panel.shown || !list || typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver((es) => {
      const add = es.filter((e) => e.isIntersecting).map((e) => (e.target as HTMLElement).dataset.card as CardId);
      if (add.length) setNear((n) => (add.every((id) => n.has(id)) ? n : new Set([...n, ...add])));
    }, { root: list, rootMargin: `${Math.round(vp.h)}px 0px` });
    for (const c of list.querySelectorAll(':scope > .wg-card')) io.observe(c);
    return () => io.disconnect();
  }, [panel.shown, group, section, vp.h]);
  useEffect(() => {
    const list = galRef.current;
    if (!hold || !panel.shown || !list) return;
    const ready = () => !list.querySelector(':scope > .wg-card[data-near][data-wait]');
    if (ready()) { setHold(false); return; }
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(() => { if (ready()) setHold(false); }) : null;
    mo?.observe(list, { subtree: true, attributes: true, attributeFilter: ['data-wait', 'data-near'] });
    const t = clock.afterReal(() => setHold(false), LOCK_WAIT_MS, 'widget-list-hold');
    return () => { mo?.disconnect(); clock.cancel(t); };
  }, [hold, panel.shown, group, section]);
  // (the gallery coming back holds its list again until its cards have drawn)
  useEffect(() => { if (!panel.shown) setHold(true); }, [panel.shown]);
  // the card Search opened Cards on (owner's pick 18): eased into view in the gallery's list, once
  const seek = useWidgets((s) => s.seek);
  useEffect(() => {
    if (!seek || !panel.shown) return;
    galRef.current?.querySelector<HTMLElement>(`[data-card="${seek}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    useWidgets.setState({ seek: null });
  }, [seek, panel.shown, group]);
  const fitsIn = (id: CardId): boolean => {
    if (pinned.includes(id)) return true;
    const g = galRef.current?.querySelector<HTMLElement>(`[data-card="${id}"]`);
    return !!g && readBox(g).height + (pinned.length ? 12 : 0) <= free;
  };
  // where a drop at height y lands: before the first pinned card whose middle is below it; with the column full, onto the card under the pointer (a swap)
  // (the slot the column has opened for the card, card rec 7, is left out: each card is read where it would stand without it)
  // (`skip`: the pinned card being dragged, which stands lifted out of the column; the places are counted among the others, as pinInto counts them)
  const atOf = (x: number, y: number, fits: boolean, h: number, skip?: CardId): number | null => {
    if (x > col.x + col.w + LIFT_X) return null;
    const kids = [...(colRef.current?.querySelectorAll<HTMLElement>(':scope > .wg-card:not(.leaving), :scope > .wg-slot') ?? [])].filter((c) => !skip || c.dataset.card !== skip);
    const slotAt = kids.findIndex((c) => c.classList.contains('wg-slot')), cards = kids.filter((c) => !c.classList.contains('wg-slot'));
    const boxOf = (c: HTMLElement, i: number) => { const r = readBox(c), up = slotAt >= 0 && i >= slotAt ? h + 12 : 0; return { top: r.top - up, bottom: r.bottom - up }; };
    if (!fits && cards.length) { const i = cards.findIndex((c, k) => { const r = boxOf(c, k); return y >= r.top && y <= r.bottom; }); return i >= 0 ? i : cards.length - 1; }
    const i = cards.findIndex((c, k) => { const r = boxOf(c, k); return y < (r.top + r.bottom) / 2; });
    return i < 0 ? cards.length : i;
  };
  // Drag a gallery card into the column, or a pinned card up or down it (Fable rec 49: the same slot and glide) or out of it to remove it. The still under the pointer is moved by its
  // transform alone; a drag ends cleanly when its gallery shuts, a talk starts or the cards go (rec 48: before, its listeners and drop timer outlived the gallery).
  const startDrag = (id: CardId, from: Drag['from']) => (e: RPointerEvent<HTMLElement>) => {
    // (a Control-click is a Mac's right-click: the card's menu, never a drag; rec 85)
    if (e.button !== 0 || e.ctrlKey || (e.target instanceof Element && e.target.closest(NO_DRAG))) return;
    dragEnd.current?.();
    const src = e.currentTarget, box = readBox(src), x0 = e.clientX, y0 = e.clientY, fits = from === 'pinned' || fitsIn(id);
    const skip = from === 'pinned' ? id : undefined, dx = x0 - box.left, dy = y0 - box.top;
    let moved = false, still: HTMLElement | null = null, timer: TimerId | null = null, lastAt: number | null = null;
    const put = (x: number, y: number) => { if (still) still.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; };
    const off = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    const end = () => { off(); if (timer != null) clock.cancel(timer); timer = null; still?.remove(); still = null; if (dragEnd.current === end) dragEnd.current = null; setDrag(null); };
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      const at = atOf(ev.clientX, ev.clientY, fits, box.height, skip);
      if (!moved) {
        moved = true;
        still = stillOf(src, col.w, box.height);
        ghostHost.current?.append(still);
        lastAt = at;
        setDrag({ id, from, at, fits, h: box.height });
      } else if (at !== lastAt) { lastAt = at; setDrag((d) => (d ? { ...d, at } : d)); }
      put(ev.clientX - dx, ev.clientY - dy);
    };
    const up = (ev: PointerEvent) => {
      off();
      if (!moved) { if (dragEnd.current === end) dragEnd.current = null; return; }
      const at = ev.type === 'pointerup' ? atOf(ev.clientX, ev.clientY, fits, box.height, skip) : null;
      const s = still;
      if (from === 'pinned' && at == null && ev.type === 'pointerup') {
        // let go off the column: the card comes off, its still fades where it was let go, the cards under it glide up
        unpin(id); setGone(id);
        if (s) { s.style.transition = `opacity ${D_SMALL}ms ${EASE_IN}`; s.style.opacity = '0'; }
        timer = clock.after(end, D_SMALL, 'widget-drop');
        clock.after(() => setGone((g) => (g === id ? null : g)), D_SURFACE + LEAVE_SLACK_MS + D_SMALL, 'widget-gone');
        return;
      }
      // let go: the still glides to its slot (or onto the card it swaps), then the card lands there; let go anywhere else (or a cancelled drag) and it glides home (card rec 7)
      const kids = [...(colRef.current?.querySelectorAll<HTMLElement>(':scope > .wg-card:not(.leaving)') ?? [])].filter((c) => !skip || c.dataset.card !== skip);
      const target = at == null ? null : fits ? colRef.current?.querySelector<HTMLElement>(':scope > .wg-slot') : kids[at];
      const r = target ? readBox(target) : null, to = r ? { x: r.left, y: r.top } : { x: box.left, y: box.top };
      if (s) s.style.transition = `transform ${D_SMALL}ms ${EASE_MOVE}`;
      put(to.x, to.y);
      timer = clock.after(() => {
        // (landed in the column: the still stands over its place until the card there has drawn, rec 82; sent home, it goes with the drag)
        if (at != null && r) { setLanded(id); pin(id, at, fits); if (s) { still = null; landOn(id, s); } }
        end();
      }, D_SMALL, 'widget-drop');
    };
    dragEnd.current = end;
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  };
  // Pin takes the drop's path (Opus card review, rec 82, 1 Dec): the column opens its slot (or dims the card it swaps), a still lifts off the gallery card, glides there and lands,
  // so the card is seen going to its place, never found across the screen from where Pin was pressed. Reduce Motion: it is pinned at once and fades in where it lands.
  const flyPin = (id: CardId) => {
    const fits = fitsIn(id), at = pinAim(pinned.length, stand, fits);
    const src = galRef.current?.querySelector<HTMLElement>(`:scope > .wg-card[data-card="${id}"]`), host = ghostHost.current;
    if (!src || !host || reducedNow()) { pin(id, at, fits); return; }
    dragEnd.current?.();
    const box = readBox(src);
    // (the slot opens now, before the paint, so its place is read where it will stand)
    flushSync(() => setDrag({ id, from: 'gallery', at, fits, h: box.height }));
    const kids = [...(colRef.current?.querySelectorAll<HTMLElement>(':scope > .wg-card:not(.leaving)') ?? [])];
    const target = fits ? colRef.current?.querySelector<HTMLElement>(':scope > .wg-slot') : kids[at];
    if (!target) { setDrag(null); pin(id, at, fits); return; }
    const s = stillOf(src, col.w, box.height);
    host.append(s);
    let stop: () => void = () => undefined;
    const settle = () => { if (dragEnd.current === cut) dragEnd.current = null; setDrag(null); };
    // (cut short, by Done, a talk or the cards going: it is pinned all the same, as pressed, without the rest of its flight)
    const cut = () => { stop(); s.remove(); settle(); pin(id, at, fits); };
    stop = flyStill(s, box, readBox(target), D_SURFACE, EASE_MOVE, () => { settle(); setLanded(id); pin(id, at, fits); landOn(id, s); });
    dragEnd.current = cut;
  };
  // A card's own menu and keys (Opus card review, rec 85): a right-click on a card, in the gallery or the column, opens the app's menu (the approved look, shell/context-menu) with its
  // rows: Card settings where it has a back, Pin or Remove, Move up and Move down where a pinned card can go. A pinned card with the focus moves with Alt and the arrow keys; the focus stays on it.
  const standing = Math.min(stand, pinned.length);
  const moveBy = (id: CardId, dir: -1 | 1): boolean => {
    // (the store's pins as they are now: a menu row runs after the render that opened it)
    const to = moveAim(useWidgets.getState().pinned.indexOf(id), dir, standing);
    if (to == null) return false;
    flushSync(() => pin(id, to, true));
    // (the card's element is moved in the column, which takes its focus away: it is given back, where it now stands)
    colRef.current?.querySelector<HTMLElement>(`:scope > .wg-card[data-card="${id}"]`)?.focus({ preventScroll: true });
    return true;
  };
  const menuOf = (id: CardId) => (x: number, y: number, f: { can: boolean; face: 'front' | 'back'; flip(): void }) => {
    setWorked(id);
    const index = pinned.indexOf(id);
    openContextMenu(x, y, false, {
      sel: null, open: () => undefined,
      own: {
        name: titleOf(id, useWidgets.getState().tune.flows?.show), groups: cardMenu({ back: f.can, face: f.face, index, standing }),
        run: (row) => {
          if (row === 'card-back') f.flip();
          else if (row === 'card-pin') flyPin(id);
          else if (row === 'card-remove') unpin(id);
          else if (row === 'card-up' || row === 'card-down') moveBy(id, row === 'card-up' ? -1 : 1);
        },
      },
    });
  };
  const keyOf = (id: CardId) => (e: ReactKeyboardEvent<HTMLElement>) => {
    if (!e.altKey || e.metaKey || e.ctrlKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || e.target !== e.currentTarget) return;
    e.preventDefault();
    moveBy(id, e.key === 'ArrowUp' ? -1 : 1);
  };
  // (a gallery card's drag ends when the gallery shuts; any drag ends when a talk or the timeline chart takes the column, or the cards go)
  const dragFrom = drag?.from;
  useEffect(() => { if (dragFrom === 'gallery' && !open) dragEnd.current?.(); }, [open, dragFrom]);
  useEffect(() => { if (away) dragEnd.current?.(); }, [away]);
  useEffect(() => () => dragEnd.current?.(), []);

  // (a left-column panel, the liver or vessel card or a case's stop card, opens in the right column: surface/panel-place.ts rightBeside; the pinned cards stay)
  const hideCol = away;
  // The pinned column and the gallery publish still boxes to the one room channel (card rec 4, 1 Dec): the figure's names and the floating controls keep clear of them and the liver
  // or vessel card stands aside, while the camera never moves for a card (surface/room.ts panelFree skips a still box; docs/approved/widget-cards.md "doesn't change the view pan or zoom").
  const pinsBox = !hideCol && shown.length && stackH > 0 ? `${col.x},${col.y},${col.w},${stackH}` : '';
  useEffect(() => {
    if (!pinsBox) { publishPanel('pins', null); return; }
    const [x, y, w, h] = pinsBox.split(',').map(Number) as [number, number, number, number];
    publishPanel('pins', { rect: { x, y, w, h }, side: 'left', still: true });
  }, [pinsBox]);
  const galBox = open ? `${gal.x},${gal.y},${gal.w},${gal.h}` : '';
  useEffect(() => {
    if (!galBox) { publishPanel('gallery', null); return; }
    const [x, y, w, h] = galBox.split(',').map(Number) as [number, number, number, number];
    publishPanel('gallery', { rect: { x, y, w, h }, side: 'right', still: true });
  }, [galBox]);
  useEffect(() => () => { publishPanel('pins', null); publishPanel('gallery', null); }, []);
  const rest = drag?.from === 'pinned' ? pinned.filter((x) => x !== drag.id) : pinned;
  return (
    <>
      {/* (a press anywhere on a pinned card makes it the card in use, as on a gallery card: rec 12) */}
      <div className="wg-col" ref={colRef} data-away={hideCol || undefined} data-drop={drag?.at != null || undefined}
        onPointerDownCapture={(e) => {
          const c = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-card]') : null;
          if (c) setWorked(c.dataset.card as CardId);
        }}
        // (a pinned card given the keyboard's focus is the card in use too, its name told by weight: rec 12; the focus has no ring of its own, cards carry no outline)
        onFocusCapture={(e) => { const c = e.target instanceof HTMLElement && e.target.matches('.wg-card[data-card]') ? e.target : null; if (c) setWorked(c.dataset.card as CardId); }}
        style={{ left: col.x - LIFT_X, top: col.y - LIFT_TOP, width: col.w + 2 * LIFT_X, maxHeight: col.h + LIFT_TOP }} aria-label="Pinned cards">
        {/* the pinned readings, three to the cards' width, over the pinned cards (ReadingsUi.tsx) */}
        <PinnedReadings open={open} />
        {/* One flat list keyed by card (rec 85): each card keeps its element wherever it moves (Alt and an arrow, the menu, a drag), so it is never torn down and drawn again
            and keeps the focus. Before, each card stood in an unkeyed pair [slot, card], which React matches by place: a card moved to another place was a new card. */}
        {shown.flatMap(({ id, leaving }) => {
          // (a pinned card being dragged stands lifted out of the column, unseen and taking no room, while its still moves; the places are the other cards')
          const lifted = (drag?.from === 'pinned' && drag.id === id) || gone === id, at = rest.indexOf(id);
          // (a card past the ones that stand waits off the column: unseen, out of its flow, measured, so it comes back once there is room; rec 43)
          const off = !leaving && !lifted && pinned.indexOf(id) >= stand;
          const swap = !!drag && !drag.fits && !lifted && drag.at === at;
          // (the column parts where the dragged card would land: a slot its height opens, and the cards under it glide down; card rec 7)
          const slot = !!drag && drag.fits && drag.at != null && !lifted && drag.at === at ? <div key="slot" className="wg-slot" style={{ height: drag.h }} aria-hidden="true" /> : null;
          const cls = `${leaving ? 'leaving' : ''}${swap ? ' swap' : ''}${lifted ? ' lifted' : ''}${off ? ' off' : ''}${landed === id ? ' landed' : ''}`;
          const card = <WidgetCard key={id} id={id} square={square} cls={cls} act="Remove" actHidden={!open || leaving} onAct={() => unpin(id)}
            waiting={off} onPointerDown={leaving ? undefined : startDrag(id, 'pinned')} onMenu={leaving || off ? undefined : menuOf(id)} onKey={leaving || off ? undefined : keyOf(id)} />;
          return slot ? [slot, card] : [card];
        })}
        {drag && drag.fits && drag.at != null && drag.at >= rest.length ? <div key="slot" className="wg-slot" style={{ height: drag.h }} aria-hidden="true" /> : null}
        {pinned.length || nReadings ? (
          // (the Edit line: Edit, and the pinned cards waiting off the column, told in words that fade in and out; rec 43)
          <div className="wg-editline">
            <button type="button" className={`wg-edit${open ? ' hid' : ''}`} onClick={toggle} tabIndex={open ? -1 : undefined} aria-hidden={open || undefined}>Edit</button>
            <span className="wg-wait" data-on={waiting > 0 || undefined} aria-live="polite">{waitingWords(waiting || saidWaiting.current)}</span>
          </div>
        ) : null}
      </div>
      {panel.shown ? (
        <section key="gallery" className={`wg-gallery${panel.leaving ? ' leaving' : ''}`} style={{ left: gal.x, top: gal.y, width: gal.w, height: gal.h }} aria-label="Add a card">
          <div className="wg-gh"><SectionWords value={section} onPick={setSection} /><button type="button" className="wg-done" onClick={close}>Done</button></div>
          {section === 'readings' ? (
            <><div className="wg-list wg-rlist"><ReadingsList phone={false} /></div><ReadingsFull /></>
          ) : (
            <>
              {/* (the note's room is kept while a card is pinned, and the note fades in and out in it: it never shoves the tabs and the list; card rec 8) */}
              {pinned.length ? <p className="wg-full" data-on={free < CARD_MIN_H + 12 || undefined}>The column is full. Pin swaps the lowest card; drop a card onto one to swap it.</p> : null}
              <GroupTabs value={aim ?? group} onPick={pickGroupFaded} />
              {/* (a press anywhere on a gallery card makes it the card in use: its device, if it has one, stands on the figure; docs/approved/card-controls.md 2.1) */}
              <div className="wg-list" ref={galRef} data-hold={hold || undefined} onPointerDownCapture={(e) => {
                const c = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-card]') : null;
                if (c) setWorked(c.dataset.card as CardId);
              }}>
                {cardsOf(group).map((id) => (
                  <WidgetCard key={id} id={id} square={square} act={pinned.includes(id) ? 'Remove' : 'Pin'} onAct={() => (pinned.includes(id) ? unpin(id) : flyPin(id))}
                    onPointerDown={pinned.includes(id) ? undefined : startDrag(id, 'gallery')} near={near.has(id)} onMenu={menuOf(id)}
                    cls={`in-gallery${drag?.from === 'gallery' && drag.id === id ? ' src' : ''}`} />
                ))}
              </div>
            </>
          )}
        </section>
      ) : null}
      {/* (the dragged card's still stands here, moved by its transform: rec 48) */}
      <div ref={ghostHost} className="wg-ghosts" aria-hidden="true" />
    </>
  );
}

/** The phone's card (owner's pick Q2, 1 Dec 1:48 PM, "The card is the sheet"): the card itself rises from the dock as every phone sheet does, one glass with the grab bar on its top
 *  edge, its group and "1 of 7" in its head, the four groups in the raised control at its foot. Swipe it sideways, from anywhere on it, for the card before or after (carrying on into the next
 *  group): the cards slide like cards, side by side under the finger, nothing fading (owner, 1 Dec 3:59 PM; foot-swipe.ts). Pull it down (the one pull every sheet shares), press Cards again,
 *  Esc or press the figure to close. The glass eases to each card's height. On a phone held sideways (rec 5) it is the left column's one card, centred top to bottom, scrolling when taller. */
function FootWidgets({ thumb, away }: { thumb: boolean; away: boolean }) {
  const vp = useUi((s) => s.vp), side = sidewaysHere(useUi((s) => s.device));
  const open = useWidgets((s) => s.open) && !away, card = useWidgets((s) => s.card), dir = useWidgets((s) => s.dir), group = useWidgets((s) => s.group);
  const readings = useReadings((s) => s.section) === 'readings', setSection = useReadings((s) => s.setSection);
  const { step, pickGroup, close, setInUse } = useWidgets.getState();
  // the card in use (2.1): the card the sheet shows, while it is up (none while the sheet shows the readings)
  useEffect(() => { setInUse(open && !readings ? card : null); }, [open, card, readings, setInUse]);
  useEffect(() => () => setInUse(null), [setInUse]);
  const p = footPlace(vp, thumb), sp = sidePlace(vp);
  // (upright it is one of the phone's sheets: it stays for a menu sheet's leave, surface/motion.ts, the one time every menu leaves by; on its side, the side card's own)
  const sheet = usePresence(open, side ? D_SURFACE + LEAVE_SLACK_MS : leaveMs('menu', 'sheet'));
  const box = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null);
  // (a press on the figure closes it, as it does every phone sheet; a press on the Cards tab is the tab's own: it toggles)
  useOutsidePress(open, [box], close, '[data-tab="cards"]');
  // (the arrow keys go card to card, the same slide as the swipe)
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !ownsArrows(e.target instanceof Element ? e.target : null)) { step(e.key === 'ArrowRight' ? 1 : -1); e.preventDefault(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, step]);
  // The pull down is the one every sheet shares (shell/sheet-swipe.ts: it follows the finger, a short pull eases back, a scrolled card scrolls back first). Not on a phone held sideways:
  // there the card is a side card, and up and down is its scroll.
  useSheetSwipe(box, close, () => useWidgets.getState().open && !side, sheet.shown);

  // The slots (owner, 1 Dec 3:59 PM: "like swiping cards, no fade"): the card on screen (`vis`) with the card before and the card after drawn beside it, out of sight past the sheet's
  // edges, so a swipe or an arrow slides the next one in beside the one going out. Each keeps its element as it moves from slot to slot (keyed by its id), so its slide is one CSS
  // transform transition (widgets.css .slot-*).
  // A change of card shows at once (owner, 1 Dec 5:51 PM: "I feel resistance, and then the card doesn't swipe"): nothing waits for the glass or for the next card's pictures. The glass
  // eases to the tallest card in sight while the stage clips to it (.sliding), so a taller card coming in stands under the groups' row's edge until the glass has grown, never over it.
  const vis = card;
  const lastCard = useRef(card), [moving, setMoving] = useState<{ out: CardId; in: CardId } | null>(null);
  if (lastCard.current !== card) { const was = lastCard.current; lastCard.current = card; setMoving({ out: was, in: card }); }
  const prev = stepCard(vis, -1), next = stepCard(vis, 1);
  // (opening: the sheet rises only once its card has drawn, so the card never appears after its glass; widgets.css .wg-foot.opening. A fresh opening shows the store's card at once.)
  const openedOn = useRef<CardId | null>(null);
  if (!sheet.shown) openedOn.current = null; else if (openedOn.current === null) openedOn.current = vis;
  const opening = openedOn.current === vis && !readings;

  // The sideways swipe, the three cards under the finger together (foot-swipe.ts); not over the readings, which only scroll.
  const [toward, setToward] = useState<-1 | 0 | 1>(0);
  const live = useRef({ readings, step });
  live.current.readings = readings; live.current.step = step;
  useEffect(() => {
    const el = box.current;
    if (!el || !sheet.shown) return;
    return attachCardSwipe(el, {
      enabled: () => useWidgets.getState().open && !live.current.readings,
      cards: () => [...el.querySelectorAll<HTMLElement>('.wg-stage > .wg-card.slot')],
      card: () => el.querySelector<HTMLElement>('.wg-stage > .wg-card.cur'),
      toward: (d) => setToward(d),
      step: (d) => { flushSync(() => live.current.step(d)); },
    });
  }, [sheet.shown, side]);
  const w = side ? sp.w : p.w;
  const square = pictureSize('sheet', vp, w).square;

  // Each card's height as it stands, read by one observer (the slots' too: they are drawn), 0 while a card still waits for its pictures (card-lock.ts data-wait), so the glass knows a
  // card's height before it slides in, and never takes a waiting card's height for its own.
  const [heights, setHeights] = useState<ReadonlyMap<string, number>>(new Map());
  // (and where the card on screen's body starts under its head, so a card that scrolls knows how much of its body the eye sees first: widgets.css --wg-see, card review #2, #3)
  const [bodyAt, setBodyAt] = useState(0);
  useEffect(() => {
    const el = stage.current;
    if (!el || readings) return;
    const look = () => {
      const m = new Map<string, number>();
      for (const c of el.querySelectorAll<HTMLElement>(':scope > .wg-card')) m.set(c.dataset.card ?? '', c.hasAttribute('data-wait') ? 0 : readMetric(c, 'offsetHeight'));
      setHeights((o) => (o.size === m.size && [...m].every(([k, v]) => o.get(k) === v) ? o : m));
      const cur = el.querySelector<HTMLElement>(':scope > .wg-card.cur'), body = cur?.querySelector<HTMLElement>('.wg-body');
      if (cur && body) setBodyAt(bodyTopIn(readMetric(cur, 'offsetTop'), readMetric(body, 'offsetTop'), body.offsetParent === cur));
    };
    look();
    const off = observeThenFit([el, ...el.querySelectorAll(':scope > .wg-card')], look);
    const mo = typeof MutationObserver === 'undefined' ? null : new MutationObserver(look);
    mo?.observe(el, { subtree: true, attributes: true, attributeFilter: ['data-wait'] });
    return () => { off(); mo?.disconnect(); };
  }, [card, readings, sheet.shown, moving]);
  const hOf = (id: CardId | null) => (id ? heights.get(id) ?? 0 : 0);
  // The glass's height: the tallest card the eye may see, the card on screen, the one going out (until its slide has ended), the one a finger brings in.
  const dragIn = toward === 1 ? next : toward === -1 ? prev : null;
  const want = [hOf(vis), moving ? hOf(moving.out) : 0, hOf(dragIn)];
  // Nothing is clipped (owner's standing rule): a card as tall as what it holds stands whole in the room over the dock; one taller than that room (a short phone, a tall card) keeps its size
  // and scrolls in the sheet, as a Tests pane that cannot fit does (AGENTS.md, 26 Nov). On its side the whole sheet scrolls in the column instead (its head and groups with it).
  // (the readings always scroll in the sheet: eighteen tiles are taller than the room)
  const scrolls = !side && (Math.max(...want) > p.maxH || readings);
  const stageH = readings ? (side ? 0 : p.maxH) : stageHeight(want, side ? Infinity : p.maxH);
  useEffect(() => {
    if (!moving) return;
    const t = clock.after(() => setMoving(null), D_SMALL + LEAVE_SLACK_MS, 'wg-slide');
    return () => clock.cancel(t);
  }, [moving]);
  // (while cards slide or a finger holds them, the stage clips to the glass: a taller card coming in stands under the groups' row's edge until the glass has grown to it)
  const sliding = !!moving || toward !== 0;
  const see = scrolls && !readings ? seenBody(stageH, bodyAt) : 0;
  const stageStyle: CSSProperties = {
    ...(side ? {} : { maxHeight: p.maxH }), ...(stageH > 0 ? { height: stageH } : {}), ...(see > 0 ? ({ '--wg-see': `${see}px` } as CSSProperties) : {}),
  };
  const slot = (id: CardId, at: 'prev' | 'cur' | 'next') => {
    const place = placeInGroup(id);
    // (while a change slides, only the two cards in it move; a card changing sides out of sight takes its new place at once, never across the sheet)
    const still = moving && at !== 'cur' && id !== moving.out ? ' still' : '';
    return (
      <WidgetCard key={id} id={id} square={square} cls={`slot slot-${at}${at === 'cur' ? ' cur' : still}`}
        count={`${place.at} of ${place.of}`} {...(at === 'cur' ? { eager: true } : { actHidden: true, waiting: true })} />
    );
  };
  // (a card going out that is not beside the new one: it slides out to the far side, then goes)
  const outSide = moving && moving.out !== prev && moving.out !== next && moving.out !== vis ? (moving.in === stepCard(moving.out, -1) || dir < 0 ? 'next' : 'prev') : null;
  const section = sheet.shown ? (
    <section key="foot" ref={box} className={`wg-foot${side ? ' side' : ''}${opening ? ' opening' : ''}${sheet.leaving ? ' leaving' : ''}`} aria-label="Cards"
      style={side ? { width: sp.w, maxHeight: sp.h } : { left: p.x, width: p.w, bottom: p.bottom }}>
      {side ? null : <GrabBar />}
      {/* Cards or Readings, the two words over the sheet (ReadingsUi.tsx); the Readings section is browse only here, two tiles to the card's width */}
      <div className="wg-gh wg-fh"><SectionWords value={readings ? 'readings' : 'cards'} onPick={setSection} /></div>
      <div ref={stage} className={`wg-stage${scrolls ? ' scrolls' : ''}${sliding ? ' sliding' : ''}`} style={stageStyle}>
        {readings ? <ReadingsList phone /> : (
          <>
            {slot(prev, 'prev')}{slot(vis, 'cur')}{slot(next, 'next')}
            {moving && outSide ? (
              <WidgetCard key={moving.out} id={moving.out} square={square} cls={`out slot-${outSide}`} count={`${placeInGroup(moving.out).at} of ${placeInGroup(moving.out).of}`} actHidden waiting />
            ) : null}
          </>
        )}
      </div>
      {/* (the groups' row eases away under the readings and back, never popping: widgets.css .wg-groups[data-off]) */}
      <div className="wg-groups" data-off={readings || undefined} aria-hidden={readings || undefined} inert={readings || undefined}>
        <div className="wg-groups-in"><GroupTabs value={group} onPick={pickGroup} /></div>
      </div>
    </section>
  ) : null;
  // (on its side: the left column's room, the card centred in it top to bottom, as the talk's one column centres its card)
  // Upright it is a phone sheet as every menu is (owner, 1 Dec: "the menus are unified so they should act the same including the cards"): it stands in the sheets' one clip, so rising,
  // leaving or pulled down it tucks behind the dock and the timeline and is never drawn under them (shell/SheetClip.tsx), over the menus' clear scrim, so a press on the figure
  // shuts it and does nothing else, as it does for a menu (surface/Menu.tsx); its rise and leave are the menus' own (widgets.css, menu-motion.css mn-sheet-in and mn-sheet-out).
  if (side) return <div className="wg-side" style={{ left: sp.x, top: sp.y, width: sp.w, height: sp.h }}>{section}</div>;
  return section ? <SheetClip id="cards"><div className={`um-scrim wg-scrim${sheet.leaving ? ' out' : ''}`} onPointerDown={close} />{section}</SheetClip> : null;
}

/** The widget cards' screen part (read in once the gallery is first opened or a card is pinned: WidgetsLayer.tsx). `away`: a talk is on. */
export function WidgetsUi({ thumb, away }: { thumb: boolean; away: boolean }): ReactNode {
  const device = useUi((s) => s.device);
  return pinsHere(device) && !thumb ? <MacWidgets away={away} /> : <FootWidgets thumb={thumb} away={away} />;
}
