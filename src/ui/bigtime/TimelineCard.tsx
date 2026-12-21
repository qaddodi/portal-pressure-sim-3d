// The Chart's card (docs/approved/timeline-chart.md, chart-home.md): the chart and its strip on the left, the side column beside it holds Story (History's list) and What to graph.
// On a phone the chart is on top with Story | What to graph under it. Its buttons follow the placement rules (docs/approved/buttons.md): Undo, Redo and the X in the head,
// Play the case as the one primary at the foot.
// The chart is one frame (frame.ts) drawn by the chart GPU; this file is the card around it and the pointer: hover or drag moves the crosshair, the wheel or a pinch zooms, two fingers or a sideways
// scroll pan, a double-tap or double-click zooms in 4x, a tap on a bedside visit opens it, the keys pan and zoom, the strip under the chart moves the window, and the header's presets and Now
// jump (Header.tsx); the window follows the live edge only while it ends there (follow.ts).
import { Fade, fadeAttrs } from '../fade.tsx';
import { holdTraces, latest, useEngine } from '../../engine/index.ts';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { clock, type TimerId } from '../../clock/frame.ts';
import { Chart, type ChartCtx } from '../charts/Chart.tsx';
import { readBox } from '../layout-snap.ts';
import { useShell } from '../shell/store.ts';
import { useSurfaceMode } from '../surface/mode.ts';
import { CloseX } from '../surface/parts.tsx';
import { Button } from '../surface/Button.tsx';
import { useTimeline } from '../timeline/store.ts';
import { Seg, type SegOption } from '../surface/Seg.tsx';
import { useUi } from '../ui-store.ts';
import { Chooser } from './Chooser.tsx';
import { PlayCase, Story, UndoRedo, storyEmpty } from './Story.tsx';
import { chartCompact } from './compact.ts';
import { sideFolded, sideOpensItself } from './side.ts';
import { baseName } from './data.ts';
import { bigFrame, leadOf, stripFrame, type BigIn, type Geo } from './frame.ts';
import { FIGURE_BEHIND_PHONE_MS, LIVE_FAST_MS, LIVE_PHONE_MS, laneKey, liveEvery, liveWin } from './view.ts';
import { MEASURES } from './measures.ts';
import { markHidden, slid, useBig, zoomed, type Panel } from './store.ts';
import { useBigData } from './use-data.ts';
import { chartRecord } from '../record/index.ts';
import { useBox } from './use-box.ts';
import { useGlide } from './use-glide.ts';
import { ChartHead } from './Header.tsx';
import { ChartEmpty } from './Empty.tsx';
import { useFollowLive } from './follow.ts';
import { LINEAR, floorAt, followTol, panPaced, toHeadPaced, zoomPaced } from './moves.ts';
import { ENDS_AT_NOW, MIN_WIN, SEC, atHead, keyMove, presetView, presetWindow, visitAt, visitWindow, type Preset, type PresetView, type Win } from './presets.ts';
import { BT } from './words.ts';
import { tapSlop, TAP_MAX_MS, DOUBLE_TAP_MS, DOUBLE_TAP_PX, gripReach, useScrub, pinchStep, isFinger, DOUBLE_CLICK_MS, type TrackKey } from '../surface/gesture.ts';
const PANES: readonly SegOption<Panel>[] = [{ value: 'story', label: BT.story }, { value: 'graph', label: BT.graph }];
/** a phone's pages (owner, 3 Dec, S1 option A): the Chart, the Story and What to graph each take the whole sheet */
type Page = 'chart' | Panel;
const PAGES: readonly SegOption<Page>[] = [{ value: 'chart', label: BT.title }, ...PANES];
type Grab = { mode: 'l' | 'r' | 'move'; off: number; w: number };

