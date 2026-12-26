// The chart of a slide's data card: the slide's `tool: { kind, … }` (criteria, path, profile, curve, course, fluid, stent, lumen, flows, plane, trial, forest, saag, trace, shift,
// evgraph, stiffness) or its `visual` (plane, ladders, allpatients) mounted as the chart Card that draws it, from the slide's own state in the talk (the `ctx`: its fingerprint,
// parameters, the healthy patient, the slides before it). The card is the one the chart batch built (src/ui/charts/*/…Card.tsx): this file only gives it its inputs.
// An instrument that reads the live model (the Tests devices: Doppler, HVPG monitor, FibroScan, abdomen, readouts) is mounted in the Tests pane's own components.
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { slidePlot } from '../layout/card-size.ts';
import type { Deck, Slide } from '../../decks/schema.ts';
import { CHART_VISUALS } from '../../decks/charts.ts';
import { ChartEnv } from '../charts/Chart.tsx';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { useStates } from '../../decks/hp/calc.ts';
import { changes } from '../../decks/hp/numbers.ts';
import type { CopiedSlide } from '../../decks/hp/types.ts';
import type { ToolKind, ToolOf } from '../../decks/hp/tool-spec.ts';
import { latest, patient, useEngine } from '../../engine/index.ts';
import { hvpgBesideStent } from '../../engine/hv-flag.ts';
import { mergeStates } from '../charts/baked/view.ts';
import { bakedHealthy } from '../charts/baked/store.ts';
import { healthyFp, beforeOf } from '../charts/profile/data.ts';
import { useShown } from './shown-state.ts';
import { flowStartOf, stateBefore } from './flow-start.ts';
import { CriteriaCard } from '../charts/criteria/CriteriaCard.tsx';
import { PathCard } from '../charts/path/PathCard.tsx';
import { ProfileCard } from '../charts/profile/ProfileCard.tsx';
import { catheterBlocked } from '../charts/profile/model.ts';
import { MenuCard } from '../charts/menu/MenuCard.tsx';
import { CurveCard, warmCurve } from '../charts/curve/CurveCard.tsx';
import type { SlideState } from '../charts/curve/data.ts';
import { FluidCard, type FluidCardProps } from '../charts/fluid/FluidCard.tsx';
import { StentCard } from '../charts/stent/StentCard.tsx';
import { LumenCard } from '../charts/lumen/LumenCard.tsx';
import { ghostThrombus } from '../charts/lumen/model.ts';
import { FlowsCard } from '../charts/flows/FlowsCard.tsx';
import { flowsInputOf } from '../charts/flows/parts.ts';
import { PlaneCard } from '../charts/plane/PlaneCard.tsx';
import { loadPoints, planeRows, pointsSync, trailStops } from '../charts/plane/data.ts';
import { withPatient, type PlaneSpec } from '../charts/plane/model.ts';
import { TrialCard, PressureCard, TrialPairCard } from '../charts/trial/TrialCard.tsx';
import { ForestCard } from '../charts/forest/ForestCard.tsx';
import { StudyCard } from '../charts/study/StudyCard.tsx';
import { studyOf } from '../../decks/study.ts';
import { TraceCard } from '../charts/trace/TraceCard.tsx';
import { chainFor, citedHvpg, traceProps, type TalkState } from '../charts/trace/data.ts';
import { ShiftCard } from '../charts/shift/ShiftCard.tsx';
import { shiftData, stateOfStep, shiftTrail } from '../charts/shift/data.ts';
import type { ShiftSlide } from '../charts/shift/model.ts';
import type { TalkSlide } from '../charts/trace/model.ts';
import { LaddersCard } from '../charts/ladder/LaddersCard.tsx';
import { AllPatientsCard } from '../charts/small/AllPatientsCard.tsx';
import { WallsCard } from '../charts/walls/WallsCard.tsx';
import { RankedCard } from '../charts/ranked/RankedCard.tsx';
import { ghostOf } from './ghost.ts';
import { claimSlide, claimSlideOptions, holdSlideDevices } from './slide-claim.ts';
import { StiffCard } from '../charts/stiff/StiffCard.tsx';
import { ctxOf as stiffCtxOf } from '../charts/stiff/context.ts';
import { ScoresCard } from '../charts/scores/ScoresCard.tsx';
import { scoresUnderCriteria } from '../charts/scores/slides.ts';
import { VitalsCard } from '../charts/vitals/VitalsCard.tsx';
import { FlowsheetCard } from '../charts/vitals/FlowsheetCard.tsx';
import { LobuleCard } from '../charts/lobule/LobuleCard.tsx';
import { engine } from '../../engine/index.ts';
import { FlowTimeCard } from '../charts/flowtime/FlowTimeCard.tsx';
import { refsOf } from '../charts/flowtime/model.ts';
import type { FlowView, Trail } from '../charts/flowtime/model.ts';
import { SaagCard } from '../charts/saag/SaagCard.tsx';
import { EvGraphCard } from '../charts/evgraph/EvGraphCard.tsx';
import { paperOf } from './paper-cards.ts';
import { notesOf } from '../charts/baked/notes.ts';
import { evRunFor, restoreEvRun } from '../charts/evgraph/live.ts';
import type { LumenParams } from '../charts/lumen/model.ts';
import type { FluidParams } from '../charts/fluid/data.ts';
import { partBaseOf } from '../../decks/overlay.ts';
import { partState } from './part-state.ts';
import { eventGraphOf, EvRun } from '../charts/evgraph/model.ts';
import { evBounds } from '../charts/evgraph/data.ts';
import { fitTrial, metricsOfFp, trialOf, type Fit } from '../charts/trial/model.ts';
import { useLapse } from '../../decks/hp/lapse.ts';
import { lazyRetry } from '../../boot/lazy-retry.ts';
import { LazyBoundary } from '../shell/LazyBoundary.tsx';
import { useUi } from '../ui-store.ts';
import { layoutOf, isSideways } from '../layout/card-rules.ts';
import { useToolRoomValue } from './tool-room.ts';
import { useRoomFit } from './room-fit.ts';
import { AbdomenPane } from '../tests/abdomen/AbdomenPane.tsx';
import { BeatCard } from '../tests/slide/BeatCard.tsx';
import { setSlidePin } from '../tests/slide/pin.ts';
import { startFeed } from '../tests/feed.ts';
import { useTests } from '../tests/store.ts';
import { setDopplerProbe, useDopplerProbe, type Gate } from '../tests/doppler/probe-state.ts';
import { planOf, type InstrumentKind } from './instruments.ts';
import { paneModule } from './pane-load.ts';
import { useToolPatch, withPatch } from './tool-options.ts';
import { setSliderAt } from './variant-words.ts';
import { movesReadings, sliderStops, valueAt, type WhatIf } from '../../decks/controls.ts';
import type { BankSpec } from '../tests/doppler/shape-bank.ts';
import { HvpgTool } from './HvpgTool.tsx';
import { ReadingTool } from './ReadingTool.tsx';
import '../tests/tests.css';
import { clock } from '../../clock/frame.ts';
const DopplerPane = lazyRetry(() => paneModule('doppler').then((m) => ({ default: m.DopplerPane })));   // (the panes' loaders are pane-load.ts's: the card layer waits for the same fetch before it lets a card in)
import { FibroPaperMap } from '../tests/fibro/print.tsx';
const FibroPane = lazyRetry(() => paneModule('fibroscan').then((m) => ({ default: m.FibroPane })));
const EndoPane = lazyRetry(() => paneModule('endo').then((m) => ({ default: m.EndoPane })));

