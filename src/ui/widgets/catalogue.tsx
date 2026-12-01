// Each widget card's picture: the chart family's own Card (the one a slide's data card mounts, ui/talk/ToolCardBody.tsx), fed the patient on screen instead of a slide's state.
// The list, names and groups are catalogue-list.ts's.
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { latest, patient, useEngine } from '../../engine/index.ts';
import { decompensatedOf } from '../charts/stiff/decompensated.ts';
import { CardFault, RestCtx, RestGate, restOf, useEngineAwake } from '../cards/CardBoundary.tsx';
import { useCardsAway } from './WidgetsLayer.tsx';
import { checkTunes } from './kept-check.ts';
import { ProfileCard } from '../charts/profile/ProfileCard.tsx';
import { LadderNames, LadderStrip } from '../charts/ladder/LaddersCard.tsx';
import { FlowsCard } from '../charts/flows/FlowsCard.tsx';
import { flowsInputOf } from '../charts/flows/parts.ts';
import { LobuleCard } from '../charts/lobule/LobuleCard.tsx';
import { StiffCard } from '../charts/stiff/StiffCard.tsx';
import { ctxOfFp } from '../charts/stiff/context.ts';
import { AbdomenPane } from '../tests/abdomen/AbdomenPane.tsx';
import { LumenCard } from '../charts/lumen/LumenCard.tsx';
import { PathCard } from '../charts/path/PathCard.tsx';
import { VitalsCard } from '../charts/vitals/VitalsCard.tsx';
import { FluidCard } from '../charts/fluid/FluidCard.tsx';
import { PlaneCard } from '../charts/plane/PlaneCard.tsx';
import { ScoresCard } from '../charts/scores/ScoresCard.tsx';
import { liveScoreFacts } from './scores-live.ts';
import { isChartFp, isParams, type Fp, useHealthyFp, useLiveFp, usePatientKey, usePinnedFp, usePinnedName } from './live.ts';
import type { CardId } from './catalogue-list.ts';
import { DEFAULT_TUNE, useWidgets } from './store.ts';
import { HvpgPicture, InstrumentPicture, ZonesPicture, type InstrumentId } from './instruments.tsx';
import { WatchPicture } from './watch.tsx';
import { StentPicture } from './stent.tsx';
import { lazyRetry } from '../../boot/lazy-retry.ts';
import { LazyBoundary } from '../shell/LazyBoundary.tsx';

// (the two Decide cards that ask the engine "what next": read in when one is first shown, as the Closest trial card is)
const Treatments = lazyRetry(() => import('./decide.tsx').then((m) => ({ default: m.TreatmentsPicture })));
const Around = lazyRetry(() => import('./around.tsx').then((m) => ({ default: m.AroundPicture })));
const WhatIf = lazyRetry(() => import('./decide.tsx').then((m) => ({ default: m.WhatIfPicture })));
import { PlanePicture, SaagPicture, ThenNowPicture } from './pictures.tsx';
export { CARD_FAULT, CardFault, CardFaultNote } from '../cards/CardBoundary.tsx';

// (the settings the cards' backs kept on this device, checked once the cards' code is in and before any card or back draws: one an older build saved that is no longer a choice falls
// back to its default, rec 60, kept-check.ts)
{ const s = useWidgets.getState(), t = checkTunes(s.tune); if (t !== s.tune) useWidgets.setState({ tune: t }); }

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const NO_TOOL = {};
const FROM_MODEL = { model: true };
/** The lymph card reads the live frame's fluid terms, so it follows the model's frames (the others read the fingerprint, which changes only when a printed number does).
 *  It is the Ascites talk's own card (ascites/start, lymph, overrun, balance: `{ kind: 'fluid', window: true, forces: true }`): the day's lymph against the lymphatics'
 *  capacity, the leak, what the peritoneum takes back, and the forces across the sinusoid wall (owner, 1 Dec: "the one we have now sucks; there is one i see in ascites slides that's good"). */
function Fluid() {
  useEngineAwake((s) => s.frames);
  return <FluidCard frame={latest.frame} params={isParams(patient.params) ? patient.params : null} window forces />;
}

const INSTRUMENTS: readonly string[] = ['overtime', 'trend', 'doppler', 'fibroscan', 'endoscopy', 'trials'] satisfies InstrumentId[];
const isInstrument = (id: CardId): id is InstrumentId => INSTRUMENTS.includes(id);
type Still = 'vitals' | 'abdomen' | 'fluid' | 'watch' | 'around' | 'stent' | 'treat' | 'whatif' | InstrumentId;
const STILLS: readonly string[] = ['vitals', 'abdomen', 'fluid', 'watch', 'around', 'stent', 'treat', 'whatif'];
const isStill = (id: CardId): id is Still => STILLS.includes(id) || isInstrument(id);

