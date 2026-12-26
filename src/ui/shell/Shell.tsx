// The UI layer above the stage. Free play: the top bar, the view pills, the play bar and the zoom group (a laptop or an iPad on its side), or the top bar, the view row,
// the play bar and the bottom bar (a phone or an upright iPad). A talk: its own cards, wallet and presenter pill (src/ui/DeckUi.tsx, its own chunk: ui/shell/deck-ui-load.ts).
// The sheets, the toast and the diagnostics are the same in both.
import { memo, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { fadeChrome, watchFaders } from './deck-fade.ts';
import './shell.css';
import './chrome-3d.css';
import './menu-motion.css';
import './tap-cells.css';
import { restoreFocus } from './talk-focus.ts';
import { wireTalkHistory } from './talk-history-wire.ts';
import { DeckUiSlot } from './DeckUiSlot.tsx';
import { useUi } from '../ui-store.ts';
import { useShell, LENS_IDS, anyShellPanel } from './store.ts';
import { lensPickable } from '../../scene/lenses/in-view.ts';
import { TopBar } from './TopBar.tsx';
import { Dock } from './Dock.tsx';
import { Credit } from './Credit.tsx';
import { metricVars } from './metrics.ts';
import { SHEETS_OVER_PILL } from './sheets-over-pill.ts';
import { useThumb } from './thumb.ts';
import { useChromeClaims } from './chrome-claims-writer.ts';
import { ZoomGroup } from './ZoomGroup.tsx';
import { SheetsSlot } from './SheetsSlot.tsx';
import { Toast } from './Toast.tsx';
import { Diagnostics } from './Diagnostics.tsx';
import { useKeys } from '../keys/useKeys.ts';
import { syncTransport } from './transport.ts';
import { viewRoom, layoutVars, layoutClass, stainSlot } from './room.ts';
import { publishReaderVar } from './foot-note.ts';
import { sceneApi } from '../../scene/api.ts';
import { showView, watchLanding } from './view-actions.ts';
import { watchFrost } from './frost-by-view.ts';
import { useBlood } from '../../scene/blood/options.ts';
import { useLabels } from '../../scene/labels/store.ts';
import { useTestsRoom } from '../tests/room.ts';
import { useActionRoom } from '../action/action-room.ts';
import { probePans, probeShift } from '../tests/place.ts';
import { useProbes } from '../../scene/devices/probes/state.ts';
import { TestsSlot } from '../tests/TestsSlot.tsx';
import { useTestsAppClasses } from '../tests/dock/app-classes.ts';
import { startCompare } from '../compare/bind.ts';
import { startTimeline } from '../timeline/index.ts';
import { startHistory } from '../history/bind.ts';
import { startActions } from '../action/boot.ts';
import { useTalkOn } from '../../state/deck.ts';
import { useCase } from '../case/store.ts';
import { useTreat } from '../treat/store.ts';
import { caseBarUp, caseLift, useCaseRoom } from '../case/room.ts';
import { boxesOf, figureRoom, panelReach, usePanelRoom } from '../surface/room.ts';
import { lazyRetry, chunkProblem } from '../../boot/lazy-retry.ts';
import { reloadKeepingState } from '../../boot/reload.ts';
import { CardBoundary } from '../cards/CardBoundary.tsx';

import { clock } from '../../clock/frame.ts';
import { APP_TITLE, figureHeading } from '../a11y/page-headings.ts';
import { publishScreenVars, watchViewport } from './viewport-watch.ts';
/** The screen's size and its safe areas, measured when either changes (never per frame). Free play needs it too: the talk's own UI measures only while it is mounted. */
function useViewport(probe: React.RefObject<HTMLDivElement | null>) {
  const setViewport = useUi((s) => s.setViewport);
  useLayoutEffect(() => {
    const pr = probe.current;
    if (!pr) return;
    const measure = () => {
      const cs = getComputedStyle(pr), px = (v: string) => Math.round(parseFloat(v) || 0);
      setViewport({ w: Math.round(innerWidth), h: Math.round(innerHeight), safe: { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) } });
    };
    return watchViewport(measure, {
      win: window,
      visual: window.visualViewport,
      box: typeof ResizeObserver === 'undefined' ? null : (fn) => { const ro = new ResizeObserver(fn); ro.observe(document.documentElement); return () => ro.disconnect(); },
      fonts: document.fonts?.ready ?? null,
      later: (fn, ms) => { const t = clock.after(fn, ms, 'viewport-look'); return () => clock.cancel(t); },
    });
  }, [probe, setViewport]);
}