/** The kinds that draw the live model's frames. */
const FRAMED = new Set(['fluid', 'stent']);

type Rec = Record<string, unknown>;

/** Whether the shown state has the patient on carvedilol (a compare button's own params included: params are the state the model is shown in). */
const onCarvedilol = (params: unknown): boolean => (params as { drugs?: Record<string, unknown> } | null | undefined)?.drugs?.carvedilol === true;

type Fp = Record<string, number | null | undefined>;
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** A trial's fit for the patient a slide stands on (its own state, or the state of the slide the tool names with `at`, and the case facts it gives). */
type Results = ReturnType<typeof useStates.getState>['results'][string] | undefined;
function fitFor(tool: ToolOf<'trial'>, fp: Fp | null, params: unknown, fpOf: (id: string) => Fp | null, results: Results, slides: CopiedSlide[]) {
  const t = trialOf(tool.id);
  const at = typeof tool.at === 'string' ? slides.findIndex((x) => x.id === tool.at) : -1;
  const st = at >= 0 ? results?.[at] : null, f = (st?.fp as Fp | undefined) ?? (at >= 0 ? fpOf(String(tool.at)) : null) ?? fp;
  if (!t || !f) return null;
  const facts = (tool.facts ?? null) as Parameters<typeof fitTrial>[3];
  try { return (fitTrial(t, metricsOfFp(f), (st?.params ?? params) ?? null, facts) as Fit | null) ?? null; } catch { return null; }
}

