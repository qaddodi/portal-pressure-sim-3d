// The widget cards that are instruments (docs/approved/widget-cards.md): the Tests card's own panes (Doppler, FibroScan, Endoscopy), each read in
// by the same loader the Tests card uses (tests/dock/lazy.ts); the slide's beat card (Beat by beat) and trial card (Closest trial, read in on first show); and two
// pictures made here from the chart families' parts: the HVPG catheter's finished tracing at the patient's own
// free and wedged pressures, and the Baveno VIII first-visit zones with the patient's point (the Stiffness talk's "rules" slide, its own words: one source).
// A card puts its device on the figure only while it is the card in use (docs/approved/card-controls.md 2.1: the pressed card, a phone's sheet card);
// none moves the camera (scene/devices/probes/bind-tests.ts).
import { useContext, useEffect, useMemo, type ReactNode } from 'react';
import { RestCtx, RestGate } from '../cards/CardBoundary.tsx';
import { lazyRetry } from '../../boot/lazy-retry.ts';
import { LazyBoundary } from '../shell/LazyBoundary.tsx';
import { LOADERS } from '../tests/dock/lazy.ts';
import { BeatCard } from '../tests/slide/BeatCard.tsx';
import { OverTimePane } from '../tests/trace/OverTimePane.tsx';
import { startFeed } from '../tests/feed.ts';
import { Monitor, type MonSource } from '../tests/ir/Monitor.tsx';
import { hvpgFrame, type TraceSt } from '../tests/ir/hvpg.ts';
import { levelsOf, STEP_T } from '../talk/hvpg-plan.ts';
import { newWave } from '../tests/copied/hvpg-clock.copied.js';
import { CriteriaCard, type CriteriaTool } from '../charts/criteria/CriteriaCard.tsx';
import { STIFFNESS } from '../../decks/rw/copied/stiffness.ts';
import type { Fp } from './live.ts';
import { DEFAULT_TUNE, useWidgets } from './store.ts';
import { hvpgSource } from '../tests/ir/sources.ts';
import { R, busy, hvpgRunning, startHvpg, useRun } from '../tests/ir/run.ts';
import { WIDGET_CARD_PAD, scopeFit, widgetPlot } from '../layout/card-size.ts';
import { CardWidth } from '../layout/slide-scale.ts';
import { useUi } from '../ui-store.ts';
import { WAIT_WORDS } from '../charts/fit.ts';

const DopplerPane = lazyRetry(() => LOADERS.doppler().then((m) => ({ default: m.DopplerPane })));
const EndoPane = lazyRetry(() => LOADERS.endoscopy().then((m) => ({ default: m.EndoPane })));
const FibroPane = lazyRetry(() => LOADERS.fibroscan().then((m) => ({ default: m.FibroPane })));
const ClosestTrial = lazyRetry(() => import('./ClosestTrial.tsx'));

/** the plot the beat card gives the trace pane it turns into (BeatCard h, 250): the reserve's ghost is that pane exactly */
const BEAT_PLOT = 250;
// (a resting gate for a reserve's ghost: it takes no frames and holds no clock)
const ASLEEP = new RestGate(); ASLEEP.set(true);

export type InstrumentId = 'overtime' | 'trend' | 'doppler' | 'fibroscan' | 'endoscopy' | 'trials';

/** A Tests pane as a card: the plot's height and the square from the card's width (a slide's data card asks the same, ui/talk/ToolCardBody.tsx Instrument). */
export function InstrumentPicture({ id, square }: { id: InstrumentId; square: number }): ReactNode {
  // (the panes read the model's record, fed for the page once anything wants it)
  useEffect(() => { startFeed(); }, []);
  const tune = useWidgets((s) => s.tune.doppler), setTune = useWidgets((s) => s.setTune);
  // (the back's own choices, docs/approved/card-controls.md A1: the organ and the view are the card's, not the Tests card's)
  const organ = useWidgets((s) => s.tune.fibroscan?.organ) ?? DEFAULT_TUNE.fibroscan.organ, view = useWidgets((s) => s.tune.endoscopy?.view) ?? DEFAULT_TUNE.endoscopy.view;
  const plot = widgetPlot(square), p = { narrow: true, plot, square: plot };   // (the one picture size rule, layout/card-size.ts)
  // (the scope's disc from the width of the card it stands in, as the slide card's is from its own: layout/card-size.ts scopeFit, rec 42)
  const vp = useUi((v) => v.vp), cardW = useContext(CardWidth), scope = scopeFit(vp.w, vp.h, cardW ?? undefined, cardW == null ? undefined : WIDGET_CARD_PAD).side;
  let pane: ReactNode;
  switch (id) {
    // (the slide's beat card, live: owner's pick B2, 1 Dec 2026; no pinned moment on it)
    // (the card swaps to the trace pane's own layout where the true HVPG is not measurable, Budd–Chiari: the taller of the two stands unseen under it, so the card never changes height, rec 75)
    case 'overtime':
      pane = (
        <div className="wg-twin">
          <div><BeatCard fp={null} /></div>
          <div aria-hidden="true" inert><RestCtx.Provider value={ASLEEP}><OverTimePane plot={BEAT_PLOT} /></RestCtx.Provider></div>
        </div>
      );
      break;
    // (the record since the page began, HVPG, PPG and the pressures against time with each change marked: Tests' Over time pane, Fable rec 34)
    case 'trend': pane = <OverTimePane plot={plot} />; break;
    case 'doppler': pane = <LazyBoundary height={plot}><DopplerPane {...p} tune={tune} onTune={(t) => setTune('doppler', t)} /></LazyBoundary>; break;
    case 'fibroscan': pane = <LazyBoundary height={plot}><FibroPane {...p} organ={organ} /></LazyBoundary>; break;
    // (the slide card's whole round picture, live, with Band at the end of its foot line: A1)
    // (the scope's disc and its words by the one rule the slide card's are (layout/card-size.ts scopeFit, as ToolCardBody asks it), at this card's own width; owner 1 Dec "whenever we fix a
    // card here, should fix it in slides too")
    case 'endoscopy': pane = <LazyBoundary height={scope}><EndoPane narrow plot={scope} square={scope} card view={view} /></LazyBoundary>; break;
    // (the slide's trial card for the trial closest to the patient on screen: owner's pick T1, 1 Dec 2026)
    case 'trials': pane = <LazyBoundary><ClosestTrial /></LazyBoundary>; break;
  }
  return <div className="dock-pane-host" data-instrument={id}>{pane}</div>;
}