export function TimelineCard() {
  const data = useBigData(true);
  const on = useBig((s) => s.on), hidden = useBig((s) => s.hidden), cleared = useBig((s) => s.cleared), shownMarks = useBig((s) => s.shown);
  const win = useBig((s) => s.win), cursor = useBig((s) => s.cursor), pin = useBig((s) => s.pin);
  const panel = useBig((s) => s.panel), side = useBig((s) => s.side), mean = useBig((s) => s.mean), set = useBig.getState().set;
  const vp = useUi((s) => s.vp), thumb = useSurfaceMode() === 'sheet', compact = chartCompact(vp, thumb);
  const full = data.full;
  // The side column on a desktop (B2, owner's pick A, 11 Dec): folded away while nothing has happened and no one asked for it, so the chart takes the whole card; it opens by itself with
  // the first thing recorded, or on a tap of Story or What to graph, and then stays open (`side`). A phone has pages, never a column.
  useTimeline((s) => s.rev);
  const quiet = storyEmpty(), folded = sideFolded(compact, side, quiet);
  useEffect(() => { if (sideOpensItself(compact, side, quiet)) set({ side: true }); }, [compact, quiet, side, set]);
  const [drag, setDrag] = useState(false), [fresh, setFresh] = useState(false), [open, setOpen] = useState<string | null>(null);
  // (a phone's page: the chart first, as the mock; the Story and What to graph are the pane the side column shows beside the chart on a wider card)
  const [page, setPage] = useState<Page>('chart');
  const plot = useBox<HTMLDivElement>(), stripBox = useBox<HTMLDivElement>();
  const preset = useBig((s) => s.preset);
  const target = useMemo<[number, number]>(() => (win ? slid(win, full) : [full[0], full[1]]), [win, full]);
  // a window the learner sets by a word eases; one a hand is dragging, or the whole run as it grows, or one that runs with the live edge, is set at once
  const following = useFollowLive(plot.w, drag, full);
  const [w0, w1] = useGlide(target, drag || (following && !!win) || (win == null && !fresh));

  const snapFor = useRef<TimerId | null>(null);
  const snapSoon = () => { setDrag(true); clock.cancel(snapFor.current); snapFor.current = clock.after(() => setDrag(false), 160, 'bigtime-snap'); };
  // a window set by a word (a preset, Now, a visit) eases; `p` is the preset it is, or null
  const eased = (w: readonly [number, number] | null, p: Preset | null = null) => {
    clock.cancel(snapFor.current); setDrag(false); setFresh(true);
    clock.after(() => setFresh(false), 420, 'bigtime-fresh');
    set({ win: w, preset: p });
  };
  // a window a hand set is no preset
  const hand = (w: readonly [number, number]) => set({ win: w, preset: null });

  const view = (pinned: number | null = null): PresetView => presetView(full, chartRecord.head(), pinned);
  const running = useEngine((s) => { void s.frames; return !!latest.frame?.running; });
  const atNow = !win || (preset != null && ENDS_AT_NOW.has(preset)) || atHead([w0, w1], chartRecord.head(), followTol(w1 - w0, plot.w || 800));
  const applyPreset = (p: Preset) => { const w = presetWindow(p, view(useBig.getState().pin)); eased(w ? slid(w, full) : null, p); };
  // a preset asked for from outside (openChart) is turned into its window as soon as the record can say it
  const hasSpan = chartRecord.span() != null;
  useEffect(() => {
    if (preset && preset !== 'all' && !win) { const w = presetWindow(preset, view(useBig.getState().pin)); if (w) set({ win: slid(w, full) }); }
  }, [preset, win, hasSpan]);
  const goNow = () => { const h = chartRecord.head(); if (win && h != null) eased(toHeadPaced(win, h, axis(), full), useBig.getState().preset); };

  const geo = useRef<Geo | null>(null);
  // the plot's own left room as the last frame laid it (it follows the words' size); before the first frame, by width
  const leadNow = () => (geo.current ? { L: geo.current.L, R: geo.current.R } : leadOf(plot.w || 800));
  const shown = cursor ?? pin;
  const ids = MEASURES.filter((m) => on[m.id] && data.series[m.id]).map((m) => m.id);
  // no line chosen: the plot, the strip, the scales and the reading give way to the words (Empty.tsx)
  const none = !data.empty && ids.length === 0;
  // the plot crossfades when its lanes change, and only then (view.ts laneKey)
  const lanes = laneKey(ids, hidden), lastLanes = useRef(lanes), laneGlide = lastLanes.current !== lanes;
  useEffect(() => { lastLanes.current = lanes; });
  const lines = useMemo(() => data.lines.filter((l) => !(l.kind === 'change' && markHidden({ hidden, cleared, shown: shownMarks }, baseName(l.label)))), [data.lines, hidden, cleared, shownMarks]);
  const meds = useMemo(() => data.meds.filter((m) => !markHidden({ hidden, cleared, shown: shownMarks }, m.key)), [data.meds, hidden, cleared, shownMarks]);
  const inp = (h: number): BigIn => ({
    series: data.series, hvpg: data.hvpg, stentDay: data.stentDay, stentAt: data.stentAt, now: data.now, on: ids, lines, meds, full, win: [w0, w1], cursor: shown, open, h, rec: chartRecord, mean,
  });

  // ── the pointer on the chart ──
  const rect = useRef<{ left: number; top: number; w: number } | null>(null);
  const touches = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef<{ d: number; mx: number } | null>(null);
  const tapped = useRef<{ t: number; x: number; y: number } | null>(null), downAt = useRef<{ t: number; x: number; y: number } | null>(null), zoomedAt = useRef(-1e9);
  // a finger's first tap waiting for a possible second (its pin and ease), and a mouse click's window and pin before it (a double-click's zoom starts there)
  const tapLater = useRef<TimerId | null>(null), clicked = useRef<{ t: number; win: Win | null; pin: number | null } | null>(null);
  const tapCancel = () => { clock.cancel(tapLater.current); tapLater.current = null; tapped.current = null; };
  useEffect(() => () => clock.cancel(tapLater.current), []);
  const dayOf = (clientX: number): number => {
    const g = geo.current;
    if (!g) return w1;
    return Math.max(full[0], Math.min(full[1], g.dayAt(clientX - (rect.current?.left ?? 0))));
  };
  // the axis the chart is drawn on (the paced one) and where the pointer is on it: every zoom and pan is made there, so the point under the pointer stays under it
  const axis = () => geo.current?.pace ?? LINEAR;
  const fracOf = (clientX: number): number => {
    const g = geo.current;
    return g ? Math.max(0, Math.min(1, (clientX - (rect.current?.left ?? 0) - g.L) / Math.max(1, g.w - g.L - g.R))) : 0.5;
  };
  // zoom `factor` about the pointer, never narrower than the record holds there
  const zoomBy = (base: Win, factor: number, clientX: number): [number, number] => {
    const at = dayOf(clientX);
    return zoomPaced(base, full, axis(), factor, at, fracOf(clientX), floorAt(chartRecord.visits(), at));
  };
  const measureBox = (el: HTMLElement) => { const b = readBox(el); rect.current = { left: b.left, top: b.top, w: b.width }; };
  // the window now, as the store has it (a hand's moves come faster than the card draws): moves are made from this, never from the drawn one
  const now = (): Win => useBig.getState().win ?? full;
  // a window a hand made: the whole run is "All", anything else is no preset
  const put = (w: readonly [number, number]) => { if (w[1] - w[0] >= full[1] - full[0] - 1e-9) set({ win: null, preset: 'all' }); else hand(w); };
  // a double-tap zooms in 4x at the point; where it cannot zoom in (the window is already as fine as the record is there, or the point is empty) it fits everything recorded instead
  // (a mouse's double-click: its first click pinned a day and may have begun an ease to a visit; the zoom starts from the window and the pin before that click, so nothing jumps, I-12)
  const zoomAt = (clientX: number) => {
    zoomedAt.current = clock.nowReal();
    const u = clicked.current;
    clicked.current = null;
    const before = u && zoomedAt.current - u.t < DOUBLE_CLICK_MS ? u : null;
    if (before) set({ pin: before.pin });
    const b = before ? before.win ?? full : now(), z = zoomBy(b, 4, clientX);
    if (z[1] - z[0] >= (b[1] - b[0]) * 0.999) eased(null, 'all'); else eased(z);
  };
  const onEnter = (e: RPointerEvent<HTMLDivElement>) => measureBox(e.currentTarget);
  const onDown = (e: PointerEvent) => {
    measureBox(e.currentTarget as HTMLElement);
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size === 2) {
      const [a, b] = [...touches.current.values()];
      pinch.current = { d: Math.hypot(a!.x - b!.x, a!.y - b!.y), mx: (a!.x + b!.x) / 2 }; downAt.current = null; tapCancel(); return;
    }
    downAt.current = { t: clock.nowReal(), x: e.clientX, y: e.clientY };
    set({ cursor: dayOf(e.clientX) });
  };
  const onMove = (e: PointerEvent) => {
    if (touches.current.has(e.pointerId)) touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size === 2 && pinch.current) {
      // two fingers: the spread (at any angle: fingers held up and down a phone pinch too) zooms and the midpoint's move pans, about the day that was under the midpoint.
      // The spread is read from a floor and each event's zoom is capped (the gesture table's pinchStep), so one move never zooms 3x (I-13)
      const [a, b] = [...touches.current.values()], d = Math.hypot(a!.x - b!.x, a!.y - b!.y), mx = (a!.x + b!.x) / 2, p = pinch.current;
      snapSoon(); put(zoomPaced(now(), full, axis(), pinchStep(p.d, d), dayOf(p.mx), fracOf(mx), floorAt(chartRecord.visits(), dayOf(p.mx))));
      pinch.current = { d, mx };
      return;
    }
    if (touches.current.has(e.pointerId)) set({ cursor: dayOf(e.clientX) });
  };
  // (a mouse over the plot with nothing pressed reads the day under it)
  const onHover = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; if (!rect.current) measureBox(e.currentTarget as HTMLElement); set({ cursor: dayOf(e.clientX) }); };
  // a let-go (`done`) may be a tap; a cancelled or lost touch (iOS taking the gesture back) only lets go: it never pins, zooms or opens a visit
  const onUp = (e: PointerEvent, done: boolean) => {
    const was = touches.current.size, d0 = downAt.current, t = clock.nowReal();
    touches.current.delete(e.pointerId);
    if (was !== 1) { pinch.current = null; return; }
    downAt.current = null;
    if (!done) { if (e.pointerType !== 'mouse') set({ cursor: null }); return; }
    // a tap: a touch that hardly moved and was short (a drag reads the crosshair and does not pin, zoom or open a visit)
    const isTap = !!d0 && Math.hypot(e.clientX - d0.x, e.clientY - d0.y) < tapSlop(e.pointerType) && t - d0.t < TAP_MAX_MS;
    // a tap on a phone's "+N" tick (in the band of labels) opens that group, a second tap closes it
    const g = geo.current, tapX = e.clientX - (rect.current?.left ?? 0);
    if (g && g.groups.length && e.clientY - (rect.current?.top ?? 0) < g.top) {
      const near = g.groups.reduce<{ key: string; dx: number } | null>((best, m) => { const dx = Math.abs(m.x - tapX); return dx < 22 && (!best || dx < best.dx) ? { key: m.key, dx } : best; }, null);
      if (near) { setOpen(open === near.key ? null : near.key); set({ cursor: null }); return; }
    }
    const d = dayOf(e.clientX), finger = isFinger(e.pointerType);
    // only a tap pins: a drag, or the finger left after a pinch, reads the crosshair and lets go (the code's own rule above, I-12)
    if (!isTap) { set(finger ? { cursor: null } : { cursor: d }); return; }
    // what a tap does: pins the day (a mouse's click on the pinned day lets it go), and on a stretch at the bedside eases to it (unless the window is already about that visit)
    // (a visit thinner than a fingertip on a days window answers about its bead: the frame's own hit room, view.ts beadRoom)
    const lx = e.clientX - (rect.current?.left ?? 0);
    const act = () => {
      const p0 = useBig.getState().pin;
      set(finger ? { pin: d, cursor: null } : { cursor: d, pin: p0 != null && Math.abs(p0 - d) < (w1 - w0) / 80 ? null : d });
      const v = geo.current?.visits.find((g) => lx >= g.x0 && lx <= g.x1)?.visit ?? visitAt(chartRecord.visits(), d);
      if (v && now()[1] - now()[0] > (v.b - v.a) * 1.5) eased(slid(visitWindow(v), full));
    };
    if (finger) {
      // a second tap near the first (a finger or the pencil) zooms in 4x at the point; the first tap's pin and ease wait the double tap's time, so a double tap never pins and eases first
      const p = tapped.current;
      if (p && t - p.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - p.x, e.clientY - p.y) < DOUBLE_TAP_PX) { tapCancel(); set({ cursor: null }); zoomAt(e.clientX); return; }
      tapCancel();
      tapped.current = { t, x: e.clientX, y: e.clientY };
      tapLater.current = clock.after(() => { tapLater.current = null; tapped.current = null; act(); }, DOUBLE_TAP_MS, 'bigtime-tap');
      return;
    }
    // the mouse acts at once (a click is never a pinch); a double-click's zoom then starts from before this click (zoomAt, onDouble)
    clicked.current = { t, win: useBig.getState().win, pin: useBig.getState().pin };
    act();
  };
  const onDouble = (e: React.MouseEvent<HTMLDivElement>) => { if (clock.nowReal() - zoomedAt.current > DOUBLE_CLICK_MS) { if (!rect.current) measureBox(e.currentTarget); zoomAt(e.clientX); } };
  const onLeave = (e: RPointerEvent<HTMLDivElement>) => { if (e.pointerType === 'mouse') set({ cursor: null }); };
  // The wheel and the trackpad: a pinch (Ctrl) or the wheel zooms about the pointer; sideways scroll or Shift with the wheel pans.
  // A native listener, not React's (which is passive and cannot hold back the browser's own sideways swipe).
  const live = useRef({ full, rectW: 600 });
  live.current = { full, rectW: plot.w };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const L = live.current, el = e.currentTarget as HTMLElement, base = useBig.getState().win ?? L.full, k = e.deltaMode === 1 ? 16 : 1;
    if (!rect.current) measureBox(el);
    snapSoon();
    const dx = e.deltaX * k, dy = e.deltaY * k;
    if (e.shiftKey || Math.abs(dx) > Math.abs(dy)) {
      const g = geo.current, px = (Math.abs(dx) > Math.abs(dy) ? dx : dy) / Math.max(1, g ? g.w - g.L - g.R : L.rectW);
      put(panPaced(base, L.full, axis(), px));
      return;
    }
    put(zoomBy(base, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0022)), e.clientX));
  };
  const plotEl = useRef<HTMLDivElement | null>(null), wheelRef = useRef(onWheel);
  wheelRef.current = onWheel;
  const wheelHandler = useCallback((e: WheelEvent) => wheelRef.current(e), []);
  const plotRef = useCallback((el: HTMLDivElement | null) => {
    const was = plotEl.current;
    if (was) was.removeEventListener('wheel', wheelHandler);
    plotEl.current = el;
    if (el) el.addEventListener('wheel', wheelHandler, { passive: false });
    plot.ref(el);
  }, [plot.ref]);
  // The plot is the Day slider: Left and Right move the pinned day (the approved sheet, docs/approved/chart-home.md: "a pin the chart makes (a tap ... an arrow key)"),
  // a fortieth of the window (Shift: a tenth), and the window follows a pin that leaves it. Alt with an arrow pans the window, as the strip's arrows do (07-interactions I-14).
  // + and - zoom, 0 fits, Home and End go to the ends.
  const onKey = (e: globalThis.KeyboardEvent): boolean => {
    const m = keyMove(e.key, e.shiftKey), base = now(), w = base[1] - base[0];
    if (!m) return false;
    e.stopPropagation();
    if (m.kind === 'pan' && !e.altKey) {
      const at = shown ?? w1, step = Math.max(SEC, w / (e.shiftKey ? 10 : 40)), to = Math.max(full[0], Math.min(full[1], at + Math.sign(m.by) * step));
      set({ pin: to, cursor: null });
      if (to < base[0] || to > base[1]) put(slid(to < base[0] ? [to, to + w] : [to - w, to], full));
      return true;
    }
    if (m.kind === 'pan') put(panPaced(base, full, axis(), m.by));
    else if (m.kind === 'zoom') {
      const ax = axis(), mid = shown ?? ax.day((ax.at(base[0]) + ax.at(base[1])) / 2);
      put(zoomPaced(base, full, ax, m.factor, mid, undefined, floorAt(chartRecord.visits(), mid)));
    }
    else if (m.kind === 'now') goNow();
    else if (m.kind === 'fit') eased(null, 'all');
    else eased(slid([full[0], full[0] + w], full));
    return true;
  };
  const plotTrack = useScrub<HTMLDivElement>({ down: onDown, move: onMove, up: onUp, hover: onHover, key: onKey }, { fingers: 2 }, plotRef);

  // ── the strip: the window's grips ──
  const grab = useRef<Grab | null>(null), stripRect = useRef(0);
  const sd = (x: number) => { const l = leadNow(); return full[0] + (x - l.L) / Math.max(1, stripBox.w - l.L - l.R) * (full[1] - full[0]); };
  const sx = (d: number) => { const l = leadNow(); return l.L + (d - full[0]) / Math.max(1e-9, full[1] - full[0]) * (stripBox.w - l.L - l.R); };
  const stripDown = (e: PointerEvent) => {
    const b = readBox(e.currentTarget as HTMLElement); stripRect.current = b.left;
    const x = e.clientX - b.left, a = sx(w0), z = sx(w1), width = w1 - w0, reach = gripReach(e.pointerType);
    // (each grip takes a press within half the tap size of it, 44 px for a finger and 24 for a mouse; where the two reaches meet, a narrow window, the nearer grip wins,
    // and a press between them on the window's own middle third moves the window, so either end and the window can always be taken)
    const mid = (a + z) / 2, inner = Math.abs(z - a) / 6;
    if (Math.abs(x - a) <= reach && x <= mid - (z - a > 2 * reach ? 0 : inner)) grab.current = { mode: 'l', off: 0, w: width };
    else if (Math.abs(x - z) <= reach && x >= mid + (z - a > 2 * reach ? 0 : inner)) grab.current = { mode: 'r', off: 0, w: width };
    else if (x > a && x < z) grab.current = { mode: 'move', off: sd(x) - w0, w: width };
    else { grab.current = { mode: 'move', off: width / 2, w: width }; setDrag(true); hand(slid([sd(x) - width / 2, sd(x) + width / 2], full)); return; }
    setDrag(true);
  };
  const stripMove = (e: PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const d = sd(e.clientX - stripRect.current);
    hand(g.mode === 'l' ? [Math.max(full[0], Math.min(d, w1 - MIN_WIN)), w1] : g.mode === 'r' ? [w0, Math.min(full[1], Math.max(d, w0 + MIN_WIN))] : slid([d - g.off, d - g.off + g.w], full));
  };
  const stripUp = () => { grab.current = null; setDrag(false); };
  // (a mouse over the strip: the resize cursor over a grip, the grab cursor over the window, nothing else; data-at, bigtime.css)
  const stripHover = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement;
    if (e.pointerType !== 'mouse' || grab.current) return;
    if (!stripRect.current) stripRect.current = readBox(el).left;
    const x = e.clientX - stripRect.current, a = sx(w0), z = sx(w1), r = gripReach('mouse');
    el.dataset.at = Math.abs(x - a) <= r || Math.abs(x - z) <= r ? 'grip' : x > a && x < z ? 'window' : 'run';
  };
  const stripEnter = (e: RPointerEvent<HTMLDivElement>) => { stripRect.current = readBox(e.currentTarget).left; };
  // The strip's keys (the keys a slider has, surface/gesture.ts trackKey): the arrows move the window a tenth of its width, Page Up and Down a whole width, Shift with an arrow
  // widens or narrows it from its right end, Home and End take it to the start and the end of the run. Before 2 Dec the strip took focus and no key moved it.
  const stripKey = (e: globalThis.KeyboardEvent, k: TrackKey): boolean => {
    if (!k) return false;
    e.stopPropagation();
    const [a, z] = now(), w = z - a, step = w / 10;
    if (k.kind === 'start') hand(slid([full[0], full[0] + w], full));
    else if (k.kind === 'end') hand(slid([full[1] - w, full[1]], full));
    else if (k.kind === 'grow') hand([a, Math.min(full[1], Math.max(a + MIN_WIN, z + k.by * step))]);
    else hand(slid([a + k.by * (k.kind === 'page' ? w : step), z + k.by * (k.kind === 'page' ? w : step)], full));
    return true;
  };
  const stripRef = useScrub<HTMLDivElement>({ down: stripDown, move: stripMove, up: stripUp, hover: stripHover, key: stripKey }, {}, stripBox.ref);

  const pick = useCallback((day: number) => {
    set({ pin: day });
    const w = useBig.getState().win ?? full;
    if (day < w[0] || day > w[1]) eased(slid([day - (w[1] - w[0]) / 2, day + (w[1] - w[0]) / 2], full));
  }, [full[0], full[1]]);

  // While the model runs and the window is at now, the plot and the strip redraw on the clock whenever the newest moment has moved a pixel (view.ts liveEvery), each time with the window
  // slid to the record's head (liveWin); the page's own renders (4 a second, use-data.ts) catch up to the same window, so nothing jumps back
  const runsLive = running && atNow && !drag && !none && plot.w > 0;
  const every = runsLive ? liveEvery(w1 - w0, plot.w, compact ? LIVE_PHONE_MS : LIVE_FAST_MS) : 0;
  // the window slides with the record's head, which moves with every frame of samples: the engine posts a frame at every check while the chart's live end is on screen (engine/boot.ts holdTraces)
  useEffect(() => (runsLive ? holdTraces('chart') : undefined), [runsLive]);
  // a phone's Chart covers the figure: the figure under it draws five times a second while the sheet is up (the engine and the chart keep their rate)
  useEffect(() => (compact ? clock.setFigureBehind('bigtime', FIGURE_BEHIND_PHONE_MS) : undefined), [compact]);
  const liveIn = (i: BigIn): BigIn => (runsLive ? { ...i, ...liveWin(i.win, i.full, chartRecord.head(), win == null) } : i);
  const build = (c: ChartCtx) => { const r = bigFrame(liveIn(inp(plot.h)), c); geo.current = r.geo; return r.frame; };
  // (the strip lines up with the plot above it: the plot's own left and right room, which follow its readings at the line ends)
  const stripBuild = (c: ChartCtx) => stripFrame(liveIn(inp(plot.h)), c, geo.current ? { L: geo.current.L, R: geo.current.R } : leadOf(c.w, Math.max(12, c.type.sm))).frame;
  const deps = [data, ids.join(), lines, meds, w0, w1, shown, plot.h, open, chartRecord.version, mean];
  // the X closes the sheet (the one close: surface/parts.tsx CloseX)
  const close = () => useShell.getState().close();
  const x = <CloseX onClose={close} />;
  // (the Story is drawn once: in the side column beside the chart, or under the chart on a phone)
  const story = <div className="bt-story"><Story onPick={pick} /></div>;
  // Story | What to graph: the one two-part control (surface/Seg.tsx), at the side column's head beside the chart, under the chart on a phone
  const seg = <Seg className="bt-seg" label={`${BT.story} · ${BT.graph}`} options={PANES} value={panel} onChange={(p) => set({ panel: p })} />;
  // both panes stay drawn and the one not chosen is eased out, so the story keeps its place while What to graph is up
  const panes = (
    <div className="bt-body">
      <div className="bt-pane" data-on={panel === 'story' || undefined} inert={panel !== 'story'}>{story}</div>
      <div className="bt-pane bt-scroll" data-on={panel === 'graph' || undefined} inert={panel !== 'graph'}><Chooser data={data} /></div>
    </div>
  );
  const at = shown ?? full[1];
  // The tools of the chart's head (docs/approved/buttons.md, the Chart): Undo and Redo as icons on every layout, and the X with them on a phone, where the head is the card's only head
  // Folded, the head also holds the two ways in, Story and What to graph (text buttons), and the X the column's own head would hold; they ease out as the column opens
  const ways = (
    <Fade as="span" axis="x" className="bt-ways" on={folded}>
      <Button kind="text" onClick={() => set({ panel: 'story', side: true })}>{BT.story}</Button>
      <Button kind="text" onClick={() => set({ panel: 'graph', side: true })}>{BT.graph}</Button>
      <CloseX onClose={close} />
    </Fade>
  );
  const tools = <>{<UndoRedo />}{compact ? x : ways}</>;
  const head = (
    <ChartHead full={full} win={[w0, w1]} preset={preset ?? (win ? null : 'all')} atNow={atNow} compact={compact} onPreset={applyPreset} onNow={goNow} tools={tools}
      bare={compact && page !== 'chart'} none={none} quiet={compact ? undefined : folded} />
  );
  const plotEls = (
      <>
        {data.empty ? (
          <p className="bt-empty"><b>{BT.empty}</b>{BT.emptyHint}</p>
        ) : (
          <div className="bt-stage" data-none={none || undefined}>
            <div className="bt-draw" inert={none}>
              <Fade on={!!data.short} as="p" axis="y" className="bt-hint">{BT.shortHint}</Fade>
              <div ref={plotTrack} className="bt-plot" role="slider" tabIndex={0} aria-label="Day" aria-valuemin={Math.round(full[0])} aria-valuemax={Math.round(full[1])}
                aria-valuenow={Math.round(at)} aria-valuetext={BT.day(at)}
                onPointerEnter={onEnter} onPointerLeave={onLeave} onDoubleClick={onDouble}>
                {plot.h > 0 && plot.w > 0 && <Chart tag="bigtime" glide={laneGlide} label={`Over time, ${BT.range(w0, w1).toLowerCase()}`} deps={deps} build={build} every={every} />}
              </div>
              <div ref={stripRef} className="bt-strip" role="slider" tabIndex={0} aria-label="Days shown" aria-valuemin={Math.round(full[0])} aria-valuemax={Math.round(full[1])}
                aria-valuenow={Math.round(w0)} aria-valuetext={BT.range(w0, w1)} onPointerEnter={stripEnter}>
                {plot.w > 0 && <Chart tag="bigtime-strip" glide={laneGlide} label="The whole run, with the days shown" deps={deps} build={stripBuild} every={every && Math.max(every, 100)} />}
              </div>
            </div>
            <ChartEmpty on={none} action={compact || folded || panel !== 'graph'} onGraph={() => { setPage('graph'); set(compact ? { panel: 'graph' } : { panel: 'graph', side: true }); }} />
          </div>
        )}
      </>
  );
  // A phone (owner, 3 Dec: "A looks good", S1 option A, mocks/S1A-iphone-18-pro.png): the Chart, the Story and What to graph are three pages of the sheet, each its whole room, under one
  // switch at the foot; Play the case stands at the Story's foot. The pages stay drawn and the one not chosen eases out (the chart keeps its place and its size while the Story is up).
  if (compact) {
    const pageOf = (p: Page, kids: ReactNode, cls = '') => <div className={`bt-page${cls}`} data-page={p} data-on={page === p || undefined} inert={page !== p}>{kids}</div>;
    return (
      <div className="bt" data-compact data-page={page}>
        <div className="bt-main">
          {head}
          <div className="bt-pages">
            {pageOf('chart', plotEls)}
            {pageOf('story', <>{story}<PlayCase /></>)}
            {pageOf('graph', <Chooser data={data} />, ' bt-scroll')}
          </div>
          <Seg className="bt-seg" label={BT.pages} options={PAGES} value={page} onChange={(p) => { setPage(p); if (p !== 'chart') set({ panel: p }); }} />
        </div>
      </div>
    );
  }
  return (
    <div className="bt" data-side={folded ? 'folded' : 'open'}>
      <div className="bt-main">
        {head}
        {plotEls}
      </div>
      {(
        <aside className="bt-side" aria-label={panel === 'graph' ? BT.graph : BT.story} {...fadeAttrs(!folded)}>
          <header className="bt-tabs">{seg}{x}</header>
          {panes}
          <PlayCase />
        </aside>
      )}
    </div>
  );
}