/** One slide's inputs: its own state, the healthy patient, and the deck's other states by slide id. */
function useEnv(deck: Deck, i: number) {
  const copied = copiedOf(deck.id)!;
  const live = useStates((s) => s.results[deck.id]);
  // (every state the second engine has not yet worked out is the baked one, so no chart waits on the worker for its readings: charts/baked/view.ts)
  const results = useMemo(() => mergeStates(deck.id, live) as typeof live, [deck.id, live]);
  const [healthy, setHealthy] = useState<Fp | null>(() => bakedHealthy() as Fp | null);
  useEffect(() => { let on = true; void healthyFp().then((h) => { if (on) setHealthy(h as Fp | null); }); return () => { on = false; }; }, []);
  const cs = copied.slides[i] as CopiedSlide;
  // the patient a compare button has put the model in, if one is pressed: every chart of the slide reads it, as the words, the tiles and the figure do (shown-state.ts)
  // (a later part of a split slide reads the lapse of the part it stands on: part-state.ts)
  const shown = useShown(deck.id, results), ids = useMemo(() => copied.slides.map((x) => String(x.id)), [copied]);
  const st = partState(deck.id, ids, i, shown);
  const fpOf = (id: string): Fp | null => { const j = copied.slides.findIndex((x) => x.id === id); return (results?.[j]?.fp as Fp | undefined) ?? null; };
  return { copied, cs, st, fp: (st?.fp ?? null) as Fp | null, params: st?.params, healthy, results, fpOf };
}

/** The live patient's parameters as the lumen and Starling cards read them. */
const isParams = (x: unknown): x is LumenParams & FluidParams => !!x && typeof x === 'object';

/** A slide's data card: its chart, showing the slide's own state. */
export function ToolCard({ deck, slide }: { deck: Deck; slide: Slide }): ReactNode {
  const i = deck.slides.findIndex((s) => s.id === slide.id);
  if (i < 0 || !copiedOf(deck.id)) return null;
  return <Mounted deck={deck} slide={slide} i={i} />;
}