/** Free play frames the figure in the room the bars leave; a refit (second tap on the view, Fit, the 0 key) glides the hand's zoom and pan home. */
function useFreeCamera() {
  const mode = useTalkOn() ? 'deck' : 'free';
  const refit = useShell((s) => s.refit);
  const vp = useUi((s) => s.vp);
  const thumb = useThumb();
  const testsPlace = useTestsRoom((s) => s.place);   // (the Tests card's place: the probe's shift below reads it)
  // (the action card, a phone's sheet or a Mac's left card, never moves the figure: surface/room.ts figureRoom, owner 1 Dec)
  // (a case's bar makes the foot taller, its stop card takes room as a panel does: case/room.ts)
  const caseUp = useCase((s) => caseBarUp(s.phase)), caseCut = useCaseRoom((s) => s.cut);
  // (every open panel's box, from the one room channel: the figure's room is the screen less all of them, surface/room.ts)
  const panels = usePanelRoom((s) => s.boxes);
  const entered = useRef(false);
  // The figure pans, never zooms, under the Tests card (place.ts panRoom); `bias` is the extra shift that brings the probe now up (the Doppler's gate, the FibroScan's tip) into the free part
  const bias = useRef({ x: 0, y: 0 });
  // (the scope turned back in the stomach is a place the figure pans to: the site it stands at, while the card's own scope is on)
  const scopeSite = (e: { on: boolean; mode: string; place?: boolean; site: string }) => (e.on && e.mode === 'scope' && !e.place ? e.site : '');
  const probe = useProbes((s) => `${s.doppler.on ? `${s.doppler.edge}|${s.doppler.seg}` : ''}/${s.fibro.on ? s.fibro.organ : ''}/${scopeSite(s.endoscope)}`);
  // (a probe moves the figure only on the body, once landed there: place.ts probePans; in the Lobule and the Sinusoid the figure stays centred)
  const onBody = useShell((s) => probePans(s.landed));
  const roomNow = () => {
    const base = viewRoom(useShell.getState().view, vp, layoutClass(thumb)), r = figureRoom(base, boxesOf(panels), caseCut), b = bias.current;
    return { base, room: { x: r.x + b.x, y: r.y + b.y, w: r.w, h: r.h } };
  };
  const lastScreen = useRef('');
  useEffect(() => {
    if (mode !== 'free' || vp.w <= 0) { entered.current = false; return; }
    if (!testsPlace) bias.current = { x: 0, y: 0 };   // (the card is away: the figure's own room again)
    const { room } = roomNow();
    if (room.w <= 0 || room.h <= 0) return;
    // (the screen changed (size, the phone turned): the figure is fitted again; a card or a sheet alone only pans it, never zooms it out (owner, 20 Nov))
    const screen = `${vp.w}x${vp.h}:${thumb}`, refit = screen !== lastScreen.current; lastScreen.current = screen;
    if (!entered.current) { entered.current = true; showView(useShell.getState().view); } else sceneApi.setRoom(room, undefined, false, refit);
  }, [mode, vp, thumb, testsPlace, caseUp, caseCut, panels]);
  useEffect(() => {
    if (mode !== 'free' || vp.w <= 0 || !entered.current) return;
    // once the probe has landed (it waits for the camera and fades in), move the figure so the probe stands in the middle of what the card leaves
    const t = clock.after(() => {
      const { base } = roomNow(), f = testsPlace && onBody ? sceneApi.testFocus() : null, b = bias.current;
      const { x: nx, y: ny } = probeShift(base, testsPlace, f, b);   // (only as far as the probe needs to clear the card: place.ts probeShift)
      if (Math.abs(nx - b.x) < 24 && Math.abs(ny - b.y) < 24 && !(nx === 0 && ny === 0 && (b.x !== 0 || b.y !== 0))) return;
      bias.current = { x: nx, y: ny };
      const r = roomNow().room;
      if (r.w > 0 && r.h > 0) sceneApi.setRoom(r);
    }, 700);
    return () => clock.cancel(t);
  }, [mode, vp, testsPlace, probe, onBody]);
  const seen = useRef(refit);
  useEffect(() => { if (refit !== seen.current) { seen.current = refit; sceneApi.refit(); } }, [refit]);
}

