// The Chart's card (docs/approved/timeline-chart.md, chart-home.md): the chart and its strip on the left, the side column beside it holds Story (History's list) and What to graph.
// On a phone the chart is on top with the Story scrolling under it; "What to graph" is a sheet raised from the foot, with Undo and Redo beside its button.
// The chart is one frame (frame.ts) drawn by the chart GPU; this file is the card around it and the pointer: hover or drag moves the crosshair, the wheel or a pinch zooms, two fingers or a sideways
// scroll pan, a double-tap or double-click zooms in 4x, a tap on a bedside visit opens it, the keys pan and zoom, the strip under the chart moves the window, and the header's presets and Now
// jump (Header.tsx); the window follows the live edge only while it ends there (follow.ts).
import { latest, useEngine } from '../../engine/index.ts';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { clock, type TimerId } from '../../clock/frame.ts';
import { Chart, type ChartCtx } from '../charts/Chart.tsx';
import { readBox } from '../layout-snap.ts';
import { useShell } from '../shell/store.ts';
import { useSurfaceMode } from '../surface/mode.ts';
import { GrabBar } from '../surface/parts.tsx';
import { useSheetSwipe } from '../shell/use-sheet-swipe.ts';
import { useUi } from '../ui-store.ts';
import { Chooser } from './Chooser.tsx';
import { Story, UndoRedo } from './Story.tsx';
import { chartCompact } from './compact.ts';
import { baseName } from './data.ts';
import { bigFrame, leadOf, stripFrame, type BigIn, type Geo } from './frame.ts';
import { FIGURE_BEHIND_PHONE_MS, LIVE_FAST_MS, LIVE_PHONE_MS, liveEvery, liveWin } from './view.ts';
import { MEASURES } from './measures.ts';
import { slid, useBig, zoomed } from './store.ts';
import { useBigData } from './use-data.ts';
import { chartRecord } from '../record/index.ts';
import { useBox } from './use-box.ts';
import { useGlide } from './use-glide.ts';
import { ChartHead } from './Header.tsx';
import { useFollowLive } from './follow.ts';
import { LINEAR, floorAt, followTol, panPaced, toHeadPaced, zoomPaced } from './moves.ts';
import { MIN_WIN, SEC, atHead, keyMove, presetWindow, visitAt, visitWindow, type Preset, type PresetView, type Win } from './presets.ts';
import { BT } from './words.ts';

const GRIP = 10;
type Grab = { mode: 'l' | 'r' | 'move'; off: number; w: number };