function Mounted({ deck, slide, i }: { deck: Deck; slide: Slide; i: number }): ReactNode {
  const env = useEnv(deck, i);
  const vpw = useUi((x) => x.vp.w), vph = useUi((x) => x.vp.h);
  const room = useToolRoomValue() || undefined;   // (the room the data card leaves this picture, --pz-room: the path card and the plane keep inside it)
  const { copied, cs, st, fp, params, healthy, results, fpOf } = env;
  const tool = (cs.tool ?? {}) as Rec, onDrug = onCarvedilol(params);
  // (the slide's own spec as the kind the switch below is on: each case names it, so a field it reads is checked)
  const spec = <K extends ToolKind>(): ToolOf<K> => cs.tool as ToolOf<K>;
  const kind = slide.visual && (CHART_VISUALS as readonly string[]).includes(slide.visual) ? `visual:${slide.visual}` : String(tool.kind ?? '');
  const forward = useRef(useUi.getState().dir > 0).current;   // (stepped onto from the slide before: a tracing that takes its readings one Next at a time starts at the first)
  // (only the charts of the live model follow its frames: any other kind re-rendered on every frame for nothing, and every fresh object it handed down redrew its chart)
  useEngine((s) => (FRAMED.has(kind) ? s.frames : 0));
  // (on paper, the slide's own state alone: never the live model's frame, which is whatever the screen shows when Print is pressed)
  const onPaper = !!useContext(ChartEnv)?.print, frame = onPaper ? null : latest.frame;
  // The slide's state as a chart takes it: ONE object while the state is the same. The body re-renders on every engine frame (the live model's charts follow its frames), and a state object made
  // fresh each time made the curve work out its goal again and the chart redraw on every one of them: the card flickered and the main thread never rested (Mohammad, 20 Nov: slide 10/11).
  // lint-ok long-line: as it stood; the line only lost its dead eslint-disable comment; lint-ok unsafe-cast: as it stood; the line only lost its dead eslint-disable comment
  const slideState = useMemo(() => (fp ? { fp: fp, params, base: st?.base, snap: st?.snap, pending: !!(st as { baked?: boolean } | undefined)?.baked } : null), [fp, params, st?.base, st?.snap, st]);
  // the next two slides' curves and courses are worked out while this one is read, so they open drawn
  useEffect(() => {
    const t = clock.after(() => {
      for (let j = i + 1; j <= i + 2 && j < copied.slides.length; j++) {
        const c = copied.slides[j] as CopiedSlide, tl = c.tool, r = results?.[j];
        if (tl?.kind !== 'curve' && tl?.kind !== 'course') continue;
        const from = r?.fp && !(r as { baked?: boolean }).baked ? { fp: r.fp as SlideState['fp'], params: r.params, base: r.base, snap: r.snap } : null;
        warmCurve(tl, from, `${deck.id}/${c.id}`, fpOf);
      }
    }, 700);
    return () => clock.cancel(t);
  }, [i, deck.id, results]);
  const stateOf = useMemo(() => { let last = 0; return copied.slides.map((s, j) => (j === 0 || changes(s as CopiedSlide) ? (last = j) : last)); }, [copied]);
  const before = useMemo(() => beforeOf(tool.from as string | boolean | undefined, { slides: copied.slides, index: i, fp, fpOf }), [tool.from, copied, i, fp, results]);

  switch (kind) {
    case 'criteria': {
      // (the slides that give a case's liver function show its Child–Pugh and MELD under the criteria: charts/scores/slides.ts)
      const sc = slide.scores;
      const card = <CriteriaCard tool={spec<'criteria'>()} fp={fp} />;
      if (!(sc && scoresUnderCriteria(layoutOf(vpw, vph), isSideways(vpw, vph)))) return card;
      return <>{card}<ScoresCard facts={sc} albumin={(fp?.salb as number | null | undefined) ?? null} note={false} /></>;
    }
    case 'scores': return <ScoresCard facts={spec<'scores'>().facts ?? {}} albumin={(fp?.salb as number | null | undefined) ?? null} />;
    // lint-ok unsafe-cast: the same fingerprint cast the chart cards around it make
    case 'path': return <PathCard of={spec<'path'>().of} patient={spec<'path'>().patient ?? null} fp={fp} room={room} onDrug={onDrug} />;
    case 'profile': {
      const { fromLabel, spans } = spec<'profile'>();
      const label = typeof fromLabel === 'string' ? fromLabel : 'Before';
      return <ProfileCard fp={fp} healthy={healthy} before={before} fromLabel={label} spans={spans} hold={!!cs.hold} blocked={catheterBlocked(cs)} room={room} />;
    }
    case 'curve': case 'course': return <CurveCard tool={spec<'curve' | 'course'>()} slide={slideState} fpOf={fpOf} id={`${deck.id}/${slide.id}`} room={room} />;
    case 'menu': return <MenuCard rows={Array.isArray(tool.rows) ? spec<'menu'>().rows! : null} slide={slideState} id={`${deck.id}/${slide.id}`} />;
    case 'fluid': {
      // lint-ok unsafe-cast: the same fingerprint cast the chart cards around it make
      const live = { fp: fp, frame: frame, params: (params ?? patient.params) as FluidParams, compare: (cs.compare as FluidCardProps['compare']) ?? null };
      const t = spec<'fluid'>();
      return <FluidCard {...live} window={!!t.window} forces={!!t.forces} caveat={!!t.caveat} only={t.only === 'forces' || t.only === 'day' ? t.only : undefined} />;
    }
    case 'stent': {
      const { vessel, show, lens, color, colorSwitch, pick, panels, to, max, gate } = spec<'stent'>();
      const options = { vessel, show, lens, color, colorSwitch: colorSwitch !== false, pick, panels, to, max, gate };
      return <StentCard {...options} fp={fp} frame={frame} params={params ?? patient.params} />;
    }
    case 'lumen': {
      const t = spec<'lumen'>(), vessel = t.vessel ?? 'PV_TRUNK';
      const was = typeof t.was === 'string' ? results?.[copied.slides.findIndex((x) => x.id === t.was)]?.params : null;
      const ghost = typeof t.was === 'string' ? ghostThrombus(was, vessel) : null;
      return <LumenCard params={((x) => (isParams(x) ? x : null))(params ?? patient.params)} vessel={vessel} site={t.site ?? null} name={t.name ?? null} ghost={ghost} />;
    }
    // (the slide's own fingerprint, as tool-flows reads it (fp.at.Q): never the live frame, whose flows pulse with every beat and made the bar jump between 57 % and 81 %)
    case 'flows': return <FlowsCard of={tool.of === 'inflow' ? 'inflow' : 'portal'} input={flowsInputOf(fp)} healthy={flowsInputOf(healthy)} />;
    case 'plane': return <PlaneCard plane={spec<'plane'>().plane} ring={withPatient(fp, spec<'plane'>().patient)} stops={trailStops(spec<'plane'>().trail, fpOf) ?? undefined} />;
    case 'trial': {
      // A trial card never carries the HVPG scale (Mohammad, 3 Dec 2026, Varices 9: "wtf is that HVPG bar"; the slide's HVPG is in the header row). The scale stands
      // alone on a beta-blocker slide with no trial (the Treatment talk): the slide's own HVPG, and the one its change started from.
      // (a card cut at a row onto two slides where it cannot stand whole: screen-cuts.ts `tools`)
      const t = spec<'trial'>();
      const only = t.only === 'who' || t.only === 'result' ? t.only : undefined;
      if (typeof t.id === 'string') return <TrialCard id={t.id} fit={fitFor(t, fp, params, fpOf, results, copied.slides as CopiedSlide[])} head only={only} />;
      return t.pressure ? <PressureCard pressure={{ from: num(refOf(cs, i, copied.slides as CopiedSlide[], fpOf, stateOf)?.hvpg), to: num(fp?.hvpg) }} /> : null;
    }
    case 'trialpair': {
      const { ids, ask, rows } = spec<'trialpair'>();
      return <TrialPairCard ids={ids} ask={typeof ask === 'string' ? ask : undefined} rows={Array.isArray(rows) ? rows : undefined} />;
    }
    case 'flowtime': {
      // (the days were lived from the state before the slide that lives them, which for a later part of a cut slide is not the slide before it)
      const slides = copied.slides as CopiedSlide[], lived = slides[stateOf[i]!]!, from = slides[stateBefore(stateOf, i)];
      const t = spec<'flowtime'>();
      const before = (t.delta ?? (cs as Rec).delta) == null ? null
        : flowStartOf(t.clock === 'days' && !lived.preset, from ? fpOf(from.id) : null, refOf(cs, i, slides, fpOf, stateOf));
      return <FlowTime fpOf={fpOf} deck={deck} slide={slide} i={i} tool={t} trail={(st?.trail as Trail | undefined) ?? null} before={before} />;
    }
    case 'saag': {
      const { of = cs.of as ToolOf<'saag'>['of'], extra = [], own = null } = spec<'saag'>();
      const rows = (of ?? []).map((o) => {
        const x = typeof o === 'string' ? { id: o } as Exclude<typeof o, string> : o;
        return { id: x.id, name: x.name ?? x.title ?? deck.slides.find((s) => s.id === x.id)?.title ?? x.id ?? '', short: x.short, f: x.id ? fpOf(x.id) : null };
      });
      return <SaagCard rows={rows} extra={extra} own={own} room={room} />;
    }
    case 'evgraph': return <EvGraph runKey={`${deck.id}/${slide.id}`} cs={cs} fp={fp} before={results?.[i]?.before as { fp: Fp } | undefined} opened={i > 0 ? ((results?.[i - 1]?.fp as Fp | undefined) ?? null) : null} />;
    case 'vitals': {
      const course = spec<'vitals'>().course;
      if (!course) return <VitalsCard tool={tool} fp={fp} />;
      // (the step now: the course's last slide the talk has reached, so a slide that shares another's state keeps its column)
      const at = course.map(([id]) => copied.slides.findIndex((x) => x.id === id));
      const reached = at.reduce((best, j, n) => (j >= 0 && j <= i ? n : best), 0);
      const moments = course.map(([id, name], n) => ({ name, fp: n === reached && fp ? fp : fpOf(id) }));
      const { pressures, target, later } = spec<'vitals'>(), stepKey = `${deck.id}/${slide.id}`;
      // (the procedure is on the slide's copy, not on the deck's own)
      const said = { lineAhead: slide.lineAhead, aheadUntil: slide.aheadUntil, procedure: (cs as { procedure?: unknown }).procedure };
      return <FlowsheetCard moments={moments} now={reached} pressures={!!pressures} target={!!target} later={!!later} room={room} slide={said} stepKey={stepKey} />;
    }
    // (across the lobule: the shown state's portal vein, mid-sinusoid and central vein, the stations the 3D lobule reads)
    case 'lobule': return <LobuleCard p={{ pv: num(fp?.pv), sin: num(fp?.sin), cv: num(fp?.cv) }} rest={spec<'lobule'>().view} />;
    // (a paper: every fact is the slide's own tool, read once; the question that comes before it keeps the finding back, ui/cards/StudyAsk.tsx)
    case 'study': return ((s) => (s ? <StudyCard study={s} /> : null))(studyOf(tool));
    case 'forest': return <ForestCard ids={spec<'forest'>().ids ?? []} />;
    case 'stiffness': return <StiffCard lsm={(fp?.lsm as number | null | undefined) ?? null} plt={(fp?.plt as number | null | undefined) ?? null} ctx={stiffCtxOf(fp, null)} note />;
    case 'trace':
      // beat by beat: the live record on EKG paper, the numbers the slide's own, the state before its event as two dotted lines (pressure-time.js on a slide)
      {
        const t = spec<'trace'>();
        if (t.range === 'beats') {
          const before = (refOf(cs, i, copied.slides, fpOf, stateOf)) ?? null;
          const recorded = onPaper ? notesOf(deck.id)?.beats[slide.id] ?? null : null;
          const deltaLabel = typeof t.deltaLabel === 'string' ? t.deltaLabel : undefined;
          return <BeatCard fp={fp} before={before} deltaLabel={deltaLabel} ekg={t.ekg !== false} bp={t.bp === true} recorded={recorded} />;
        }
        const states = (results ?? []).map((r) => r && { fp: r.fp as TalkState['fp'], params: r.params });
        return <TraceCard chain={chainFor(copied.slides as TalkSlide[], stateOf, states, i, t)} {...traceProps(t)} cited={citedHvpg(copied.slides, stateOf, cs.line)} room={room} />;
      }
    case 'shift': return <Shift deck={deck} i={i} lit={(cs.key as string[] | undefined) ?? undefined} live={fp} />;
    case 'visual:plane': return <PlaneVisual deck={deck} cs={cs} fpOf={fpOf} />;
    case 'visual:ladders': return <LaddersCard slide={cs} deck={copied} />;
    case 'visual:allpatients': return <AllPatientsCard slide={cs} deck={copied} />;
    case 'visual:walls': return <WallsCard only={(cs as Rec).panel} />;
    case 'visual:ranked': return <RankedVisual deck={deck} cs={cs} fpOf={fpOf} />;
    case 'doppler': case 'fibroscan': case 'abdomen': case 'hvpg': case 'scope': {
      const ghost = ghostOf(cs, i, copied.slides, fpOf, stateOf);
      return <>{ghost ? <p className="pz-ghost"><span>{ghost.label}</span><b>{ghost.value}</b></p> : null}
        {kind === 'hvpg' ? <HvpgTool fp={fp as Rec | null} cath={cs.cath} catheter={!!spec<'hvpg'>().catheter} forward={forward} rewedge={!!spec<'hvpg'>().rewedge} /> : <Instrument
          kind={kind as InstrumentKind} tool={tool} slideKey={`${deck.id}/${slide.id}`} fp={fp} cs={cs}
          whatIf={slide.controls?.whatIf} own={results?.[i] as { base?: unknown; params?: unknown } | undefined}
        />}</>;
    }
    case 'reading': return <ReadingTool procedure={cs.procedure} of={tool.of} fp={fp as Rec | null} slideKey={`${deck.id}/${slide.id}`} />;
    default: return null;
  }
}

