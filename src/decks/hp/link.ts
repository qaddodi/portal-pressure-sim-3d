// A talk whose numbers come from each slide's own state (`numbers: 'states'`): the readings the cards print are the state of the slide on show (and of the slides its
// `{key@slide}` words name), and the figure eases to that slide's state in the live engine. The states are computed off screen (calc.ts), so a slide never shows a half-made one.
import { sendEngine } from '../../engine/boot.ts';
import { useEngine, onFrame, patient } from '../../engine/store.ts';
import { setLiveSlide } from '../../ui/talk/slide-live.ts';
import { useSlidePin } from '../../ui/tests/slide/pin.ts';
import { liveFp, tenthsKey } from './figure-engine.ts';
import { useUi, type Readings } from '../../ui/ui-store.ts';
import { tokensOf } from '../../ui/text/tokens.ts';
import type { Deck } from '../schema.ts';
import { ensureStates, useStates } from './calc.ts';
import { setFigurePending } from '../../ui/deck/figure-pending.ts';
import { readingsOf } from './readings-of.ts';
import { mergeStates } from '../../ui/charts/baked/view.ts';
import { copiedOf } from './copied-of.ts';
import { sceneApi } from '../../scene/api.ts';
import { viewAt } from '../../ui/deck/presenter-machine.ts';
import { lapseStart, offerReplay, playLapse, playsLapse, readyLapse, showLapseEnd, startFpOf, stopLapse } from './lapse.ts';
import { lapseViewNow, registerLapseShow, type LapseShown, type LapseView } from './lapse-view.ts';
import { slideLanded, onLanded } from '../../ui/deck/landing.ts';
import { pushFor, showPushEnd } from './lapse-push.ts';
import { pushShotOf } from './lapse-cam.ts';
import { specOf, procKindOf } from '../../scene/procedures/kit/proc-anim.js';
import '../../scene/procedures/instrument-specs.ts';   // (registers EVL and paracentesis, the procedures that are engine actions)
import { landsDone, morphMsFor, opensBefore } from './slide-motion.ts';
import { useVariant } from '../../ui/talk/variant-words.ts';
import { withVariant, releaseVariantOff } from '../../ui/talk/shown-state.ts';
import { warmControls } from '../../ui/talk/controls-run.ts';
import { buttonStartsOf, holdOf, patientStart, prefetchStart, startNeeded } from './answer-hold.ts';
import { loadStarts } from '../../ui/charts/baked/starts.ts';
import { nextLobuleHint } from './next-lobule.ts';
import { setNextPlate } from '../../scene/lobule/next-plate.ts';
import { setShownFp, setMorphToShown } from '../../scene/labels/settled.ts';
import { HV_VALID_KEY, EUS_VALID_KEY, HV_READINGS, hvpgNotMeasurable, eusNotMeasurable, hvpgBesideStent } from '../../engine/hv-flag.ts';

import { reduced } from '../../ui/a11y/motion.ts';
/** How long the figure takes to ease to the next slide's state when the patient stays (ms; slide-motion.ts: the MORPH_ONE_MS). */
export const MORPH_MS = 1200;

/** Every text of a deck that can print a reading taken at another slide ({ppg@narrow}): the slides' lines, their cases and case questions, the checks, and the words each compare button brings. */
export const textsOf = (deck: Deck): string[] => [
  ...deck.slides.flatMap((s) => [
    s.line, s.vignette ?? '', s.caseQ ?? '', s.question ?? '', s.interact?.prompt ?? '',
    ...(s.controls?.compare?.opts ?? []).flatMap((o) => [o.line ?? '', o.title ?? '', o.kicker ?? ''])]), ...deck.checks.flat(),
];
export const at = (deck: Deck): { key: string; at: string }[] => {
  const texts = textsOf(deck);
  const seen = new Map<string, { key: string; at: string }>();
  for (const t of texts) for (const { token } of tokensOf(t)) if (token.kind === 'value' && token.at) seen.set(`${token.key}@${token.at}`, { key: token.key, at: token.at });
  // (a ruler counts its fall from another slide's HVPG: that reading is read though no line prints it)
  for (const s of deck.slides) if (s.ruler) seen.set(`hvpg@${s.ruler.from}`, { key: 'hvpg', at: s.ruler.from });
  return [...seen.values()];
};

/** Which state a position shows: the title and the first slide show the first slide's; the quick check keeps the last's. */
export const stateIndex = (kind: 'title' | 'slide' | 'check', stop: number, n: number): number => (kind === 'slide' ? stop - 1 : kind === 'check' ? n - 1 : 0);

