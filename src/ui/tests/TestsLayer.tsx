// The Tests card (dock.js "Instruments card"): a card on the right of a wide screen, a sheet over the foot of a phone or an upright iPad, with a row of tabs (Pressure, IR,
// Doppler, Endoscopy, Ascites, Kidney, FibroScan, Readouts, Graft, Trials). Always in the page and fading; the instrument on show is remembered on the device.
// The Tests button, the I key and the search commands open it through the shell's `tests` feature.
import { SheetClip } from '../shell/SheetClip.tsx';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { PanelHead } from '../surface/PanelHead.tsx';
import type { TabItem } from '../surface/Tabs.tsx';
import { flushSync } from 'react-dom';
import './tests.css';
import './dock/dock-side.generated.css';
import { useUi } from '../ui-store.ts';
import { layoutOf, cardScale } from '../layout/card-rules.ts';
import { useTests, clearTestsFocus, takeTestsFocus } from './store.ts';
import { PaneHost } from './Cv.tsx';
import { PANE_ORDER, shortName, tinyName, PANES, type PaneId } from './panes.ts';
import { tabsNow, useTabs } from './pane-shown.ts';
import { useGraftShown } from '../graft/shown.ts';
import { sideVars, sidewaysWidth, HEAD_H, PEEK_H } from './place.ts';
import { fitPlace, fillsRoom, AROUND } from './pane-need.ts';
import { setTestsPlace } from './room.ts';
import { publishPanel } from '../surface/room.ts';
import { useColumnStep } from '../surface/wire.ts';
import { steppedPlace } from '../surface/panel-place.ts';
import { TAB_ICONS } from './kit/dock-words.js';
import { CompareLine } from './CompareLine.tsx';
import { ReadoutsPane } from './ReadoutsPane.tsx';
import { startFeed } from './feed.ts';
import { watchInflow } from '../graft/was.ts';
import { notYet } from '../shell/words.ts';
import { useScrollEdges } from '../surface/scroll-edges.ts';
import { useSurfaceMode } from '../surface/mode.ts';
import { leaveMs } from '../surface/motion.ts';
import { usePresence } from '../surface/presence.ts';
import { Standing } from '../live/standing.ts';
import { need, needAll, LOADERS } from './dock/lazy.ts';
import { usePaneSwap } from './dock/swap.ts';
import { attachTabSwipe, type TabSwipeApi } from '../surface/tab-swipe.ts';
import { swipeOn } from './store.ts';
import { attachDivider, removeGuide, RATIO_MIN, RATIO_MAX } from './dock/resize.ts';
import { attachSheetPull, easeBack } from '../surface/sheet-pull.ts';
import { grabStep, oneStop, type Detent } from '../surface/sheet-stops.ts';
import { SheetGrab } from '../surface/parts.tsx';
import { PANEL_ROLE } from '../surface/kinds.ts';
import { glideFigures } from './dock/figure-glide.ts';
import { publishSideWidth } from './dock/app-classes.ts';
import { useTestsStatus } from './dock/status.ts';
import { runSegGlide } from '../treat/seg-glide.ts';
import { handOver } from './kit/hand-over.js';
import { D_FLIP, EASE_IN } from '../motion.ts';
import { topBarH } from '../shell/room.ts';
import { useCaseBarUp } from '../case/room.ts';
import { lazyRetry } from '../../boot/lazy-retry.ts';
import { LazyBoundary } from '../shell/LazyBoundary.tsx';
import { observeThenFit } from '../layout/fit-later.ts';
import { Fade, fadeAttrs } from '../fade.tsx';
import { SrHeading, LEVEL } from '../a11y/headings.tsx';