/** A Tests-card instrument as a slide's data card: the pane of the Tests card, sized to the card's width. It reads the live model; the slide's vessel, gate and organ are set when it comes up
 *  (ui/talk/instruments.ts says what each kind reads of the slide's tool), and a compare button or slider that moves one option of it is laid over the slide's own (tool-options.ts). */
/** The state the slide's change started from: its delta (true: the slide before's state; a slide's id: that one's), presenter-question.js refOf. */
function refOf(cs: CopiedSlide, i: number, slides: CopiedSlide[], fpOf: (id: string) => Fp | null, stateOf: readonly number[]): Fp | null {
  const tool = (cs.tool ?? {}) as Rec;
  const d = tool.delta != null ? tool.delta : (cs as Rec).delta ?? (i > 0 && !(cs as Rec).preset && changes(cs) ? true : null);
  if (d === true) { const from = slides[stateBefore(stateOf, i)]; return from ? fpOf(from.id) : null; }
  return typeof d === 'string' ? fpOf(d) : null;
}

function Instrument({ kind, tool, slideKey, fp, cs, whatIf, own }: { kind: InstrumentKind; tool: Rec; slideKey: string; fp: Fp | null; cs: CopiedSlide; whatIf?: WhatIf; own?: { base?: unknown; params?: unknown } }) {
  const w = useUi((s) => s.vp.w), vh = useUi((s) => s.vp.h), paper = !!useContext(ChartEnv)?.print;
  // (what a back on this slide's card has set: Doppler's display, window and flow, FibroScan's organ)
  const patched = useToolPatch((s) => s.patch), patchKey = useToolPatch((s) => s.key);
  const opts = useMemo(() => withPatch(tool, slideKey, { key: patchKey, patch: patched }), [tool, slideKey, patchKey, patched]);
  const plan = useMemo(() => planOf(kind, tool), [kind, tool]);
  useEffect(() => { startFeed(); }, []);
  // a what-if slider on a Doppler slide: the trace reshapes with it, from the engine's own beats at values of it (shape-bank.ts); it starts from the slide's own value each time the card comes up
  useLayoutEffect(() => { setSliderAt(null); }, [slideKey]);
  const bank = useMemo<BankSpec | null>(() => {
    const vessel = plan.doppler?.vessel;
    if (kind !== 'doppler' || !whatIf || !movesReadings(whatIf) || !own?.base || !vessel) return null;
    return { key: slideKey, vessel, base: own.base, paths: whatIf.paths, stops: sliderStops(whatIf), start: valueAt(own.params, whatIf.paths[0]!) ?? whatIf.min };
  }, [kind, whatIf, own?.base, own?.params, plan, slideKey]);
  // the slide's own options are set whenever it is shown, and a button's patch is gone with it ("set to the slide's options again whenever the slide is shown")
  // (a layout effect: the pane re-renders with the slide's own options before the first paint and before the card is measured again, never a frame of the store's defaults first: liver as spleen)
  // (the Tests card's own vessel, gate and organ are given back when the last instrument slide leaves, and a leaving card never clears the arriving card's options: slide-claim.ts)
  useLayoutEffect(() => claimSlideOptions(() => {
    if (plan.doppler) { setDopplerProbe(plan.doppler.vessel); useDopplerProbe.getState().setGate((plan.doppler.gate as Gate | null) ?? null); }
    if (plan.organ) useTests.getState().setFibro(plan.organ);
  }, () => useToolPatch.getState().set('', null)), [plan, slideKey]);
  // the instrument's own device on the figure while its card is up: the ultrasound probe on the slide's vessel (none on the EUS slide, probe: 'scope': the scope is the probe), the FibroScan probe on
  // the organ, the scope down the esophagus. bind-tests.ts keeps them on whatever the Tests card does; they leave with the slide.
  const figure = !!plan.doppler?.figure, fibro = !!plan.organ, scope = !!plan.scope, points = !!plan.doppler?.points;
  // (a card that is leaving unmounts after the one that came in has mounted: its cleanup must not take the new slide's device off the figure, slide-claim.ts)
  useEffect(() => holdSlideDevices({ doppler: figure, fibro, endoscope: scope, points }), [figure, fibro, scope, points]);
  // the slide's own numbers for the pane: the settled state its tiles and words show, not the beat-to-beat live value
  useLayoutEffect(() => { setSlidePin(fp); }, [fp]);
  useEffect(() => claimSlide('pin', () => setSlidePin(null)), []);
  const room = useToolRoomValue(), host = useRef<HTMLDivElement>(null);
  const asked = slidePlot(w, vh);   // (the one picture size rule, layout/card-size.ts)
  const fitted = useRoomFit(host, kind === 'scope' ? 0 : room, asked);
  // (the scope is one size on a screen, never fitted to the room the words leave: layout/card-size.ts scopeSide)
  const plot = kind === 'scope' ? slidePlot(w, vh, true) : fitted;   // (every pane on this path is fitted to the card's room, not just asked for 220 px: Endoscopy 3 ran off its card's foot)
  const p = { narrow: w < 470, plot, square: plot, roomy: false };
  // On paper (the lecture notes, rendered to markup): the FibroScan's stiffness bar, the chart the pane draws under its elastogram, from the slide's own reading (the pane's slide pin:
  // the liver's or the spleen's, the platelets when the slide's tiles name them). The elastogram is drawn on the GPU and has no picture on paper.
  if (paper) {
    // (the Doppler: the spectrum the model draws on the recording the build made of this slide's own state, registered by the notes: ui/tests/doppler/print.tsx)
    if (kind === 'doppler') { const [deckId, ...rest] = slideKey.split('/'); return paperOf('doppler')?.({ deckId: deckId!, slideId: rest.join('/'), tool, fp: fp as Rec | null }) ?? null; }
    if (kind !== 'fibroscan') return null;
    const organ = plan.organ ?? 'liver', f = (fp ?? {}) as Rec, v = num(f[organ === 'liver' ? 'lsm' : 'ssm']), plt = num(f.plt);
    const platelets = ((cs.tiles as string[] | undefined) ?? []).includes('plt');
    const bar = <StiffCard lsm={v} plt={organ === 'liver' && platelets ? plt : null} organ={organ} ctx={stiffCtxOf(f, null)} />;
    // (the elastogram first, drawn ahead with the app's shader: fibro/print.tsx; without a reading there is no map)
    return <>{v === null ? null : <FibroPaperMap organ={organ} kpa={v} />}{tool.bar === false ? null : bar}</>;
  }
  return (
    <div className="dock-pane-host" data-instrument={kind} ref={host}>
      <LazyBoundary height={p.plot}>
        {kind === 'doppler' ? <DopplerPane {...p} options={opts} bank={bank} slide /> : kind === 'fibroscan' ? <FibroPane {...p} slide bar={tool.bar !== false} platelets={((cs.tiles as string[] | undefined) ?? []).includes('plt')} /> : kind === 'scope' ? <EndoPane {...p} options={opts} /> : kind === 'abdomen' ? <AbdomenPane square={p.square} /> : null}
      </LazyBoundary>
    </div>
  );
}