/** The cards that do not read the fingerprint (their own engine reads, or none). */
function still(id: Still, square: number): ReactNode {
  if (isInstrument(id)) return <InstrumentPicture id={id} square={square} />;
  switch (id) {
    // (the face: the belly, the tap and the drain; serum albumin and diuretics are on its back, Flip.tsx)
    case 'abdomen': return <AbdomenPane square={square} part="face" />;
    case 'vitals': return <VitalsCard tool={NO_TOOL} />;
    case 'fluid': return <Fluid />;
    case 'watch': return <WatchPicture />;
    case 'around': return <LazyBoundary><Around /></LazyBoundary>;
    case 'stent': return <StentPicture />;
    case 'treat': return <LazyBoundary><Treatments /></LazyBoundary>;
    case 'whatif': return <LazyBoundary><WhatIf /></LazyBoundary>;
  }
}

/** Child–Pugh and MELD: the model's albumin and ascites, the labs its back sets (scores-live.ts). */
function ScoresPicture({ f }: { f: Record<string, number | null | undefined> }): ReactNode {
  const labs = useWidgets((s) => s.tune.scores);
  const diur = !!(isParams(patient.params) && (patient.params as { diuretics?: boolean }).diuretics);
  return <ScoresCard facts={liveScoreFacts(labs, num(f.asc), diur)} albumin={num(f.salb)} />;
}

/** The ascites path: the model's grade, diuretics and daily balance (the abdomen card's own reads) with the fingerprint's fluid and TIPS. The patient object is kept while those are the same. */
function AscitesPath({ fp }: { fp: Fp }) {
  const a = (latest.frame?.metrics as { ascites?: { grade?: number; ratePerDay?: number } } | undefined)?.ascites;
  const grade = a?.grade ?? 0, rate = Math.round((a?.ratePerDay ?? 0) / 10) * 10;
  const diur = !!(isParams(patient.params) && (patient.params as { diuretics?: boolean }).diuretics);
  const p = useMemo(() => ({ model: true, grade, diur, rate }), [grade, diur, rate]);
  return <PathCard of="ascites" patient={p} fp={fp} />;
}

/** The first visit path in the gallery: a patient who has already decompensated (the preset's own fact, or the model's ascites at grade 2 or more) is not a first visit with cACLD (rec 72). */
function FirstVisitPath({ fp }: { fp: Fp }) {
  const presetId = useEngine((s) => s.presetId);
  const grade = (latest.frame?.metrics as { ascites?: { grade?: number } } | undefined)?.ascites?.grade ?? 0;
  const decomp = decompensatedOf(presetId, grade);
  const p = useMemo(() => ({ lsm: num(fp.lsm), plt: num(fp.plt), bmi: false, ant: false, decomp }), [fp.lsm, fp.plt, decomp]);
  return <PathCard of="first-visit" patient={p} fp={fp} />;
}

/** The two carvedilol paths in the gallery: they read who the patient is first (the model on carvedilol or not), then the live numbers (Fable rec 66). */
const CARV_ON = { model: true, carv: true }, CARV_OFF = { model: true, carv: false };
function CarvPath({ of, fp }: { of: string; fp: Fp }) {
  const on = !!(isParams(patient.params) && (patient.params as { drugs?: { carvedilol?: boolean } }).drugs?.carvedilol);
  return <PathCard of={of} patient={on ? CARV_ON : CARV_OFF} fp={fp} />;
}

/** The cross-section card: the vessel its back chose (docs/approved/card-edit.md), the main portal vein until then. */
function LumenCardPicture(): ReactNode {
  const vessel = useWidgets((s) => s.tune.lumen?.vessel) ?? DEFAULT_TUNE.lumen.vessel;
  return <LumenCard params={isParams(patient.params) ? patient.params : null} vessel={vessel} />;
}

/** The picture of one card for the patient on screen; while the first frame has not come, nothing (the card waits). `square`: the abdomen's side, px.
 *  Each card fails alone (Fable rec 20): a picture that throws says so in its own card, and the rest of the cards, the gallery and the app go on. Each card draws only while it is seen
 *  (rec 21, cards/CardBoundary.tsx): its live parts rest while a talk is on, while it is off screen, while its back is up, and while it is the gallery's twin of a pinned card. */