// each instrument is its own file in its own folder (a thread works in one folder; the stubs say "not ready yet" until the instrument lands)
// (the loaders are dock/lazy.ts's: one import each, so a tab touched, a card opened or an idle moment asks for the code before the pane is wanted)
// (the Pressure tab is Along the circuit alone: the one pane, no switch)
const ProfilePane = lazyRetry(() => import('./profile/ProfilePane.tsx').then((m) => ({ default: m.ProfilePane })));
const IrPane = lazyRetry(() => LOADERS.hvpg().then((m) => ({ default: m.IrPane })));
const DopplerPane = lazyRetry(() => LOADERS.doppler().then((m) => ({ default: m.DopplerPane })));
const EndoPane = lazyRetry(() => LOADERS.endoscopy().then((m) => ({ default: m.EndoPane })));
const FibroPane = lazyRetry(() => LOADERS.fibroscan().then((m) => ({ default: m.FibroPane })));
const AbdomenPane = lazyRetry(() => LOADERS.abdomen().then((m) => ({ default: m.AbdomenPane })));
const KidneyPane = lazyRetry(() => LOADERS.kidney().then((m) => ({ default: m.KidneyPane })));
const GraftPane = lazyRetry(() => LOADERS.graft().then((m) => ({ default: m.GraftPane })));
const TrialsPane = lazyRetry(() => LOADERS.trials().then((m) => ({ default: m.TrialsPane })));

/** The store's sheet sizes (0 Half, 1 Full, 2 Peek) and the one detent model's names. */
const DETENT_OF: readonly Detent[] = ['half', 'full', 'peek'];
const SIZE_OF: Record<Detent, 0 | 1 | 2> = { half: 0, full: 1, peek: 2 };

/** The panes built so far; a tab whose pane is not here yet says so in a line (never a dead tab). */
// (noteAside: the sheet cannot hold the pane's optional note under its chart, so leave it out; tight: its rows stand at the tap size first, pane-need.ts)
// (side: a phone on its side, where the pane stands in its two columns, pane-need.ts sideFit; sideBelly: Ascites' belly there)
export interface PaneProps {
  narrow: boolean; noteAside?: boolean; tight?: boolean; side?: boolean; sideBelly?: number;
  /** the card has room over the pane's least (a sheet at Full, a side card): the pane's top instrument grows into it (pane-need.ts fillsRoom) */ fill?: boolean;
  /** a plot's height and a square's (dock-vars.js) */ plot: number; square: number;
  /** the room a sheet leaves the pane's body, where the sheet is short (the IR pane's TIPS chart gives way to it); unset where the card holds it */ room?: number;
}
const BUILT: Partial<Record<PaneId, (p: PaneProps) => ReactNode>> = {
  trials: () => <LazyBoundary><TrialsPane /></LazyBoundary>,
  readouts: (p) => <ReadoutsPane narrow={p.narrow} />,
  abdomen: (p) => <LazyBoundary height={p.plot}><AbdomenPane square={p.square} noteAside={p.noteAside} tight={p.tight} side={p.side} sideBelly={p.sideBelly} fill={p.fill} /></LazyBoundary>,
  profile: (p) => <LazyBoundary height={p.plot}><ProfilePane {...p} /></LazyBoundary>,
  hvpg: (p) => <LazyBoundary height={p.plot}><IrPane {...p} /></LazyBoundary>,
  doppler: (p) => <LazyBoundary height={p.plot}><DopplerPane {...p} /></LazyBoundary>,
  endoscopy: (p) => <LazyBoundary height={p.plot}><EndoPane {...p} /></LazyBoundary>,
  fibroscan: (p) => <LazyBoundary height={p.plot}><FibroPane {...p} /></LazyBoundary>,
  kidney: (p) => <LazyBoundary height={p.plot}><KidneyPane side={p.side} tight={p.tight} noteAside={p.noteAside} /></LazyBoundary>,
  graft: (p) => <LazyBoundary height={p.plot}><GraftPane side={p.side} noteAside={p.noteAside} /></LazyBoundary>,
};

/** One pane of the card. A pane that is going out stays where it stood (the same element, so what it holds is not built again) and fades over the new one, already drawn beneath it
 *  (dock.js paneOut: D_FLIP, EASE_IN, forwards), then goes. */