/** Two readings over a time-lapse: the slide's days, drawn as they play (the heads follow the lapse's progress), whole once it is done or when it does not play. */
type FlowTimeIn = { deck: Deck; slide: Slide; i: number; tool: ToolOf<'flowtime'>; trail: Trail | null; before: Fp | null; fpOf: (id: string) => Fp | null };
function FlowTime({ deck, slide, i, tool, trail, before, fpOf }: FlowTimeIn) {
  const mine = useLapse((s) => s.key === `${deck.id}/${slide.id}`), d = useLapse((s) => s.d), n = useLapse((s) => s.n);
  const k = slide.lapse?.plays && mine && n ? Math.min(1, d / n) : 1;
  void i;
  const view = before ? { ...(tool.view as FlowView | undefined), before: before as Record<string, number> } : ((tool.view as FlowView | undefined) ?? null);
  return (
    <FlowTimeCard trail={trail} k={k} lines={tool.lines} clock={tool.clock === 'days' ? 'days' : 'meal'}
      given={tool.given ?? null} view={view} rx={Array.isArray(tool.bands) ? tool.bands : undefined}
      refs={refsOf(tool, fpOf)} stented={hvpgBesideStent(fpOf(slide.id))} />
  );
}

/** A procedure's graph: the two readings before the change and where the slide's settled state ends them. */
export function EvGraph({ runKey, cs, fp, before, opened }: { runKey: string; cs: CopiedSlide; fp: Fp | null; before?: { fp: Fp }; opened: Fp | null }) {
  const spec = useMemo(() => eventGraphOf(cs), [cs]);
  const b = spec && fp ? evBounds(spec, opened, { fp: fp, before: before }) : null;
  // (a later part of a cut slide draws the first part's run: one graph across the cut, and its line comes back whole when the part is reached)
  const part = useMemo(() => { const [d, ...rest] = runKey.split('/'), b = partBaseOf(d!, rest.join('/')); return b ? `${d}/${b}` : null; }, [runKey]);
  // (on paper: the run the build made of this procedure's graph, in a run of its own: never the live one the procedure link feeds)
  const env = useContext(ChartEnv), paper = !!env?.print, noted = paper ? notesOf((part ?? runKey).split('/')[0]!)?.ev[(part ?? runKey).split('/').slice(1).join('/')] : undefined;
  // (a step of the procedure on paper, before its change is made: the graph before the change, no run; notes-charts.ts stepCharts)
  const before0 = !!env?.print?.step && !env.print.step.applied;
  const run = useMemo(() => {
    if (!spec) return null;
    if (!paper) return evRunFor(part ?? runKey, spec);
    if (!noted || before0) return null;
    const r = new EvRun(spec.lines);
    r.start();
    for (const [t, a, b] of noted.pts) r.push(t!, a!, b!);
    return r;
  }, [runKey, part, spec, paper, noted, before0]);
  useEffect(() => { if (part && spec) restoreEvRun(part, spec); }, [part, spec]);
  // (the procedure link feeds the run once the change is made: ui/deck/procs-link.ts)
  // The picture's box stands from the first frame, drawn or not: the card is measured and locked with whatever it holds when it lands, and a graph whose numbers had not come (the second engine still working
  // out this slide, or the readings of the slide before) left the card its header alone, 46 px, with the graph clipped away when it came (Ten years 13, capture f23a4c59). The chart's box is as tall as the
  // picture drawn in it (charts.css), so a pending graph draws an empty picture at the height the real one takes (evgraph/frame.ts evPendingFrame): the graph fills it and the card never changes.
  return spec ? <EvGraphCard spec={spec} before={b?.before ?? null} end={b?.end ?? null} run={run} /> : null;
}