/** What is published on .app after measuring the bars: the cards, the zoom pill and the toast read them. Set when the screen or the layout changes, never per frame. */
function usePublishedLayout(app: React.RefObject<HTMLDivElement | null>, thumb: boolean) {
  const vp = useUi((s) => s.vp);
  const cardH = useActionRoom((s) => s.h);   // (a docked action card's height above the view pill's slot, 0 with none: its own resize observer, ActionCard.tsx)
  // (the stain pill over the view pill, Lobule and Sinusoid only: the zoom pill and the note ride above it by a transform that glides, --stain-lift)
  const stain = useShell((s) => stainSlot(s.view, vp.h));
  const caseUp = useCase((s) => caseBarUp(s.phase));   // (the case bar makes the foot taller: room.ts dockHeight reads it)
  // (the farthest open right-hand panel's reach from the screen's right edge: the zoom pill steps aside by it, one rule for every panel, shell.css)
  const reach = usePanelRoom((s) => panelReach(vp.w, boxesOf(s.boxes)));
  useLayoutEffect(() => { app.current?.style.setProperty('--panel-reach', `${reach}px`); }, [app, reach]);
  // what the sheets, dialogs and the note outside .app read follows the SCREEN, so it is written when the screen changes and not with the content's numbers below (viewport-watch.ts)
  useLayoutEffect(() => { if (vp.w > 0) publishScreenVars(vp, thumb); }, [vp, thumb]);
  useLayoutEffect(() => {
    const el = app.current;
    if (!el || vp.w <= 0) return;
    for (const [k, v] of Object.entries(layoutVars(vp, layoutClass(thumb)))) el.style.setProperty(k, v);
    // a docked action card's room above the dock (23 Nov: the note covered its rows): the note, zoom pill and names stand above it by a gliding transform, never `bottom` (base-overrides.css)
    // the case bar's lift over the play bar's row (case/room.ts): the sums above include it; the zoom pill and the view pill ride up by it with a transform that glides (case.css)
    // (these follow CONTENT: each is written on the zoom pill, the note, the view pill and the case's own line that read it, never on <html>, where it would restyle the whole page: foot-note.ts)
    publishReaderVar('--card-occ', `${Math.round(cardH)}px`);
    publishReaderVar('--stain-lift', `${Math.round(stain)}px`);
    publishReaderVar('--case-lift', `${Math.round(caseLift(layoutClass(thumb)))}px`);
  }, [app, vp, thumb, cardH, caseUp, stain]);
}

/**
 * The shell's two jobs that follow fast-changing state (the Tests card's place, every panel's box, the probe on show, an action card's height), each in a leaf of its own that draws
 * nothing. As hooks of the Shell they re-rendered the whole app on every change they read: a swipe between two Tests tabs landing re-rendered some 310 components in the swipe's
 * frame (iPhone ?perf, 10 Dec: "tween: motion 2" 24 to 65 ms on tests-swipe). Here a change re-renders only the leaf; its effects do what they did (tests/shell-subscriptions.test.ts).
 */
function FreeCamera(): null { useFreeCamera(); return null; }
function PublishedLayout({ app, thumb }: { app: React.RefObject<HTMLDivElement | null>; thumb: boolean }): null { usePublishedLayout(app, thumb); return null; }

/** A case's bar and cards (ui/case/CaseUi.tsx) are their own chunk: a normal load never plays a case, so it neither downloads nor runs them before the first picture (tests/boot-entry.test.ts).
 *  They mount when the first case starts, every part faded in by its own `data-on` once its content is there, and stay mounted after. */
const CaseUi = lazyRetry(() => import('../case/CaseUi.tsx').then((m) => ({ default: m.CaseUi })));

/** The chrome's numbers as `--m-*` on the root: the sheets (shell.css, history.css, why.css) read them, without them each `calc(... var(--m-side-pad))` fails and a sheet falls to the corner. */
const METRICS = metricVars() as CSSProperties;