function Pane({ id, cls, leaver, done, children }: { id: PaneId; cls: string; leaver?: number; done(k: number): void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useScrollEdges(ref, leaver == null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (leaver == null || !el) return;
    if (typeof el.animate !== 'function') { done(leaver); return; }
    const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { id: 'pane-out', duration: D_FLIP, easing: EASE_IN, fill: 'forwards' });
    const fin = () => done(leaver);
    a.finished.then(fin, fin);
    return () => a.cancel();
  }, [leaver, done]);
  // (the pane is the tab panel; its name is also an h3 for a reader)
  const kids = <><SrHeading level={LEVEL.section}>{PANES[id].name}</SrHeading>{children}</>;
  // lint-ok long-line: the pane's one element, as it stood
  return <section ref={ref} className={`dock-pane ${cls}`} data-pane={id} id={leaver == null ? `pane-${id}` : undefined} role={leaver == null ? 'tabpanel' : undefined} aria-label={PANES[id].name} aria-hidden={leaver == null ? undefined : true}>{kids}</section>;
}

/** `away`: a talk is on. The layer stays mounted (leaving a talk used to mount this whole dock in the one commit that also unmounts the deck's UI: a 50 ms+ stall every time), but hidden, and it keeps no room. */
export function TestsLayer({ away = false }: { away?: boolean }) {
  const open = useTests((s) => s.open), pane = useTests((s) => s.pane), second = useTests((s) => s.second), picking = useTests((s) => s.picking), tstate = useTests((s) => s.state);
  const widthPx = useTests((s) => s.widthPx), heightRatio = useTests((s) => s.heightRatio), sheetSize = useTests((s) => s.sheetSize);
  const show = useTests((s) => s.show), close = useTests((s) => s.close);
  const vp = useUi((s) => s.vp), device = useUi((s) => s.device);
  // (a sheet exactly when every surface is one: surface/mode.ts)
  const thumb = useSurfaceMode() === 'sheet';
  const focus = tstate === 'focus';
  // (what is in the card stays until the card has gone, as in Settings and Treat: it was taken out at the press, and an empty card faded; owner, 25 Dec, motion review fault 2)
  const here = usePresence(open, leaveMs('panel', useSurfaceMode())).shown;
  // (a playing case's bar raises the foot a sheet rests on: case/room.ts)
  const caseUp = useCaseBarUp();
  // (the open pane's least content: Half grows to hold it, and the pane's optional note steps aside
  //  where even that cannot, pane-need.ts; judged against the sheet as the screen gives it, then placed again)
  const organ = useTests((s) => s.fibro);
  const fitted = useMemo(
    () => fitPlace(vp, device, { widthPx, heightRatio, sheetSize, focus }, pane, organ),
    [vp, device, widthPx, heightRatio, sheetSize, focus, caseUp, pane, organ],
  );
  // (in the right column the card stands left of every panel opened before it, one gap apart, and glides there by its own transform: surface/wire.ts useColumnStep)
  const step = useColumnStep('tests');
  const place = useMemo(() => steppedPlace(fitted.place, step), [fitted.place, step]);
  const { noteAside, tight, scrollMin } = fitted, twoCol = !!fitted.side, sideBelly = fitted.belly;
  const narrow = place.rect.w < 470;
  const layout = layoutOf(vp.w, vp.h);
  const roles = cardScale({ vw: vp.w, vh: vp.h, layout, part: 'data' });
  const side = place.kind === 'side';

  // the body's own size, kept by an observer (the plots follow it, dock.js sizeObserver; it is never read in a frame)
  const bodyRef = useRef<HTMLDivElement>(null), cardRef = useRef<HTMLElement>(null), posRef = useRef<HTMLDivElement>(null), dividerRef = useRef<HTMLDivElement>(null);
  const [bodyH, setBodyH] = useState<number | null>(null);
  const bodyW = useRef(0);
  const peeking = sheetSize === 2 && place.kind === 'sheet', peekRef = useRef(false);
  peekRef.current = peeking;
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el || typeof ResizeObserver !== 'function') return;
    return observeThenFit([el], () => { const r = el.getBoundingClientRect(); bodyW.current = r.width; const h = Math.round(r.height); if (h && !peekRef.current) setBodyH((o) => (o === h ? o : h)); });   // (after the observer's delivery: what it sets changes the size of a box above it)
  }, []);
  const bodyNow = bodyH ?? Math.max(0, place.rect.h - HEAD_H);

  // two instruments at once where there is room for both (canSplit: the side card is one short height, so two never share it there; a card 1000 px wide or more, or in focus, may)
  const canSplit = focus || (side ? place.maxH >= 620 && bodyNow >= 600 : place.rect.w >= 1000);
  const split = !!second && canSplit;
  const vars = side ? sideVars(place.rect.w, bodyNow, split ? 2 : 1) : place.vars;

  // the model's samples are kept from the first frame, open or not (the Chart's record and the Doppler's trace start with the first frame)
  useEffect(() => { startFeed(); watchInflow(); }, []);
  // every segmented control and tab row has one gliding piece (seg-glide.js)
  useEffect(() => runSegGlide(), []);
  // the instruments that load after the first paint come in when the card opens, and when the app is idle (load(), main.js lazy())
  useEffect(() => { if (open) needAll(); }, [open]);   // (when the app is idle the preload ladder reads them in, one a slot: boot/warm.ts)
  // (the Tests button and the instrument buttons are wired by the slot that loads this chunk, ui/tests/TestsSlot.tsx, so a tap before it is in still opens the card)
  // a card that was pulled shut (surface/sheet-pull.ts) closed without a leave of its own: opening again takes the mark off, so the next close is the usual one
  useEffect(() => { if (open) posRef.current?.removeAttribute('data-swiped'); }, [open]);
  // the figure keeps the room the card leaves
  useEffect(() => {
    const up = open && !away;
    setTestsPlace(up ? place : null);
    // (its box in the one room channel: the figure's room, the names' walls and the zoom pill's reach read it, surface/room.ts)
    publishPanel('tests', up ? { rect: place.rect, side: place.kind === 'side' ? 'right' : 'foot', fills: place.focus } : null);
    return () => { setTestsPlace(null); publishPanel('tests', null); };
  }, [open, away, place]);
  // a sideways phone's play bar ends at the card (putWidth: --side-ws-w on .app)
  useEffect(() => {
    const app = document.getElementById('app');
    publishSideWidth(app, open && !away && side ? place.rect.w : null);
    return () => publishSideWidth(app, null);
  }, [open, away, side, place.rect.w]);
  // a turn of the device hands the card from its side layout to its sheet or back: every scroller goes back to its top (hand-over.js, F35)
  const placed = useRef<{ mode?: string }>({});
  useEffect(() => {
    const body = bodyRef.current;
    handOver(placed.current, side ? 'side' : 'sheet', [body, ...(body ? Array.from(body.querySelectorAll('.dock-pane, .instrument-view')) : [])]);
  }, [side]);

  // the tab row never scrolls: a wide card shows the full names, a narrower one the short names, the tightest only the open tab's name (dock.js fitTabs). The one
  // panel head measures it and steps the names (surface/tab-fit.ts tabRow); in a tight row the tabs slide from where they stood (surface/Tabs.tsx).
  const tab = pane;
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Tests opened from the keyboard or a screen reader: focus goes to the active instrument's tab, so Left and Right switch instruments at once
  // (tests/store.ts; a slide that opens the card, a tap and the mouse never ask). The card stays non-modal. Where the tab is not in yet the ask waits for the next change.
  useLayoutEffect(() => {
    if (!open) { clearTestsFocus(); return; }
    if (away) return;
    const tabEl = cardRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (tabEl && takeTestsFocus()) tabEl.focus({ preventScroll: true });
  }, [open, away, pane]);

  // Tests left by the close button, Esc or the Tests button with focus inside: focus goes back to the Tests button (dock.js close)
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open && cardRef.current?.contains(document.activeElement)) document.getElementById('tabInstruments')?.focus();
    wasOpen.current = open;
  }, [open]);

  // a tab chosen (a tap, or the arrow keys, Home and End: the one tab strip's, surface/Tabs.tsx; only the open tab is in the tab order)
  const onTab = (id: PaneId) => { if (live.current.sheetSize === 2) onGrab(); if (useTests.getState().picking && id !== tabRef.current) useTests.getState().pickSecond(id); else show(id); };
  // Esc inside the card: ends a pick, takes a focused instrument back to open, else closes it (workspace keydown)
  const onCardKey = (e: KeyboardEvent<HTMLElement>) => { if (e.key !== 'Escape') return; useTests.getState().back(); e.stopPropagation(); };

  // ── a tab changes: the pane is built first, hidden, and swaps in while the old one fades out (dock/swap.ts); a swipe pages with the finger (the one tab swipe, surface/tab-swipe.ts) ──
  const vpRef = useRef(vp);
  vpRef.current = vp;
  const deviceRef = useRef(device);
  deviceRef.current = device;
  const live = useRef({ open, picking, swiping: false, thumb, focus, second: split ? second : null, pane, side, stops: place.stops, h: place.rect.h, sheetSize, fixed: side && device !== 'phone-landscape', split, widthPx, heightRatio, w: place.rect.w, kind: place.kind });
  live.current = { ...live.current, open, picking, thumb, focus, second: split ? second : null, pane, side, stops: place.stops, h: place.rect.h, sheetSize, fixed: side && device !== 'phone-landscape', split, widthPx, heightRatio, w: place.rect.w, kind: place.kind };
  const canStage = useCallback(() => { const g = live.current; return g.open && !g.picking && !g.swiping; }, []);
  const swap = usePaneSwap(open, pane, split ? second : null, canStage);
  const swapRef = useRef(swap);
  swapRef.current = swap;
  const [peer, setPeer] = useState<PaneId | null>(null);
  useEffect(() => { if (peer && peer === swap.shown) setPeer(null); }, [peer, swap.shown]);
  useEffect(() => { if (!open) { setPeer(null); live.current.swiping = false; } }, [open]);
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    // (nothing in the card scrolls sideways, so a sideways drag from a table or a row of chips is always the swipe: scrollers false; the body's width is its observer's)
    const api: TabSwipeApi<PaneId> = {
      tag: 'tests-swipe', scrollers: false,
      enabled: () => swipeOn(live.current),
      tabs: tabsNow,
      open: () => live.current.pane,
      ready: (id) => !need(id),
      width: () => bodyW.current,
      // (the neighbour is built beside the open pane in this same task, so the finger finds it)
      peer: (id) => { flushSync(() => setPeer(id)); return id ? body.querySelector<HTMLElement>(`.dock-pane[data-pane="${id}"]`) : null; },
      active: () => body.querySelector<HTMLElement>('.dock-pane.active:not(.staging)'),
      begin: () => { live.current.swiping = true; swapRef.current.cancelStage(); },
      finish: () => { live.current.swiping = false; },
      land: (id) => flushSync(() => { swapRef.current.swipedTo(id); useTests.getState().show(id); }),
    };
    return attachTabSwipe(body, api);
  }, []);
  // the sheet's pull (Peek, Half, Full, closed: the one pull of every phone panel, surface/sheet-pull.ts) and its grab bar; the store keeps the stop as 0 Half, 1 Full, 2 Peek
  useEffect(() => {
    const card = cardRef.current, pos = posRef.current;
    if (!card || !pos) return;
    return attachSheetPull(card, pos, {
      tag: 'tests-pull',
      enabled: () => { const g = live.current; return g.thumb && g.open && !g.focus && g.kind === 'sheet' && !!g.stops; },
      heights: () => { const g = live.current, st = g.stops ?? [g.h, g.h]; return { h0: g.h, half: st[0], full: st[1], peek: PEEK_H, at: DETENT_OF[g.sheetSize] }; },
      // (the pictures in the card ease to the new size on the card's own settle: figure-glide.ts)
      setSize: (to, curve) => { glideFigures(cardRef.current, () => flushSync(() => useTests.getState().setSheetSize(SIZE_OF[to])), { curve }); },
      close: () => flushSync(() => useTests.getState().close()),
    });
  }, []);
  const onGrab = () => {
    const g = live.current, pos = posRef.current;
    if (!g.thumb || !g.open || g.kind !== 'sheet' || !g.stops || !pos) return;
    // (Half to Full and back; from Peek the grab bar brings it up to Half: surface/sheet-stops.ts grabStep)
    const n = SIZE_OF[grabStep(DETENT_OF[g.sheetSize], { half: g.stops[0], full: g.stops[1] })] as 0 | 1, h0 = g.h;
    glideFigures(cardRef.current, () => flushSync(() => useTests.getState().setSheetSize(n)));
    easeBack(pos, g.stops[n] - h0, 'tests-pull');
  };
  // the divider: the card's width on a sideways phone, its height on a sheet that is not over the thumb dock
  useEffect(() => {
    const d = dividerRef.current;
    if (!d) return;
    const off = attachDivider(d, {
      side: () => live.current.side, fixed: () => live.current.fixed,
      card: () => { const r = cardRef.current?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: 0, y: 0, w: 0, h: 0 }; },
      stage: () => { const app = document.getElementById('app'), v = app ? parseFloat(getComputedStyle(app).getPropertyValue('--vdock-h')) || 0 : 0; return { W: innerWidth, H: innerHeight, sheetMax: innerHeight - (vpRef.current.safe.top + topBarH(vpRef.current, deviceRef.current)) - v - 40 }; },
      widthPx: () => live.current.widthPx, heightRatio: () => live.current.heightRatio,
      set: (o) => glideFigures(cardRef.current, () => flushSync(() => useTests.getState().setSize(o))),
    });
    return () => { off(); removeGuide(); };
  }, []);

  // ── what is in the body: the pane on show, a second instrument, a pane being built, the swipe's neighbour, and panes fading out, each in the dock's fixed order ──
  const status = useTestsStatus();
  const tabs = useTabs(), graft = useGraftShown();
  useLayoutEffect(() => { if (!graft) useTests.getState().leave('graft'); }, [graft]);   // (its patient has gone, or the switch: the first tab takes its place)
  const slots: { id: PaneId; cls: string; leaver?: number }[] = [];
  const add = (id: PaneId, cls: string, leaver?: number) => { if (!slots.some((s) => s.id === id)) slots.push({ id, cls, leaver }); };
  add(swap.shown, `active${swap.landed === swap.shown ? ' landed' : ''}`);
  if (here) {
    if (split && second) add(second, 'active');
    if (swap.staged) add(swap.staged, 'active staging');
    if (peer) add(peer, 'swipe-peer');
    for (const l of swap.leaving) add(l.id, 'pane-out', l.key);
  }
  slots.sort((a, b) => PANE_ORDER.indexOf(a.id) - PANE_ORDER.indexOf(b.id));
  // (a sheet's room for the pane's body, its head and padding off: Peek shows no body, and the side card's room is the screen's, so neither asks the chart to give way)
  const room = place.kind === 'sheet' && !twoCol && sheetSize !== 2 ? Math.floor(place.rect.h - HEAD_H - AROUND.pad) : undefined;
  const render = (id: PaneId) => {
    const body = BUILT[id];
    // (no element between the pane and its view: the child rules, .dock-pane > .instrument-view, reach it; the provider says this is the dock, where the stylesheet sizes every box)
    if (!body) return <p className="t-note t-pane">{notYet(PANES[id].name)}</p>;
    const fill = fillsRoom(place.kind, sheetSize);
    return <PaneHost.Provider value="dock">{body({ narrow, plot: vars.plot, square: vars.square, noteAside, tight, side: twoCol, sideBelly, fill,
      ...(room !== undefined ? { room } : {}) })}</PaneHost.Provider>;
  };

  const style = {
    width: place.rect.w, height: place.rect.h, transform: `translate(${Math.round(place.rect.x)}px, ${Math.round(place.rect.y)}px)`,
    ['--t-sm' as string]: `${Math.max(12, Math.round(roles.lab))}px`, ['--t-plot' as string]: `${vars.plot}px`, ['--t-square' as string]: `${vars.square}px`,
    // (a pane whose least does not fit the sheet keeps its least and scrolls in the card: base-overrides.css, pane-need.ts)
    ...(scrollMin ? { ['--pane-min' as string]: `${scrollMin}px` } : null),
  } as CSSProperties;
  // the sizes the dock hands its panes (dock.js sizeObserver: --plot-h, --square-size on the workspace)
  const card = { ['--plot-h' as string]: `${vars.plot}px`, ['--square-size' as string]: `${vars.square}px`, ['--instrument-w' as string]: `${place.rect.w}px` } as CSSProperties;
  const slotOf = (id: PaneId) => (split && second === id ? 2 : 1);
  const tabItems: TabItem[] = tabs.map((id) => {
    const on = tab === id || (split && second === id);
    const icon = (TAB_ICONS as Record<string, string>)[id]!;
    return { id, label: shortName(id), short: tinyName(id), icon, title: PANES[id].name, selected: on, slot: on && split && second ? String(slotOf(id)) : '', controls: `pane-${id}` };
  });
  const dividerNow = side ? Math.round((place.rect.w / Math.max(1, vp.w)) * 100) : Math.round(((heightRatio ?? place.rect.h / Math.max(1, vp.h))) * 100);
  // (the divider's range, in the same per cent of the screen as its value (07 interactions I-31): sideways the card's width from sidewaysWidth's least to its most, upright the sheet's share)
  const dividerMin = side ? Math.round((sidewaysWidth(vp.w, 0) / Math.max(1, vp.w)) * 100) : Math.round(RATIO_MIN * 100);
  const dividerMax = side ? Math.round((sidewaysWidth(vp.w, Number.POSITIVE_INFINITY) / Math.max(1, vp.w)) * 100) : Math.round(RATIO_MAX * 100);
  return (
    <SheetClip id="tests"><div ref={posRef} className="t-pos" data-open={open} data-cold={open && swap.cold ? "true" : undefined} data-live={open} data-narrow={narrow} data-kind={place.kind} data-thumb={thumb} data-device={device} data-away={away || undefined} style={style}>
      <section ref={cardRef} data-glass className={`t-card dock instrument-workspace float-ui stage-blocker${side ? ' side' : ''}${picking ? ' picking' : ''}${place.kind === 'sheet' && sheetSize === 0 ? ' sheet-half' : ''}`} id="dock" role={PANEL_ROLE} aria-label="Tests" data-state={tstate} data-peek={peeking || undefined} data-safe={side ? 'right' : 'bottom'} inert={!open} style={card} onKeyDown={onCardKey}>
        <SheetGrab className="sheet-grab" label="Resize the Tests card" onGrab={onGrab} one={place.kind === 'sheet' && !!place.stops && oneStop({ half: place.stops[0], full: place.stops[1] })} />
        <div ref={dividerRef} className="workspace-divider" role="separator" tabIndex={0} aria-label="Instruments size" aria-orientation={side ? 'vertical' : 'horizontal'}
          aria-valuemin={dividerMin} aria-valuemax={dividerMax} aria-valuenow={dividerNow} {...fadeAttrs(!(tstate !== 'open' || (side && device !== 'phone-landscape')))}><span /></div>
        <PanelHead className="dock-head" titleClass="dock-title" title="Tests" yieldTitle
          meta={{ text: status.text, className: 'workspace-live', state: status.state, live: 'off' }}
          tabs={{ variant: 'icon', className: 'ws-tabs', label: 'Tests', items: tabItems, value: tab, onPick: (id) => onTab(id as PaneId), onWarm: (id) => { need(id as PaneId); } }}
          closeLabel="Close Tests" closeClass="workspace-close" onClose={close} />
        <Fade as="div" axis="y" className="instr-hint" on={picking}>Pick a second instrument to show beside <b>{PANES[pane].name}</b>.</Fade>
        <CompareLine active={open} />
        <div ref={bodyRef} className={`dock-body${split ? ' split stack' : ''}`}>
          <Standing.Provider value={open}>{slots.map((s) => <Pane key={s.id} id={s.id} cls={s.cls} leaver={s.leaver} done={swap.left}>{here ? render(s.id) : null}</Pane>)}</Standing.Provider>
        </div>
      </section>
    </div></SheetClip>
  );
}