export function TimelineCard() {
  const data = useBigData(true);
  const on = useBig((s) => s.on), hidden = useBig((s) => s.hidden), win = useBig((s) => s.win), cursor = useBig((s) => s.cursor), pin = useBig((s) => s.pin);
  const panel = useBig((s) => s.panel), mean = useBig((s) => s.mean), raised = useBig((s) => s.raised), set = useBig.getState().set;
  const vp = useUi((s) => s.vp), thumb = useSurfaceMode() === 'sheet', compact = chartCompact(vp, thumb);
  const full = data.full;
  const [drag, setDrag] = useState(false), [fresh, setFresh] = useState(false), [open, setOpen] = useState<string | null>(null);
  const plot = useBox<HTMLDivElement>(), stripBox = useBox<HTMLDivElement>();
  const preset = useBig((s) => s.preset);
  const target = useMemo<[number, number]>(() => (win ? slid(win, full) : [full[0], full[1]]), [win, full]);
  // a window the learner sets by a word eases; one a hand is dragging, or the whole run as it grows, or one that runs with the live edge, is set at once
  const following = useFollowLive(plot.w, drag);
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

  const view = (pinned: number | null = null): PresetView => ({ head: chartRecord.head(), span: chartRecord.span(), pin: pinned });
  const running = useEngine((s) => { void s.frames; return !!latest.frame?.running; });
  const atNow = !win || atHead([w0, w1], chartRecord.head(), followTol(w1 - w0, plot.w || 800));
  const applyPreset = (p: Preset) => { const w = presetWindow(p, view(useBig.getState().pin)); eased(w ? slid(w, full) : null, p); };
  // a preset asked for from outside (openChart) is turned into its window as soon as the record can say it
  const hasSpan = chartRecord.span() != null;
  useEffect(() => {
    if (preset && preset !== 'all' && !win) { const w = presetWindow(preset, view(useBig.getState().pin)); if (w) set({ win: slid(w, full) }); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, win, hasSpan]);
  const goNow = () => { const h = chartRecord.head(); if (win && h != null) eased(toHeadPaced(win, h, axis(), full), useBig.getState().preset); };

  const geo = useRef<Geo | null>(null);
  // the plot's own left room as the last frame laid it (it follows the words' size); before the first frame, by width
  const leadNow = () => (geo.current ? { L: geo.current.L, R: geo.current.R } : leadOf(plot.w || 800));
  const shown = cursor ?? pin;
  const ids = MEASURES.filter((m) => on[m.id] && data.series[m.id]).map((m) => m.id);
  const lines = useMemo(() => data.lines.filter((l) => !(l.kind === 'change' && hidden.has(baseName(l.label)))), [data.lines, hidden]);
  const meds = useMemo(() => data.meds.filter((m) => !hidden.has(m.key)), [data.meds, hidden]);
  const inp = (h: number): BigIn => ({
    series: data.series, hvpg: data.hvpg, stentDay: data.stentDay, stentAt: data.stentAt, on: ids, lines, meds, full, win: [w0, w1], cursor: shown, open, h, rec: chartRecord, mean,
  });

  // ── the pointer on the chart ──
  const rect = useRef<{ left: number; top: number; w: number } | null>(null);
  const touches = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef<{ d: number; mx: number } | null>(null);
  const tapped = useRef<{ t: number; x: number; y: number } | null>(null), downAt = useRef<{ t: number; x: number; y: number } | null>(null), zoomedAt = useRef(-1e9);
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
  const zoomAt = (clientX: number) => {
    zoomedAt.current = clock.nowReal();
    const b = now(), z = zoomBy(b, 4, clientX);
    if (z[1] - z[0] >= (b[1] - b[0]) * 0.999) eased(null, 'all'); else eased(z);
  };
  const onEnter = (e: RPointerEvent<HTMLDivElement>) => measureBox(e.currentTarget);
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    measureBox(e.currentTarget);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size === 2) { const [a, b] = [...touches.current.values()]; pinch.current = { d: Math.abs(a!.x - b!.x), mx: (a!.x + b!.x) / 2 }; downAt.current = null; return; }
    downAt.current = { t: clock.nowReal(), x: e.clientX, y: e.clientY };
    set({ cursor: dayOf(e.clientX) });
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (touches.current.has(e.pointerId)) touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size === 2 && pinch.current) {
      // two fingers: the spread zooms and the midpoint's move pans, about the day that was under the midpoint
      const [a, b] = [...touches.current.values()], d = Math.abs(a!.x - b!.x), mx = (a!.x + b!.x) / 2, p = pinch.current;
      if (p.d > 8 && d > 8) { snapSoon(); put(zoomPaced(now(), full, axis(), d / p.d, dayOf(p.mx), fracOf(mx), floorAt(chartRecord.visits(), dayOf(p.mx)))); }
      pinch.current = { d, mx };
      return;
    }
    if (e.pointerType === 'mouse' && e.buttons === 0) { if (!rect.current) measureBox(e.currentTarget); set({ cursor: dayOf(e.clientX) }); return; }
    if (touches.current.has(e.pointerId)) set({ cursor: dayOf(e.clientX) });
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const was = touches.current.size, d0 = downAt.current, t = clock.nowReal();
    touches.current.delete(e.pointerId);
    if (was !== 1) { pinch.current = null; return; }
    downAt.current = null;
    // a tap: a touch that hardly moved and was short (a drag reads the crosshair and does not pin, zoom or open a visit)
    const isTap = !!d0 && Math.hypot(e.clientX - d0.x, e.clientY - d0.y) < 10 && t - d0.t < 500;
    // a tap on a phone's "+N" tick (in the band of labels) opens that group, a second tap closes it
    const g = geo.current, tapX = e.clientX - (rect.current?.left ?? 0);
    if (g && g.groups.length && e.clientY - (rect.current?.top ?? 0) < g.top) {
      const near = g.groups.reduce<{ key: string; dx: number } | null>((best, m) => { const dx = Math.abs(m.x - tapX); return dx < 22 && (!best || dx < best.dx) ? { key: m.key, dx } : best; }, null);
      if (near) { setOpen(open === near.key ? null : near.key); set({ cursor: null }); return; }
    }
    // a second tap near the first (a finger or the pencil) zooms in 4x at the point; the mouse's double-click does the same (onDouble)
    if (isTap && e.pointerType !== 'mouse') {
      const p = tapped.current;
      if (p && t - p.t < 320 && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 28) { tapped.current = null; zoomAt(e.clientX); return; }
      tapped.current = { t, x: e.clientX, y: e.clientY };
    }
    const d = dayOf(e.clientX);
    set(e.pointerType === 'mouse' ? { cursor: d, pin: pin != null && Math.abs(pin - d) < (w1 - w0) / 80 ? null : d } : { pin: d, cursor: null });
    // a tap on a stretch at the bedside eases to it (unless the window is already about that visit)
    // (a visit thinner than a fingertip on a days window answers about its bead: the frame's own hit room, view.ts beadRoom)
    const lx = e.clientX - (rect.current?.left ?? 0);
    const v = isTap ? (geo.current?.visits.find((g) => lx >= g.x0 && lx <= g.x1)?.visit ?? visitAt(chartRecord.visits(), d)) : null;
    if (v && now()[1] - now()[0] > (v.b - v.a) * 1.5) eased(slid(visitWindow(v), full));
  };
  const onDouble = (e: React.MouseEvent<HTMLDivElement>) => { if (clock.nowReal() - zoomedAt.current > 600) { if (!rect.current) measureBox(e.currentTarget); zoomAt(e.clientX); } };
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plot.ref]);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const m = keyMove(e.key, e.shiftKey), base = now(), w = base[1] - base[0];
    if (!m) return;
    e.preventDefault(); e.stopPropagation();
    // (Alt with an arrow still moves the pinned day, as the arrows did before they panned)
    if (e.altKey && m.kind === 'pan') { const at = shown ?? w1, step = Math.max(SEC, w / 40); set({ pin: Math.max(full[0], Math.min(full[1], at + Math.sign(m.by) * step)) }); return; }
    if (m.kind === 'pan') put(panPaced(base, full, axis(), m.by));
    else if (m.kind === 'zoom') {
      const ax = axis(), mid = shown ?? ax.day((ax.at(base[0]) + ax.at(base[1])) / 2);
      put(zoomPaced(base, full, ax, m.factor, mid, undefined, floorAt(chartRecord.visits(), mid)));
    }
    else if (m.kind === 'now') goNow();
    else if (m.kind === 'fit') eased(null, 'all');
    else eased(slid([full[0], full[0] + w], full));
  };

  // ── the strip: the window's grips ──
  const grab = useRef<Grab | null>(null), stripRect = useRef(0);
  const sd = (x: number) => { const l = leadNow(); return full[0] + (x - l.L) / Math.max(1, stripBox.w - l.L - l.R) * (full[1] - full[0]); };
  const sx = (d: number) => { const l = leadNow(); return l.L + (d - full[0]) / Math.max(1e-9, full[1] - full[0]) * (stripBox.w - l.L - l.R); };
  const stripDown = (e: RPointerEvent<HTMLDivElement>) => {
    const b = readBox(e.currentTarget); stripRect.current = b.left;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const x = e.clientX - b.left, a = sx(w0), z = sx(w1), width = w1 - w0;
    if (Math.abs(x - a) <= GRIP) grab.current = { mode: 'l', off: 0, w: width };
    else if (Math.abs(x - z) <= GRIP) grab.current = { mode: 'r', off: 0, w: width };
    else if (x > a && x < z) grab.current = { mode: 'move', off: sd(x) - w0, w: width };
    else { grab.current = { mode: 'move', off: width / 2, w: width }; setDrag(true); hand(slid([sd(x) - width / 2, sd(x) + width / 2], full)); return; }
    setDrag(true);
  };
  const stripMove = (e: RPointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g) return;
    const d = sd(e.clientX - stripRect.current);
    hand(g.mode === 'l' ? [Math.max(full[0], Math.min(d, w1 - MIN_WIN)), w1] : g.mode === 'r' ? [w0, Math.min(full[1], Math.max(d, w0 + MIN_WIN))] : slid([d - g.off, d - g.off + g.w], full));
  };
  const stripUp = () => { grab.current = null; setDrag(false); };

  const pick = useCallback((day: number) => {
    set({ pin: day });
    const w = useBig.getState().win ?? full;
    if (day < w[0] || day > w[1]) eased(slid([day - (w[1] - w[0]) / 2, day + (w[1] - w[0]) / 2], full));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full[0], full[1]]);

  // While the model runs and the window is at now, the plot and the strip redraw on the clock whenever the newest moment has moved a pixel (view.ts liveEvery), each time with the window
  // slid to the record's head (liveWin); the page's own renders (4 a second, use-data.ts) catch up to the same window, so nothing jumps back
  const runsLive = running && atNow && !drag && plot.w > 0;
  const every = runsLive ? liveEvery(w1 - w0, plot.w, compact ? LIVE_PHONE_MS : LIVE_FAST_MS) : 0;
  // a phone's Chart covers the figure: the figure under it draws five times a second while the sheet is up (the engine and the chart keep their rate)
  useEffect(() => (compact ? clock.setFigureBehind('bigtime', FIGURE_BEHIND_PHONE_MS) : undefined), [compact]);
  const liveIn = (i: BigIn): BigIn => (runsLive ? { ...i, ...liveWin(i.win, i.full, chartRecord.head(), win == null) } : i);
  const build = (c: ChartCtx) => { const r = bigFrame(liveIn(inp(plot.h)), c); geo.current = r.geo; return r.frame; };
  // (the strip lines up with the plot above it: the plot's own left and right room, which follow its readings at the line ends)
  const stripBuild = (c: ChartCtx) => stripFrame(liveIn(inp(plot.h)), c, geo.current ? { L: geo.current.L, R: geo.current.R } : leadOf(c.w, Math.max(12, c.type.sm))).frame;
  const deps = [data, ids.join(), lines, meds, w0, w1, shown, plot.h, open, chartRecord.version, mean];
  // Done closes the sheet
  const close = () => useShell.getState().close();
  const doneWord = BT.done;
  // A phone's raised panel (What to graph) is a bottom sheet of its own: a pull down from anywhere on it, from the top of its list, shuts it as every sheet does (shell/sheet-swipe.ts). The card around it is a sheet too and
  // closes the whole chart on a pull, so a touch that begins inside the panel does not reach it (root cause of "I can't swipe it down": the pull was the card's, or nobody's).
  const side = useRef<HTMLElement>(null);
  const graphUp = compact && raised;
  useSheetSwipe(side, () => set({ raised: false }), () => graphUp);
  useEffect(() => {
    const el = side.current;
    if (!el || !graphUp) return;
    const keep = (e: Event) => e.stopPropagation();
    el.addEventListener('pointerdown', keep); el.addEventListener('touchstart', keep, { passive: true });
    return () => { el.removeEventListener('pointerdown', keep); el.removeEventListener('touchstart', keep); };
  }, [graphUp]);
  // (the Story is drawn once: in the side column beside the chart, or under it on a phone)
  const story = <div className="bt-story"><Story onPick={pick} /></div>;
  const sideHead = compact ? null : (
    <header className="bt-tabs">
      <div className="bt-seg">
        <button type="button" aria-pressed={panel === 'story'} onClick={() => set({ panel: 'story' })}>{BT.story}</button>
        <button type="button" aria-pressed={panel === 'graph'} onClick={() => set({ panel: 'graph' })}>{BT.graph}</button>
      </div>
      <button type="button" className="bt-done" onClick={close}>{doneWord}</button>
    </header>
  );
  const at = shown ?? full[1];
  return (
    <div className="bt" data-compact={compact || undefined} data-raised={raised || undefined}>
      <div className="bt-main">
        <ChartHead win={[w0, w1]} preset={preset ?? (win ? null : 'all')} atNow={atNow} compact={compact} onPreset={applyPreset} onNow={goNow}
          done={<button type="button" className="bt-done" onClick={close}>{doneWord}</button>} />
        {data.empty ? (
          <p className="bt-empty"><b>{BT.empty}</b>{BT.emptyHint}</p>
        ) : (
          <>
            {data.short && <p className="bt-hint">{BT.shortHint}</p>}
            <div ref={plotRef} className="bt-plot" role="slider" tabIndex={0} aria-label="Day" aria-valuemin={Math.round(full[0])} aria-valuemax={Math.round(full[1])} aria-valuenow={Math.round(at)} aria-valuetext={BT.day(at)}
              onPointerEnter={onEnter} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onLeave} onDoubleClick={onDouble} onKeyDown={onKey}>
              {plot.h > 0 && plot.w > 0 && <Chart tag="bigtime" glide={false} label={`Over time, ${BT.range(w0, w1).toLowerCase()}`} deps={deps} build={build} every={every} />}
            </div>
            <div ref={stripBox.ref} className="bt-strip" role="slider" tabIndex={0} aria-label="Days shown" aria-valuemin={Math.round(full[0])} aria-valuemax={Math.round(full[1])} aria-valuenow={Math.round(w0)} aria-valuetext={BT.range(w0, w1)}
              onPointerDown={stripDown} onPointerMove={stripMove} onPointerUp={stripUp} onPointerCancel={stripUp}>
              {plot.w > 0 && <Chart tag="bigtime-strip" glide={false} label="The whole run, with the days shown" deps={deps} build={stripBuild} every={every && Math.max(every, 100)} />}
            </div>
          </>
        )}
        {compact && story}
        {compact && (
          <footer className="bt-foot">
            <button type="button" onClick={() => set({ panel: 'graph', raised: true })}><i className="ic ic-trend" aria-hidden="true" />{BT.graph}<i className="ic ic-chev-down bt-go" aria-hidden="true" /></button>
            <UndoRedo />
          </footer>
        )}
      </div>
      <aside ref={side} className="bt-side" aria-label={compact || panel === 'graph' ? BT.graph : BT.story} inert={compact ? !raised : false}>
        {compact && <GrabBar />}
        {compact ? <header className="bt-tabs"><h2>{BT.graph}</h2><button type="button" className="bt-done" onClick={() => set({ raised: false })}>{BT.done}</button></header> : sideHead}
        {/* (beside the chart both parts stay drawn and the one not chosen is eased out, so the story keeps its place while What to graph is up) */}
        <div className="bt-body">
          {compact ? <Chooser data={data} /> : (
            <>
              <div className="bt-pane" data-on={panel === 'story' || undefined} inert={panel !== 'story'}>{story}</div>
              <div className="bt-pane bt-scroll" data-on={panel === 'graph' || undefined} inert={panel !== 'graph'}><Chooser data={data} /></div>
            </>
          )}
        </div>
        {!compact && panel === 'story' && <footer className="bt-sidefoot"><UndoRedo /></footer>}
      </aside>
    </div>
  );
}