export function linkStates(deck: Deck): () => void {
  const copied = copiedOf(deck.id);
  if (!copied) return () => {};
  const ids = deck.slides.map((s) => s.id);
  const named = at(deck);
  useUi.getState().clearReadings();
  void ensureStates(copied);
  // (the patients this talk's questions open on and its compare buttons make from nothing come in the talk's own baked file: fetched with the talk, so the first visit makes no patient, starts.ts)
  if (deck.slides.some((s, i) => startNeeded(s, copied.slides[i], i) || buttonStartsOf(copied.slides[i] ?? {}).length)) void loadStarts(deck.id);
  let morphed: unknown = null;
  // where the talk came from: a slide reached by Back or a jump back does not play its days, it shows where they ended
  let lastStop = -1, from = -1;
  // the stop whose time-lapse moved the camera (its push, or its end framing): the camera is brought to the next slide's own framing as it is left, whatever that slide asks of the scene
  let pushedAt = -1;
  // a time-lapse waits for its slide to land (it runs after the move: the camera still, the cards in, a case card lifted) and plays only if that slide is still the one on show
  let waiting: { stop: number; run: () => void } | null = null;
  // (the capture's rest of a time-lapse slide, lapse-view.ts: which of the two the page shows now)
  let lapseShown: LapseShown = 'none';
  const shownNow = (): LapseShown => lapseShown;
  const tryRun = () => {
    const w = waiting;
    if (!w) return;
    const { stops, pos } = useUi.getState();
    if (pos.stop !== w.stop || !slideLanded() || viewAt(stops, pos).words === 'case') return;
    waiting = null; w.run();
  };
  const sync = () => {
    const { stops, pos } = useUi.getState();
    const stop = stops[pos.stop];
    if (!stop) return;
    if (pos.stop !== lastStop) { from = useUi.getState().returned === pos ? pos.stop + 1 : lastStop; lastStop = pos.stop; waiting = null; lapseShown = 'none'; offerReplay(null); }
    if (pushedAt >= 0 && pos.stop !== pushedAt) { pushedAt = -1; reframe(); }
    const res = useStates.getState().results[deck.id];
    const i = stateIndex(stop.kind, pos.stop, ids.length);
    // until this slide's state is in, the headline numbers are the live figure's (the first slide opens at once; the others follow as the states arrive)
    const live = useEngine.getState();
    // (the readings the words print come from the live states and, where those are not yet in, the ones baked at build time: the cards gate on the same merge (CardLayer), so a line is never let in ahead of its numbers, "recurred to …", Ten years 12)
    // (the figure is on the slide once its live state is in: the labels wait for it, see figure-pending.ts)
    setFigurePending(stop.kind === 'slide' && !res?.[i]?.snap && !useStates.getState().failed[deck.id]);
    // (a press belongs to the slide it was made on; the words and the figure's callouts print the state the slide stands at now: its own, or the one a pressed control made, shown-state.ts)
    releaseVariantOff(stop.kind === 'slide' ? `${deck.id}/${ids[i]}` : null);
    const shown = withVariant(deck.id, mergeStates(deck.id, res));
    // (a question's beat keeps the answer back: the figure stands where the answer starts from, and eases to the slide's own state when the answer is shown, answer-hold.ts)
    const cs0 = stop.kind === 'slide' ? copied.slides[i] : undefined;
    const hold = stop.kind === 'slide' ? holdOf(deck.slides[i]!, cs0, viewAt(stops, pos).words, i) : null;
    // (the slide on show, for the one rule that has its cards follow the live model while a control plays it away from the slide's state: ui/talk/slide-live.ts)
    // (never while the figure is held: a case card took the held patient's platelets, spleen and HVPG, and the next card showed the slide's own, spleen talk 25 Dec)
    setLiveSlide(stop.kind === 'slide' && !hold ? `${deck.id}/${ids[i]}` : null);
    // (the figure's station labels print this state's pressures and flows while the model rests on it, or a control of the slide is pressed: scene/labels/settled.ts)
    // (a time-lapse shown at its day 0, the capture's rest: the model stands on the days' start, so the labels print that state's numbers,
    //  never the slide's own end: Two lesions "Clot", day 0 read 25.7 for 33.0)
    const dayZero = stop.kind === 'slide' && lapseShown === 'start' ? (startFpOf(res, i, !!copied.slides[i]?.preset) as Record<string, unknown> | null) : null;
    const pressed = stop.kind === 'slide' && useVariant.getState().key === `${deck.id}/${ids[i]}`;
    setShownFp(stop.kind === 'slide' ? (dayZero ?? (shown?.[i]?.fp as Record<string, unknown> | undefined)) : null, pressed);
    const r: Readings = readingsOf(shown?.[i]?.fp, live);
    for (const n of named) {
      const fp = shown?.[ids.indexOf(n.at)]?.fp;
      const v = fp?.[n.key]; if (typeof v === 'number') r[`${n.key}@${n.at}`] = v;
      // (a reading at another slide whose HVPG the engine says cannot be measured says so beside its number, ui/cuts.ts: the words print "Not measurable")
      if (HV_READINGS.includes(n.key) && hvpgNotMeasurable(fp)) r[`${HV_VALID_KEY}@${n.at}`] = 0;
      if (n.key === 'eus' && fp) r[`${EUS_VALID_KEY}@${n.at}`] = eusNotMeasurable(fp) ? 0 : 1;
      // (and one at a slide with a stent in carries the stent's flows, so its words print "Use the PSG", never an HVPG: hv-flag.ts, F-17)
      if (HV_READINGS.includes(n.key) && hvpgBesideStent(fp)) {
        for (const k of ['stentFlow', 'tipsFlow', 'dipsFlow']) if (typeof fp?.[k] === 'number') r[`${k}@${n.at}`] = fp[k] as number;
      }
      if (n.key === 'map') for (const k of ['sbp', 'dbp']) if (typeof fp?.[k] === 'number') r[`${k}@${n.at}`] = fp[k] as number;
    }
    useUi.getState().setReadings(r);
    // (the patient the next slide's question opens on is asked for first, ahead of the buttons' states: the second engine takes its work in order,
    //  and the figure waits on this one the moment the learner arrives; from the title it is the first slide's: answer-hold.ts)
    const ahead = stop.kind === 'slide' ? i + 1 : stop.kind === 'title' ? 0 : -1;
    if (ahead >= 0 && ahead < ids.length) prefetchStart(deck.slides[ahead]!, copied.slides[ahead], ahead);
    // (every button of this slide's and the next slide's controls is worked out ahead of a press: the press is at once, and the words hold room for its readings)
    if (stop.kind === 'slide') { void warmControls(deck, i); if (i + 1 < ids.length) void warmControls(deck, i + 1); }
    // (the next slide's Lobule plate is painted ahead while this slide rests, when it has a patient of its own: scene/lobule/next-plate.ts)
    setNextPlate(stop.kind === 'slide' ? nextLobuleHint(stops, pos.stop, deck.slides, copied.slides, (j) => res?.[j], patient.reference) : null);
    const own = res?.[i]?.snap;
    // (a slide that plays its procedure, going forward, lands on the state BEFORE it; its own state, with the result, comes only from the run, or Back from the slide after)
    // (a procedure that is an engine action, a band or a tap, has no params to undo: the state before it is the slide before's, as procs-link.ts snapsOfSlide runs it)
    const morph = !!(cs0?.procedure && (specOf(procKindOf(cs0.procedure) ?? '') as { morph?: boolean } | null)?.morph);
    const before = (res?.[i]?.before as { snap?: unknown } | null | undefined)?.snap ?? (morph && i > 0 ? res?.[i - 1]?.snap : undefined);
    const held = hold === 'before' ? (i > 0 ? res?.[i - 1]?.snap : undefined) : hold === 'patient' && cs0 ? patientStart(cs0.preset as string, cs0.presetDays, sync) : null;
    // (not in yet: the figure stays as it is until it is, then this runs again)
    if (held === undefined && hold) return;
    const snap = held ? held : before && opensBefore(cs0, true, landsDone(from, pos.stop)) ? before : own;
    if (snap && snap !== morphed) {
      morphed = snap;
      const cs = cs0;
      const key = `${deck.id}/${ids[i]}`, cam = cs && stop.kind === 'slide' ? pushShotOf(cs) : null;
      const lapseFrom = cs && playsLapse(cs, i) ? lapseStart(cs, i, res) : null;
      // (asked for the days' start, with that state not in yet: not shown; nothing is sent, and it is asked again when the states arrive)
      const asked = cs && playsLapse(cs, i) ? lapseViewNow() : null;
      if (asked === 'start' && !lapseFrom) { morphed = null; return; }
      if (cs && lapseFrom && stop.kind === 'slide') {
        offerReplay(() => {
          reframe();
          if (cam) pushedAt = pos.stop;
          playLapse(key, cs, lapseFrom, snap, () => {}, reduced(), cam ? pushFor(cam) : null);
        });
      }
      if (cs && lapseFrom && (asked === 'start' || (asked === null && !(from > pos.stop)))) {
        // a time-lapse: the days play on the live figure from the slide before's state (the camera pushing slowly to where they end), then it eases to this slide's computed end;
        // Next runs what is left of the days out (ui/deck/lapse-next.ts)
        // (the figure eases to where the days start at the press, with the camera; the days themselves begin once the slide has landed)
        const reduce = reduced(), start = lapseFrom, push = cam ? pushFor(cam) : null;
        readyLapse(key, cs);
        // (the capture's day 0: the figure is put on the start state at once, and the days are never played)
        sendEngine({ type: 'morph', snap: start, ms: asked ? 0 : MORPH_MS });
        if (asked) { lapseShown = 'start'; setShownFp(startFpOf(res, i, !!cs.preset) as Record<string, unknown> | null); } else {
          waiting = { stop: pos.stop, run: () => playLapse(key, cs, start, snap, () => {}, reduce, push, true) };
          if (cam) pushedAt = pos.stop;
          tryRun();
        }
      } else {
        stopLapse();
        if (cs?.lapse && typeof cs.days === 'number' && stop.kind === 'slide') showLapseEnd(key, cs);
        if (asked === 'end') lapseShown = 'end';
        if (cam) { pushedAt = pos.stop; queueMicrotask(() => showPushEnd(cam)); }   // (after the scene's own move to the slide's framing, so the figure goes once, to where the days end)
        // A new patient blends in: the engine eases every colour and value from the old patient's to the new one's over the slide's own time (morphMsFor), nothing darkens
        // and nothing cuts (owner, 24 Nov 2026: no dim on a slide change, case card or not; the dip under a wash is gone).
        sendEngine({ type: 'morph', snap, ms: morphMsFor(cs) });   // (held until the engine is up when the talk opened first: engine/boot.ts)
        // (the figure is going to the slide's own state: its labels print that state's numbers all through the morph, scene/labels/settled.ts)
        setMorphToShown(snap === own && morphMsFor(cs) > 0);
      }
    }
  };
  // the slide a time-lapse's camera was left on is not the next slide's: its own framing, in the one eased move (after the scene's own, so a slide with the same shot as the one before still gets it)
  const reframe = () => queueMicrotask(() => {
    const { stops, pos, boxes } = useUi.getState();
    if (!stops[pos.stop] || boxes.free.w <= 0 || boxes.free.h <= 0) return;
    const v = viewAt(stops, pos);
    if (!v.scene || v.scene.view === 'body') sceneApi.goToSlide(v.shot, boxes.free);
  });
  sync();
  // (the capture asks for one of a time-lapse slide's two rests while the slide is up: shown again from its state, the camera back at the slide's own framing for the start)
  const showView = (want: LapseView): LapseShown => {
    if (lapseShown === want) return want;
    morphed = null; lapseShown = 'none';
    sync();
    const now = shownNow();
    if (now === 'start') reframe();
    return now;
  };
  const offShow = registerLapseShow(showView);
  const offUi = useUi.subscribe((s, p) => { if (s.pos !== p.pos || s.stops !== p.stops) sync(); });
  const offStates = useStates.subscribe((s, p) => { if (s.results[deck.id] !== p.results[deck.id]) sync(); });
  const offVariant = useVariant.subscribe((s, p) => { if (s.state !== p.state || s.key !== p.key) sync(); });
  const offLanded = onLanded(tryRun);
  // While the slide's cards follow the live model (slide-live.ts), the words' readings do too, as the tiles and the figure's labels do: set again only when a number they can print moves.
  // When it ends, the slide's own readings come back (sync).
  let liveSig = '';
  const offLive = onFrame(() => {
    if (!useSlidePin.getState().live) { if (liveSig) { liveSig = ''; sync(); } return; }
    const fp = liveFp(), sig = tenthsKey(fp);
    if (!fp || sig === liveSig) return;
    liveSig = sig;
    useUi.getState().setReadings({ ...useUi.getState().readings, ...readingsOf(fp, useEngine.getState()) });
  });
  return () => {
    setNextPlate(null); offShow(); setFigurePending(false); setShownFp(null); setLiveSlide(null);
    offUi(); offStates(); offVariant(); offLanded(); offLive(); waiting = null; offerReplay(null); stopLapse();
  };
}