/** The HVPG catheter's tracing: finished at the patient's own free and wedged pressures until you press Measure, which runs the catheter on the figure and draws the tracing as it is
 *  taken (the IR measurement the Tests card runs, tests/ir/run.ts: one run, one tracing); its result stays until the patient changes. Measure stands at the end of the card's foot
 *  line (docs/approved/card-controls.md, A1). */
/** The tracing's height on a widget card, px (the Monitor's own box: Cv.tsx usePaneHost gives it this height inline). */
export const HVPG_H = 170;
export function HvpgPicture({ fp }: { fp: Fp }): ReactNode {
  useRun((s) => s.n);
  const lv = levelsOf(fp);
  const key = lv ? `${lv.fhvp.toFixed(1)}|${lv.whvp.toFixed(1)}` : '';
  const src = useMemo<MonSource>(() => {
    const k = {}, st: TraceSt = { ph: 'run', t: STEP_T.result, v: lv, blocked: false, running: false, wave: newWave() };
    const said = lv ? `: free ${lv.fhvp.toFixed(1)}, wedged ${lv.whvp.toFixed(1)}, HVPG ${lv.hvpg.toFixed(1)} mmHg` : '';
    return { id: 'widget-hvpg', label: () => `HVPG catheter tracing${said}`, active: () => false, frame: (w, h) => hvpgFrame(k, st, w, h, `HVPG catheter tracing${said}`) };
  }, [key]);  // eslint-disable-line react-hooks/exhaustive-deps
  // (a run that has started, or its result: the measurement's own tracing; otherwise the finished one)
  const measuring = R.t0 != null || !!R.result, running = hvpgRunning(), off = busy() || !lv;
  // With no wedged and free pressures yet (a patient loading: the model's first frames after a load), the card keeps its whole room, the tracing's box and the foot line with Measure,
  // never its head alone: it had returned nothing, so a card that met it first locked 76 px short and Measure stood past its own edge, under the phone's fold (fold sweep, 1 Dec: 220 px
  // in a 202 px card at 375 x 667 and 390 x 844; 278 px when it lands with its levels). The box says it waits, as every card's picture does (charts/fit.ts WAIT_WORDS).
  return (
    <>
      <div className="pz-mon pz-hvpg dock-pane-host" data-instrument="hvpg">
        {!lv
          ? <div className="chart-box hvpg-box wg-waitline" style={{ height: HVPG_H }} data-chart-waiting="">{WAIT_WORDS}</div>
          : measuring
            ? <Monitor key="run" src={hvpgSource} h={HVPG_H} deps={[R.result, R.blocked]} className="chart-box hvpg-box" />
            : <Monitor key="still" src={src} h={HVPG_H} deps={[key]} className="chart-box hvpg-box" />}
      </div>
      <div className="wg-actline">
        <span className="wg-actw">Catheter from the neck to the right hepatic vein.</span>
        {/* (the button keeps the width of its longest word, so the line never moves: a card never changes size) */}
        <button type="button" className="wg-actb" disabled={off} onClick={startHvpg}>
          <span>{running ? 'Measuring' : R.result ? 'Measure again' : 'Measure'}</span><span aria-hidden="true">Measure again</span>
        </button>
      </div>
    </>
  );
}

// the Stiffness talk's "rules" slide: Baveno VIII 1.15, 1.16, 1.19 as the zones of LSM and platelets
const RULES = (STIFFNESS.slides.find((s) => s.id === 'rules')?.tool ?? null) as CriteriaTool | null;
/** Baveno VIII at a first visit: the three zones of stiffness and platelets, with the patient on screen as the point. */
export function ZonesPicture({ fp }: { fp: Fp }): ReactNode {
  return RULES ? <CriteriaCard tool={RULES} fp={fp} /> : null;
}