/**
 * The app's parts under the Shell, each re-rendered only by its own state or a prop that changed. The Shell re-renders when one of the classes it puts on .app changes (a sheet opening,
 * a Tests pane that shows the HVPG): unkept, each of those re-rendered every part of the app, some 310 components, inside the frame it happened in (a Tests swipe landing: iPhone ?perf,
 * 10 Dec, "tween: motion 2" 24 to 65 ms). Every part reads its own stores; none reads one in its render without subscribing to it.
 */
const KeptTopBar = memo(TopBar);
const KeptZoomGroup = memo(ZoomGroup);
const KeptCredit = memo(Credit);
const KeptDock = memo(Dock);
const KeptTestsSlot = memo(TestsSlot);
const KeptSheetsSlot = memo(SheetsSlot);
const KeptToast = memo(Toast);
const KeptDiagnostics = memo(Diagnostics);
const KeptDeckUiSlot = memo(DeckUiSlot);

// (each control below has a net of its own, so one that throws never brings up the crash page mid-lecture; a menu or case also says so, with Reload)
const sayStopped = (e: unknown, what: string): void => useShell.getState().say(chunkProblem(e, {}, what).text, 'bad', { label: 'Reload', run: () => { void reloadKeepingState(); } }, true);
const sheetsFailed = (e: unknown): void => { const s = useShell.getState(); s.closeAll(); s.closeDialog(); sayStopped(e, 'This menu'); };
const caseFailed = (e: unknown): void => sayStopped(e, 'The case');

// (tried again when another sheet or dialog is asked for; a leaf, so the Shell is not drawn again for it)
function SheetsNet() {
  const asked = useShell((s) => `${s.sheet}:${s.dialog}:${Object.values(s.panels).join()}`);
  return <CardBoundary name="sheets" resetKey={asked} onFail={sheetsFailed}><KeptSheetsSlot /></CardBoundary>;
}

