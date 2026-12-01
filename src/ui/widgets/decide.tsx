// The two Decide cards that answer "what next" for the patient on screen (Fable cards review, recs 31 and 36, owner 1 Dec 2026: /mnt/project-files/reviews/2026-12-01-cards-fable/RECS.md):
//  - What each treatment would do: the slide decks' treatment menu (charts/menu MenuCard), every treatment this patient could get as a dot at the PPG it reaches against the liver flow it costs,
//    the patient as the ring;
//  - What if, one setting swept: the slide decks' curve card (charts/curve CurveCard), PPG and liver flow against the stent's diameter, or HVPG against cirrhosis, the setting chosen on its back.
// Both are the slide's own card fed the live patient (owner 1 Dec 2:34 PM: a gallery card IS the slide's instrument card): the engine works each dot and each point out on
// its worker from a snapshot of the
// model as it stands, the same 'sequence' a slide's card runs from the slide's state (curve/run.ts), so every number is the engine's and has one source. A sweep is asked
// for once the patient has stood still
// for SETTLE_MS (Tests' Tube vs patient, tests/ir/CurvesView.tsx), and again only when the patient, the preset or the day changes. Read in only when one of them is first shown (catalogue.tsx).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { clock } from '../../clock/frame.ts';
import { engine, latest, patient } from '../../engine/index.ts';
import { liveFp } from '../../decks/hp/figure-engine.ts';
import { MenuCard } from '../charts/menu/MenuCard.tsx';
import { CurveCard } from '../charts/curve/CurveCard.tsx';
import type { Fp, RunFn, SlideState } from '../charts/curve/data.ts';
import { paramsId } from '../tests/ir/curves-model.ts';
import { SETTLE_MS } from '../tests/ir/copied/curves-parts.copied.js';
import { useParamsTick } from '../action/params.ts';
import { useLiveFp } from './live.ts';
import { useEngineAwake, useResting } from '../cards/CardBoundary.tsx';
import { DEFAULT_TUNE, useWidgets } from './store.ts';
import { sweepTool, type Sweep } from './decide-tools.ts';
import { sideRun } from '../charts/curve/side-run.ts';

/** Which patient a worked-out answer belongs to: the preset, the settings and the disease clock's day (a new one asks the engine again). */
function patientKey(presetId: string | null | undefined, params: unknown, f: { clock?: string; day?: number } | null | undefined): string {
  const day = f?.clock === 'disease' && Number.isFinite(f.day) ? Math.floor(f.day as number) : 0;
  return `${presetId ?? ''}|${paramsId(params)}|${day}`;
}

/** One snapshot of the patient for both cards (Fable rec 62): the two cards ask for the same patient (`want`) and share one request to the engine, never one each. */
let shared: { want: string; p: Promise<{ id: string; slide: SlideState } | null> } | null = null;
function snapFor(want: string): Promise<{ id: string; slide: SlideState } | null> {
  if (shared?.want === want) return shared.p;
  const p = (async () => {
    let r: unknown;
    try { r = await engine().request({ type: 'snapshot' }); } catch { return null; }
    const snap = (r as { snap?: unknown } | null)?.snap, fp = liveFp();
    return snap && fp ? { id: `widget|${want}`, slide: { fp: fp as Fp, params: patient.params, snap } } : null;
  })();
  shared = { want, p };
  // (a failed ask is not kept: the next one asks again)
  void p.then((v) => { if (!v && shared?.p === p) shared = null; });
  return p;
}

/** The live patient as a slide's state (its fingerprint, settings and a snapshot of the model to start each step from), once it has stood still for SETTLE_MS; null until then. `id` names it in the
 *  cards' kept results, so the same patient is never worked out twice. Nothing is asked while the card rests (rec 61): a card below the fold, turned over, or away asks for nothing, and
 *  so starts no sweep, until it is seen. */
export function useLiveSlide(): { id: string; slide: SlideState } | null {
  useParamsTick((s) => s.tick);
  // (the frames are watched for the disease clock's day only: the key is a string, so a beat that changes nothing it names renders nothing)
  const want = useEngineAwake((s) => { void s.frames; return patientKey(s.presetId, patient.params, latest.frame); });
  const resting = useResting();
  const [got, setGot] = useState<{ id: string; slide: SlideState } | null>(null);
  const tok = useRef(0);
  const have = got?.id === `widget|${want}`;
  useEffect(() => {
    if (resting || have) return undefined;
    const my = ++tok.current;
    const t = clock.after(() => { void snapFor(want).then((v) => { if (v && my === tok.current) setGot(v); }); }, SETTLE_MS);
    return () => clock.cancel(t);
  }, [want, resting, have]);
  return got;
}

/** Rec 31: every treatment this patient could get (the menu's own rules on the patient's settings), each a dot the engine worked out from the patient as they stand. */
export function TreatmentsPicture(): ReactNode {
  const live = useLiveSlide();
  return <MenuCard slide={live?.slide ?? null} id={live?.id ?? 'widget|waiting'} />;
}

/** Rec 36: one setting swept for this patient, the others as they stand; the setting is the card's back's (Flip.tsx WhatIfBack). The tick follows the patient while the sweep stands. */
export function WhatIfPicture(): ReactNode {
  const sweep = (useWidgets((s) => s.tune.whatif?.sweep) ?? DEFAULT_TUNE.whatif.sweep) as Sweep;
  const live = useLiveSlide(), fp = useLiveFp();
  const tool = useMemo(() => sweepTool(sweep, live?.slide.params ?? patient.params), [sweep, live]);
  const now = useMemo(() => (fp ? { params: patient.params, fp: fp as Fp } : null), [fp]);
  // (each point starts again from the patient's own snapshot, so the sweep is cut over the sweep engines (three on a Mac, one on a phone);
  // the slide decks' chained sweeps keep their chain, side-run.ts)
  const run = useMemo<RunFn | undefined>(() => {
    if (!live) return undefined;
    return (steps, from) => sideRun(steps.map((s) => ({ ...(s as object), restart: true })), from === undefined ? live.slide.snap : from);
  }, [live]);
  return <CurveCard tool={tool} slide={live?.slide ?? null} live={now} id={live ? `${live.id}|${sweep}` : undefined} run={run} />;
}
