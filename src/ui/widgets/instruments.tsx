// The widget cards that are instruments (docs/approved/widget-cards.md): the Tests card's own panes (Doppler, FibroScan, Endoscopy), each read in
// by the same loader the Tests card uses (tests/dock/lazy.ts); the slide's beat card (Pressures over time) and trial card (Closest trial, read in on first show); and two
// pictures made here from the chart families' parts: the HVPG catheter's finished tracing at the patient's own
// free and wedged pressures, and the Baveno VIII first-visit zones with the patient's point (the Stiffness talk's "rules" slide, its own words: one source).
// None of them puts a device on the figure or moves its camera: the devices follow the Tests card and a slide's instrument only (scene/devices/probes/bind-tests.ts).
import { useEffect, useMemo, type ReactNode } from 'react';
import { lazyRetry } from '../../boot/lazy-retry.ts';
import { LazyBoundary } from '../shell/LazyBoundary.tsx';
import { LOADERS } from '../tests/dock/lazy.ts';
import { BeatCard } from '../tests/slide/BeatCard.tsx';
import { startFeed } from '../tests/feed.ts';
import { Monitor, type MonSource } from '../tests/ir/Monitor.tsx';
import { hvpgFrame, type TraceSt } from '../tests/ir/hvpg.ts';
import { levelsOf, STEP_T } from '../talk/hvpg-plan.ts';
import { newWave } from '../tests/copied/hvpg-clock.copied.js';
import { CriteriaCard, type CriteriaTool } from '../charts/criteria/CriteriaCard.tsx';
import { STIFFNESS } from '../../decks/rw/copied/stiffness.ts';
import type { Fp } from './live.ts';
import { useWidgets } from './store.ts';
import { widgetPlot } from '../layout/card-size.ts';

const DopplerPane = lazyRetry(() => LOADERS.doppler().then((m) => ({ default: m.DopplerPane })));
const EndoPane = lazyRetry(() => LOADERS.endoscopy().then((m) => ({ default: m.EndoPane })));
const FibroPane = lazyRetry(() => LOADERS.fibroscan().then((m) => ({ default: m.FibroPane })));
const ClosestTrial = lazyRetry(() => import('./ClosestTrial.tsx'));

export type InstrumentId = 'overtime' | 'doppler' | 'fibroscan' | 'endoscopy' | 'trials';

/** A Tests pane as a card: the plot's height and the square from the card's width (a slide's data card asks the same, ui/talk/ToolCardBody.tsx Instrument). */
export function InstrumentPicture({ id, square }: { id: InstrumentId; square: number }): ReactNode {
  // (the panes read the model's record, fed for the page once anything wants it)
  useEffect(() => { startFeed(); }, []);
  const tune = useWidgets((s) => s.tune.doppler), setTune = useWidgets((s) => s.setTune);
  const plot = widgetPlot(square), p = { narrow: true, plot, square: plot };   // (the one picture size rule, layout/card-size.ts)
  let pane: ReactNode;
  switch (id) {
    // (the slide's beat card, live: owner's pick B2, 1 Dec 2026; no pinned moment on it)
    case 'overtime': pane = <BeatCard fp={null} />; break;
    case 'doppler': pane = <LazyBoundary height={plot}><DopplerPane {...p} tune={tune} onTune={(t) => setTune('doppler', t)} /></LazyBoundary>; break;
    case 'fibroscan': pane = <LazyBoundary height={plot}><FibroPane {...p} /></LazyBoundary>; break;
    case 'endoscopy': pane = <LazyBoundary height={plot}><EndoPane {...p} /></LazyBoundary>; break;
    // (the slide's trial card for the trial closest to the patient on screen: owner's pick T1, 1 Dec 2026)
    case 'trials': pane = <LazyBoundary><ClosestTrial /></LazyBoundary>; break;
  }
  return <div className="dock-pane-host" data-instrument={id}>{pane}</div>;
}

/** The HVPG catheter's tracing, finished: the free pressure, the balloon up and the wedge, the gradient, at the patient's own levels. It is not a measurement: nothing travels on the figure. */
export function HvpgPicture({ fp }: { fp: Fp }): ReactNode {
  const lv = levelsOf(fp);
  const key = lv ? `${lv.fhvp.toFixed(1)}|${lv.whvp.toFixed(1)}` : '';
  const src = useMemo<MonSource>(() => {
    const k = {}, st: TraceSt = { ph: 'run', t: STEP_T.result, v: lv, blocked: false, running: false, wave: newWave() };
    const said = lv ? `: free ${lv.fhvp.toFixed(1)}, wedged ${lv.whvp.toFixed(1)}, HVPG ${lv.hvpg.toFixed(1)} mmHg` : '';
    return { id: 'widget-hvpg', label: () => `HVPG catheter tracing${said}`, active: () => false, frame: (w, h) => hvpgFrame(k, st, w, h, `HVPG catheter tracing${said}`) };
  }, [key]);  // eslint-disable-line react-hooks/exhaustive-deps
  if (!lv) return null;
  return <div className="pz-mon pz-hvpg dock-pane-host" data-instrument="hvpg"><Monitor src={src} h={170} deps={[key]} className="chart-box hvpg-box" /></div>;
}

// the Stiffness talk's "rules" slide: Baveno VIII 1.15, 1.16, 1.19 as the zones of LSM and platelets
const RULES = (STIFFNESS.slides.find((s) => s.id === 'rules')?.tool ?? null) as CriteriaTool | null;
/** Baveno VIII at a first visit: the three zones of stiffness and platelets, with the patient on screen as the point. */
export function ZonesPicture({ fp }: { fp: Fp }): ReactNode {
  return RULES ? <CriteriaCard tool={RULES} fp={fp} /> : null;
}