/** The change-from-healthy chart: one chart over the deck's states, a state's slot once its slide is reached. */
function Shift({ deck, i, lit, live }: { deck: Deck; i: number; lit?: string[]; live: Record<string, number | null | undefined> | null }) {
  const copied = copiedOf(deck.id)!;
  const lived = useStates((s) => s.results[deck.id]);
  const results = useMemo(() => mergeStates(deck.id, lived) as typeof lived, [deck.id, lived]);
  const data = useMemo(() => shiftData(copied.slides as ShiftSlide[], (j) => (results?.[j] ? stateOfStep(results[j] as Parameters<typeof stateOfStep>[0]) : null), null), [copied, results]);
  void shiftTrail;
  return <ShiftCard stages={data.stages} vals={data.vals} trails={data.trails} at={i} lit={lit} live={live as Record<string, number> | null} />;
}

/** The points a summary visual draws: one for each patient the slide's `of` lists. The rows whose readings are known at once, from the deck's states and the patients baked at build time, are in the
 *  first drawing; only a row not worked out waits. */
function useSummaryPoints(deck: Deck, cs: CopiedSlide, fpOf: (id: string) => Fp | null) {
  const of = cs.of as readonly unknown[] | undefined, slides = deck.slides, fps = fpOf;
  const [points, setPoints] = useState<Awaited<ReturnType<typeof loadPoints>>>(() => pointsSync(of, slides, fps));
  const states = useStates((s) => s.results[deck.id]);
  useEffect(() => {
    let on = true;
    const now = pointsSync(of, slides, fps);
    if (now.length === planeRows(of, slides).length) { setPoints(now); return; }
    void loadPoints(of, slides, fps, engine()).then((p) => { if (on) setPoints(p); }, () => undefined);
    return () => { on = false; };
  }, [deck, cs, states]);
  return points;
}

/** A summary on the plane (visual: 'plane'): one named point for each patient the slide's `of` lists. */
function PlaneVisual({ deck, cs, fpOf }: { deck: Deck; cs: CopiedSlide; fpOf: (id: string) => Fp | null }) {
  const points = useSummaryPoints(deck, cs, fpOf);
  return <PlaneCard plane={cs.plane as PlaneSpec | undefined} points={points} room={useToolRoomValue() || undefined} />;
}

/** The treatments ranked (visual: 'ranked'): the same points the plane reads, drawn as before-and-after rows. */
function RankedVisual({ deck, cs, fpOf }: { deck: Deck; cs: CopiedSlide; fpOf: (id: string) => Fp | null }) {
  return <RankedCard points={useSummaryPoints(deck, cs, fpOf)} />;
}