export function Shell() {
  const probe = useRef<HTMLDivElement>(null);
  // (the bars are a talk's until the person's own patient is back under them: store.ts comingHome)
  const talk = useTalkOn(), mode = useShell((s) => s.comingHome) || talk ? 'deck' : 'free';
  const device = useUi((s) => s.device);
  const view = useShell((s) => s.view);
  const appRef = useRef<HTMLDivElement>(null);
  useViewport(probe);
  const wasMode = useRef(mode);
  // (the parts that fade for a talk are marked, and kept marked as the bar and the dock change, before the fade below reads them, deck-fade.ts)
  useLayoutEffect(() => (appRef.current ? watchFaders(appRef.current) : undefined), []);
  useLayoutEffect(() => { if (wasMode.current === mode) return; const away = mode === 'deck'; wasMode.current = mode; if (appRef.current) fadeChrome(appRef.current, away); if (!away) restoreFocus(appRef.current?.querySelector<HTMLElement>('.topbar button') ?? null); }, [mode]);   // (the bar and dock fade by their parts, deck-fade.ts)
  useKeys();
  useEffect(() => syncTransport(), []);
  // (a talk's Back in the browser's history, a Safari tab's edge swipe: one slide back, never out of the app; talk.ts wireTalkHistory)
  useEffect(() => wireTalkHistory(), []);
  useEffect(() => { const offs = [startTimeline(), startCompare(), startHistory(), watchLanding(), watchFrost()]; return () => offs.forEach((o) => o()); }, []);
  useEffect(() => startActions(), []);
  useEffect(() => {
    const f = useShell.getState().figure;
    sceneApi.setLobuleLayers({ lymph: f.lymph, zones: f.zones, bile: f.bile, trichrome: f.trichrome, reticulin: f.reticulin, hne: f.hne });
    sceneApi.setLobuleUnit(f.unit);
  }, []);
  // what the Blood menu remembers goes to the scene and the labels once at boot (the menu then tells them itself)
  useEffect(() => { const b = useBlood.getState(); sceneApi.setBlood({}); useLabels.getState().set({ organNames: b.labels }); }, []);
  // (the deep link's code (open-link.ts: the talk, patient and share readers it opens) is its own chunk, read at once behind the first picture: boot-entry file budget)
  useEffect(() => { void import('./open-link.ts').then((m) => m.applyDeepLink(location.search)); }, []);
  const thumb = useThumb();
  const cardOver = useActionRoom((s) => s.over);   // (an action card is up over the dock's view pill slot: the pill fades out under it)
  // (a view with one lens to show locks its lens button: the lens table's rule, lenses/in-view.ts)
  const lensFixed = lensPickable(useShell((s) => s.view), LENS_IDS) ? '' : ' lens-fixed';
  const sheetUp = useShell((s) => thumb && ((!!s.sheet && SHEETS_OVER_PILL.has(s.sheet)) || anyShellPanel(s)));
  const chartUp = useShell((s) => s.sheet === 'timeline');   // (the timeline chart is up: the zoom pill fades out, the chart has its own zoom)
  // (Treat is up: a mark on .app, never `.app:has(#treatCard…)`, which restyled the whole app on every fade anywhere: lint root-has)
  const treatUp = useTreat((s) => s.open);
  const testsCls = useTestsAppClasses();   // (dock-open, instrument-focus, tests-grad, dock-side: what the Tests card tells .app)
  const caseOn = useCase((s) => caseBarUp(s.phase)) && mode === 'free';   // (a case plays: its bar stands in the play bar's place, case.css)
  const [caseSeen, setCaseSeen] = useState(false);
  if (caseOn && !caseSeen) setCaseSeen(true);
  useChromeClaims(thumb);
  return (
    <>
      {/* (the page's one h1, first in the page and outside .app, which a talk makes inert: the talk's slides are h2 under it) */}
      <h1 className="sr-only">{APP_TITLE}</h1>
      {talk && <KeptDeckUiSlot />}
      <div className="sh-root" data-device={device} data-bottom={thumb} data-mode={mode} style={METRICS}>
        <div ref={probe} aria-hidden="true" style={{ position: 'absolute', visibility: 'hidden', pointerEvents: 'none', paddingTop: 'var(--safe-t)', paddingRight: 'var(--safe-r)', paddingBottom: 'var(--safe-b)', paddingLeft: 'var(--safe-l)' }} />
        <div className={`app${thumb ? ' thumb' : ''}${view === 'sinusoid' ? ' sin-focus' : ''}${lensFixed}${sheetUp ? ' menu-sheet-open' : ''}${cardOver ? ' ac-over-pill' : ''}`
          + `${chartUp ? ' bt-up' : ''}${treatUp ? ' treat-up' : ''}${caseOn ? ' case-on' : ''}${testsCls}`} id="app" ref={appRef} inert={mode === 'deck'}>
          <CardBoundary name="top-bar" resetKey={`${mode}:${view}`}><KeptTopBar /></CardBoundary>
          <main className={`stage-wrap${view === 'circuit' ? ' cmap' : ''}`} id="stageWrap" aria-label="Figure">
            <h2 className="sr-only">{figureHeading(view)}</h2>
            <div className={`stage-view${view === 'lobule' || view === 'sinusoid' ? ' in-lobule' : ''}`} id="stageView">
              <CardBoundary name="zoom" resetKey={`${mode}:${view}`}><KeptZoomGroup /></CardBoundary>
            </div>
            <KeptCredit />
            <CardBoundary name="play-bar" resetKey={`${mode}:${view}`}><KeptDock thumb={thumb} caseOn={caseOn} /></CardBoundary>
            {caseSeen && <CardBoundary name="case" resetKey={String(caseOn)} onFail={caseFailed}><Suspense fallback={null}><CaseUi thumb={thumb} /></Suspense></CardBoundary>}
          </main>
          {/* the Tests dock is a child of .app: the lifted stylesheets reach it through `.app.dock-open` (shell/InApp.tsx) */}
          <CardBoundary name="tests" resetKey={`${mode}:${testsCls}`}><KeptTestsSlot away={mode === 'deck'} /></CardBoundary>
        </div>
        <SheetsNet />
        <CardBoundary name="note" resetKey={`${mode}:${view}`}><KeptToast /></CardBoundary>
        <CardBoundary name="diagnostics" resetKey={mode}><KeptDiagnostics /></CardBoundary>
      </div>
      {/* (last, so their effects run after the app's own, as when they were the Shell's hooks) */}
      <FreeCamera />
      <PublishedLayout app={appRef} thumb={thumb} />
    </>
  );
}