export function CardPicture({ id, square }: { id: CardId; square: number }): ReactNode {
  // (away: a talk, or the full-width timeline chart over the band the pinned cards hold; the layer's own away, WidgetsLayer.tsx, rec 61)
  const away = useCardsAway(), pinned = useWidgets((s) => s.pinned.includes(id)), who = usePatientKey();
  // (a card starts resting until it is seen, rec 61: its first draw is a still with the patient's numbers, and nothing runs for it (a sweep, a frame feed) until the browser says it
  // is on screen. Where there is no IntersectionObserver to say so, a card is seen.)
  const canSee = typeof IntersectionObserver === 'function';
  const gate = useMemo(() => { const g = new RestGate(); g.set(away || canSee); return g; }, []);  // eslint-disable-line react-hooks/exhaustive-deps
  // (seen and the face are read off the card around the picture: its box on screen, and its body's face, set by Flip.tsx)
  const [seen, setSeen] = useState(!canSee), [back, setBack] = useState(false), [twin, setTwin] = useState(false);
  const probe = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const card = probe.current?.closest<HTMLElement>('[data-card]'), body = probe.current?.closest<HTMLElement>('[data-face]');
    setTwin(!!card?.classList.contains('in-gallery'));
    const offs: (() => void)[] = [];
    if (body) {
      const face = () => setBack(body.dataset.face === 'back');
      face();
      if (typeof MutationObserver === 'function') { const mo = new MutationObserver(face); mo.observe(body, { attributes: true, attributeFilter: ['data-face'] }); offs.push(() => mo.disconnect()); }
    }
    // (the browser's own clip: a card scrolled out of the gallery or the column, or the column faded off screen, is not intersecting)
    if (card && typeof IntersectionObserver === 'function') {
      const io = new IntersectionObserver((es) => { const e = es[es.length - 1]; if (e) setSeen(e.isIntersecting); });
      io.observe(card); offs.push(() => io.disconnect());
    }
    return () => offs.forEach((o) => o());
  }, []);
  // (set after the render, before the parts' own effects run: a part never draws a frame it should have rested on, and the render never tells another component to render)
  const resting = restOf({ away, seen, back, twin: twin && pinned });
  useLayoutEffect(() => { gate.set(resting); }, [gate, resting]);
  return (
    <RestCtx.Provider value={gate}>
      <CardFault id={id} resetKey={who}><Picture id={id} square={square} /></CardFault>
      <i ref={probe} hidden className="sh-lazymark" />
    </RestCtx.Provider>
  );
}

/** The picture itself, under its card's gate (exported for the node mount test). */
export function Picture({ id, square }: { id: CardId; square: number }): ReactNode {
  const f = useLiveFp(), healthy = useHealthyFp(), pinned = usePinnedFp(), pinnedName = usePinnedName();
  const raw: unknown = f, chart = isChartFp(raw) ? raw : null;
  if (isStill(id)) return still(id, square);
  if (!f || !chart) return null;
  switch (id) {
    // (the moment Compare has pinned: the slide chart's own dotted earlier line, named as Tests' legend names it; owner's pick P1, 1 Dec 2026, docs/approved/widget-cards.md)
    case 'profile': return <ProfileCard fp={chart} healthy={healthy} before={pinned} fromLabel={pinnedName} height={0} />;
    // (the phone's ladder for one patient: the stations named over the patient's line, as the six-case grid draws them; widgets.css shows both strips, which the lifted rules show only in a grid)
    case 'ladder': return <><LadderNames /><LadderStrip fp={chart} healthy={healthy} id="widget" /></>;
    case 'flows': return <FlowsCard of="portal" input={flowsInputOf(chart)} healthy={flowsInputOf(healthy)} />;
    case 'inflow': return <FlowsCard of="inflow" input={flowsInputOf(chart)} healthy={flowsInputOf(healthy)} />;
    case 'lobule': return <LobuleCard p={{ pv: num(f.pv), sin: num(f.sin), cv: num(f.cv) }} />;
    // (the patient as the ring on the Baveno VIII stiffness and platelets plane, as the stiffness talk's data card draws it)
    case 'plane': return <PlaneCard plane="csph" ring={f} />;
    case 'scores': return <ScoresPicture f={f} />;
    case 'stiffness': return <StiffCard lsm={num(f.lsm)} plt={num(f.plt)} ctx={ctxOfFp(f)} note />;
    case 'spleen': return <StiffCard lsm={num(f.ssm)} organ="spleen" ctx={ctxOfFp(f)} note />;
    case 'lumen': return <LumenCardPicture />;
    case 'path': return <FirstVisitPath fp={f} />;
    // (the two carvedilol paths read the live patient themselves: stiffness for stopping it, blood pressure for holding it; path-algos patientFor)
    case 'stopcarv': return <CarvPath of="stopcarv" fp={f} />;
    case 'holdcarv': return <CarvPath of="holdcarv" fp={f} />;
    // (the model's own ascites and clot light these two: the card's patient carries `model`, and the path's patientFor reads the fingerprint's ascites, TIPS and clot)
    case 'ascites': return <AscitesPath fp={f} />;
    case 'pvtocc': return <PathCard of="pvtocc" patient={FROM_MODEL} fp={f} />;
    case 'hvpg': return <HvpgPicture fp={f} />;
    case 'zones': return <ZonesPicture fp={f} />;
    case 'flowplane': return <PlanePicture fp={f} pinned={pinned} pinnedName={pinnedName} />;
    case 'saag': return <SaagPicture fp={f} />;
    case 'thennow': return <ThenNowPicture fp={f} pinned={pinned} pinnedName={pinnedName} />;
  }
}
