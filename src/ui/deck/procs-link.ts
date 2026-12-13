// The talk drives the figure's procedures: a slide's `procedure` (the 2D app's catheters, needles, balloons, the scope and the graft, played on the figure by its own choreography,
// scene/procedures), its `stented` veins, the lobule's `layers`, the sinusoid's `wash`, and the blocked hepatic vein's catheter. It follows the presenter's position as linkScene does
// and clears everything a slide put on the figure when the slide is left. The scene never reads the deck; this and scene-link.ts are the only places that tell it.
//
// A procedure is guided by Next, as the 2D app does it (presenter.js procNext / procBack, "guided by Next", his ask 29 Oct): the first Next turns the figure to the anatomy and puts the catheter in (to step 1's
// stop, the camera following its tip), each Next after it plays exactly one step and holds at its stop, Back runs the step before it backwards (from step 1, back to before the start: the slide as it was), and
// the Next after the last step moves on. The live model takes the change as the sequence passes the procedure's `apply` time, and the procedure's graph (ui/charts/evgraph/live.ts) starts its run of the live model then.
// A slide that plays a procedure lands on the state BEFORE it (hp/link.ts, 2D `pre`): the result comes only from the run. Back from the slide after lands on it done.
// The presenter's move asks this link first (ui/deck/proc-step.ts, called from ui/ui-store.ts move); a slide that says `auto` starts as it lands going forward, like a time-lapse.
import { sceneApi } from '../../scene/api.ts';
import { clock, type TimerId } from '../../clock/frame.ts';
import { useUi } from '../ui-store.ts';
import { useShell } from '../shell/store.ts';
import { viewAt } from './presenter-machine.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { currentParams, updateParams } from '../action/params.ts';
import { latestMetrics, engineSend, engineFrames } from '../../decks/hp/figure-engine.ts';
import { useParamsTick } from '../../engine/store.ts';
import { landsDone } from '../../decks/hp/slide-motion.ts';
import { eventGraphOf } from '../charts/evgraph/model.ts';
import { leaveEvRun, resetEvRun, restoreEvRun, startEvRun } from '../charts/evgraph/live.ts';
import { useStates, snapsOf } from '../../decks/hp/calc.ts';
import { afterProcedureFp } from './proc-after.ts';
import type { Step } from '../../decks/hp/numbers.ts';
import { shownResult } from '../talk/shown-state.ts';
import { useProbes } from '../../scene/devices/probes/state.ts';
import { route3d } from '../../scene/procedures/route3d.ts';
import { CATH_END } from '../../scene/procedures/copied/cath-arrival.js';
import { OSTIUM_U } from '../../scene/procedures/ostium.ts';
import { UNITS_PER_SCENE } from '../../scene/frame2d.ts';
import { ARRIVE_MS } from './scene-link.ts';
import { stepCamera, type StepCam } from './step-camera.ts';
import { slideLanded, onLanded } from './landing.ts';
import { askOf, eusStationOf, layersWant, unitOf, procKey, specFor, stepsOfPlan, stopOf, type ProcCursor, type ProcPhase, type ProcPlan } from './procs-plan.ts';
import { setProcStep } from './proc-step.ts';
import { runCards, type CardRun } from '../../scene/labels/proc-cards.ts';
import { clearProc, setAfter, setProc, useProc } from './procs-state.ts';
import { setSlidePin } from '../tests/slide/pin.ts';
import type { CopiedSlide } from '../../decks/hp/types.ts';

/** The beat after a step's glide lands before the step moves, and the step camera itself: one path for every runner (step-camera.ts). */
export { LAND_MS } from './step-camera.ts';
/** The three short pushes the catheter makes against a blocked vein (stage-cath.js probe): how long they take, how hard (in catheter widths of the vein) and how far (of the route). */
export const PROBE_MS = 3600;

/** The kinds whose last step stands on the figure until the slide is left (2D holdEnd with a parked device): the glue slide's scope stays over the varix with its coil and cast in it, and fades as the slide moves on; its play ends at its last stop, not on the fade-out leg. */
export const HOLD_KINDS: ReadonlySet<string> = new Set(['eusglue', 'evl']);   // (the EVL slide's plain scope stands at its station for the whole slide, the scope view open beside it: owner, 22 Nov 2026)

/** How long the engine takes to move from one state to the other when a procedure that is an engine action (a band, a tap) makes its change (the figure's own easing follows: the bands fade in one by one, the ascites and the IAP dial fall). */
export const MORPH_MS = 2200, MORPH_BACK_MS = 900;
/**
 * How the talk starts a run's reading cards: it takes its own readings at the marks, and keeps a result once it is read (`keep`).
 * Only the HVPG catheter leaves the figure's names up. (The Tests cards do not use this.)
 */
export const talkCardOptions = (kind: string): { capture: true; quiet: boolean; keep: true } => ({ capture: true, quiet: kind !== 'hvpgcath', keep: true });
/**
 * Whether a run's result stays on the figure, and the camera where it is, when the run ends:
 * a measurement that played through forwards (not Back past its start) with its cards up.
 */
export const resultStays = (o: { done: boolean; rewound: boolean; measure: boolean; cards: boolean }): boolean => o.done && !o.rewound && o.measure && o.cards;

export function linkProcs(): () => void {
  let key = '';                      // `${deck}/${slide}` of the slide whose features are on the figure
  let gen = 0;                       // a play's generation: a newer play or a slide change ends the older one's callbacks
  let timers: TimerId[] = [];
  let playing = false;               // a procedure of this link is on the figure
  let held = false;                  // a procedure that holds its last frame (HOLD_KINDS) is standing on the figure
  let dove = false, washKey = '', ringKey = '', layersOn = false, layerTimer: TimerId | undefined, lastView = 'body';
  let probeOff: (() => void) | null = null, probeHold: { release(): void } | null = null;
  let plan: ProcPlan | null = null;
  let curStop = -1, prevStop = -1;   // the stop the talk is on, and the one it came from (Back from the slide after lands a procedure slide done)
  let auto: { g: number; key: string } | null = null;   // a slide whose procedure starts by itself once the slide has landed (2D procPlay, after the camera and the cards)
  const later = (fn: () => void, ms: number) => { const t = clock.after(fn, ms); timers.push(t); return t; };
  const room = () => useUi.getState().boxes.free;

  // ── the playing: guided by Next (2D presenter.js procPlay / procNext / procBack) ──
  // `ctl` is the run on the figure: its kind, the card's index of its first step, how many steps it has, the step Next or Back has navigated to (`at`, the ring) and whether it is still going to that step's stop.
  // The first Next puts the catheter in (to step 1's stop), each Next after it plays the next step, Back runs the step before it backwards, and the Next after the last moves on. The figure's own clock runs
  // the sequence (scene/procedures/layer.ts drive/aimAt: a time that runs to a stop, turns round without a jump); this link only says which stop.
  interface Ctl { kind: string; base: number; n: number; at: number; hold: boolean; applied: boolean; last: StepCam; snaps: { before: unknown; own: unknown } | null }
  let ctl: Ctl | null = null;
  /** The readings on the figure while a measurement plays (the EUS-PPG's PV and HV, the IR pressures, the HVPG's FHVP/WHVP): label tags at the vessels' own points, started with the run and ended with it (scene/labels/proc-cards.ts). */
  let cards: CardRun | null = null;
  const endCards = (): void => { cards?.end(); cards = null; };
  let phase: ProcPhase = 'wait';
  let starting = false;              // the figure is turning to the anatomy before the first step: a Next waits with it
  const cursor = (): ProcCursor => ({ phase, run: !!ctl, at: ctl?.at ?? -1, n: ctl?.n ?? 0, moving: !!sceneApi.procedure.driven?.moving });

  // The slide's own numbers for the run's readings (tests/slide/reads.ts: pinned, a measurement reads the settled state its text, tiles and chart are made of). Without it a run on a talk's slide, which has
  // no Tests card to pin, read the live shown pressures, which sit within a dead band of the slide's: the EUS-PPG's readouts said 14.8 where the card's text said 14.9 (Mohammad, 24 Nov).
  let pinned = false;
  const pinSlide = (): void => {
    const s = slideNow(), { deck } = useUi.getState(), i = s && deck ? copiedOf(deck.id)?.slides.indexOf(s) ?? -1 : -1;
    const fp = deck && i >= 0 ? (shownResult(deck.id, useStates.getState().results[deck.id], i)?.fp as Record<string, unknown> | undefined) ?? null : null;
    if (fp) { setSlidePin(fp); pinned = true; }
  };
  const unpinSlide = (): void => { if (pinned) { pinned = false; setSlidePin(null); } };

  function stopPlay(): void {
    gen++;
    endCards(); unpinSlide();
    timers.forEach((t) => clock.cancel(t)); timers = [];
    sceneApi.follow(null);
    if (playing || held) { sceneApi.procedure.stop(); playing = false; held = false; }
    ctl = null; starting = false; phase = 'wait';
    useProbes.getState().setEndoscope({ on: false });
  }

  /** The step's shot, glided to once; nothing moves while the camera is on its way (2D `still`: a step starts with its shot landed). The one step camera: step-camera.ts. */
  const camera = (shot: string, last: StepCam, kind: string): void => stepCamera(shot, kind, last, room());

  /** The card: the step the figure is on (the fill), the step Next navigated to (the ring) and the phase. */
  const paint = (): void => {
    if (!ctl) return;
    setProc({ ring: ctl.base + ctl.at, phase: phase === 'run' ? 'play' : phase === 'done' ? 'done' : 'wait' });
  };

  /** The procedure's graph follows the change: its run starts from the model's frame at the moment the patient changes, and goes when the change is taken back. Only the slide's own procedure has a graph (not the reading after it). */
  function evChange(kind: string, on: boolean): void {
    if (!key || !plan || kind !== plan.kind) return;
    if (!on) { resetEvRun(key); return; }
    const s = slideNow(), spec = s ? eventGraphOf(s) : null, { deck } = useUi.getState();
    if (!s || !spec || !deck) return;
    const i = copiedOf(deck.id)?.slides.indexOf(s) ?? -1;
    const fp = i >= 0 ? (shownResult(deck.id, useStates.getState().results[deck.id], i)?.fp as Record<string, number | null | undefined> | undefined) ?? null : null;
    // (the graph's line ends where the procedure leaves the patient, worked out when the procedure starts: proc-after.ts; the slide's own state only while that is not in)
    const k = key;
    startEvRun(k, spec, () => (after.key === k ? after.fp : null) ?? fp, currentParams(), engineFrames);
  }

  /** The state the slide's procedure leaves the patient in, worked out ahead of its change (second engine). */
  const after: { key: string; fp: Record<string, number | null | undefined> | null } = { key: '', fp: null };
  function warmAfter(kind: string): void {
    const { deck } = useUi.getState(), sp = specFor(kind), s = slideNow();
    const i = deck && s ? copiedOf(deck.id)?.slides.indexOf(s) ?? -1 : -1, own = i >= 0 ? useStates.getState().results[deck!.id]?.[i] : undefined;
    if (!sp || !key || after.key === key) return;
    after.key = key; after.fp = null; setAfter('', null);
    const k = key;
    void afterProcedureFp(sp, own, (steps, base) => snapsOf(steps as Step[], base)).then((fp) => { if (after.key === k) { after.fp = fp; setAfter(k, fp); } }, () => undefined);
  }

  /** Start one kind of the slide's procedure standing before its first step, then send it to a stop. `base` is the card's index of the kind's first step. */
  function begin(kind: string, base: number, g: number, onOver: (done: boolean) => void): void {
    const sp = specFor(kind)!, eus = kind === 'eus', hold = HOLD_KINDS.has(kind), n = sp.steps.length;
    const morph = !!(sp as { morph?: boolean }).morph, scope = (sp as { scope?: 'scope' }).scope ?? null, snaps = morph ? snapsOfSlide() : null;
    const c: Ctl = { kind, base, n, at: -1, hold, applied: false, last: { name: '', at: 0 }, snaps };
    // (a morph procedure's change is the engine's: from the state before the slide to the slide's own, or back)
    const change = (on: boolean): void => { evChange(kind, on); if (c.snaps) engineSend({ type: 'morph', snap: on ? c.snaps.own : c.snaps.before, ms: on ? MORPH_MS : MORPH_BACK_MS }); else updateParams((p) => (on ? sp.apply(p) : sp.undo(p)) as never, { history: false, label: on ? sp.name : `${sp.name} undone` }); };
    ctl = c; playing = true; phase = 'run';
    // The measurement's readings stand on the figure as label tags (2D proc-anim.js `labels`): the talk's run never started them, only the Tests cards did, so the EUS-PPG's PV and HV, the IR pressures and the HVPG's
    // readings showed nowhere on the slides. Each is taken at its step's mark (`capture`; nothing else takes them here); the figure's names stand aside as they do on the Tests cards (the HVPG's keep theirs).
    endCards(); pinSlide();
    // (a measurement's result stays on the figure once it is read, however the scope or the catheter goes out, until the slide is left: `keep`)
    if ((sp as { labels?: unknown }).labels) cards = runCards(kind, talkCardOptions(kind));
    sceneApi.procedure.drive(kind, {
      keep: hold,
      onFrame: (rec) => {
        if (g !== gen || ctl !== c) return;
        cards?.frame(sceneApi.procedure.driven?.t ?? 0, engineFrames.now());
        if (rec.step >= 0 && base + rec.step !== useProc.getState().at) setProc({ at: base + rec.step });
        const t = sceneApi.procedure.driven?.t ?? 0;
        // the live model takes the change as the sequence passes the procedure's `apply` time, and gives it back going back past it
        if (!c.applied && t >= sp.T.apply) { c.applied = true; change(true); }
        else if (c.applied && t < sp.T.apply) { c.applied = false; change(false); }
        // (the scope of a kind that holds stands from the run's first frame until the slide is left, laid at its station and faded in there: `place`; another kind's goes out on the way-out leg)
        if (scope) { const e = useProbes.getState().endoscope, want = hold || t < (sp.T.back ?? sp.T.end); if (e.on !== want || (want && (e.mode !== scope || (hold && !e.place)))) useProbes.getState().setEndoscope(want ? { on: true, mode: scope, ...(hold ? { place: true } : {}) } : { on: false }); }
        if (eus && rec.step >= 0) useProbes.getState().setEndoscope({ on: true, mode: 'eus', place: false, station: eusStationOf(String(sp.steps[rec.step]?.[0] ?? '')) });
        camera(String(rec.shot || ''), c.last, kind);
      },
      onArrive: () => {
        if (g !== gen || ctl !== c) return;
        // a kind that holds its last frame (the glue slide's scope over the varix) is played through on reaching its last stop: it stands there until the slide is left
        if (c.hold && c.at === n - 1) { held = true; phase = 'done'; setProc({ phase: 'done', at: base + n - 1, ring: base + n - 1 }); }
      },
      onEnd: ({ done, rewound }) => {
        if (g !== gen || ctl !== c) return;
        // A measurement that played through leaves its result up and the camera where it is (Mohammad, 25 Nov, the HVPG deck's EUS-PPG slide: "the scope comes out, but keep the PPG-EUS
        // calculation on the screen until we go to the next slide", and the camera panned back to the slide's own shot by itself). Root cause: this end took the cards off with the run
        // and sent the camera home, as the 2D Tests card does, where the monitor holds the number instead; on a slide nothing held it. Every measurement kind (EUS-PPG, HVPG, the IR
        // pressures, the TIPS gradient) came through here.
        const stays = resultStays({ done, rewound, measure: !!(sp as { measure?: boolean }).measure, cards: !!cards });
        if (stays) cards?.rest(); else endCards();
        playing = false; held = c.hold && done; ctl = null; sceneApi.follow(null);   // (a kind that holds leaves its last frame up: the slide's leaving takes it off, stopPlay)
        if (rewound) {
          // Back from the first step: the slide as it landed, before its procedure (the sequence going back past `apply` has already taken the result off: change(false))
          resetEvRun(key);
          if (eus || scope) useProbes.getState().setEndoscope({ on: false });   // (the scope goes out with the run it was part of)
          phase = base > 0 ? 'between' : 'wait'; setProc({ phase: 'wait', at: base - 1, ring: base - 1 });
        } else if (done) {
          if (!c.applied) { c.applied = true; change(true); }
          // (the EUS-PPG's scope too: left on, it was no longer driven once the run ended, so it carried on at its own pace from the hepatic vein's station, raised its elevator and put the needle in again: Mohammad, 25 Nov)
          if ((scope || eus) && !c.hold) useProbes.getState().setEndoscope({ on: false });
        }
        const v = viewNow();
        // (home to the slide's own frame is a guided move, like the slide's: the hand's glide made it quicker than the move that brought the slide in, D4)
        if (v && !stays) sceneApi.goToSlide(v.shot, room());
        onOver(!rewound);
      },
      // (replaced on the figure by another run, a Tests card's for one: this slide's run is over, so its state goes with it; the stopPlay path has already moved `gen` on)
      onStop: () => {
        if (g !== gen || ctl !== c) return;
        endCards();
        playing = false; held = false; ctl = null; starting = false; phase = 'wait'; sceneApi.follow(null);
      },
    });
    aimStep(0);
  }

  /** Send the run to step k's stop (the ring on it at once; the fill follows the catheter). */
  function aimStep(k: number, rush = false): void {
    const c = ctl;
    if (!c) return;
    c.at = k; phase = 'run';
    const goal = k < 0 ? 0 : stopOf(c.kind, k);
    if (goal === null) return;
    sceneApi.procedure.aim(goal, rush);
    paint();
  }

  /** Whether the slide's procedure can play on this patient now: the spec's own refusal ('why') stands on the card. */
  function ready(): { p: ProcPlan; params: unknown } | null {
    if (!plan || !key) return null;
    const s = slideNow();
    if (!s) return null;
    const sp = specFor(plan.kind);
    if (!sp) return null;
    if ((sp as { morph?: boolean }).morph && !snapsOfSlide()) return null;   // (the deck's states are still being worked out: the slide moves on)
    const params = currentParams(), m = latestMetrics() as never;
    // (A patient who already has the result has it taken back first, and the play puts it back.)
    const had = !!params && sp.had(params);
    const before = had ? (sp.undo(structuredClone(params)) as unknown) : params;
    const why = params ? sp.can(before, m) || '' : '';
    if (why) { setProc({ why, phase: 'idle' }); return null; }
    return { p: plan, params };
  }

  /** The first Next: the figure turns to the anatomy, the catheter goes in. Returns whether the key was spent (a procedure that cannot play lets the slide move on). */
  function start(): boolean {
    const r = ready();
    if (!r) return false;
    const view = viewNow()?.scene?.view ?? 'body';
    if (view !== 'body') return false;
    stopPlay();
    const g = gen, sp = specFor(r.p.kind)!, params = r.params;
    warmAfter(r.p.kind);
    const go = (): void => {
      if (g !== gen) return;
      starting = false;
      const had = !!params && sp.had(params), sn = (sp as { morph?: boolean }).morph ? snapsOfSlide() : null;
      resetEvRun(key);   // (a replay: the graph's line from the last play goes)
      if (sn) engineSend({ type: 'morph', snap: sn.before, ms: MORPH_BACK_MS });   // (an engine action cannot be taken back: the run starts from the state before the slide)
      else if (had) updateParams((q) => sp.undo(q) as never, { history: false, label: `${sp.name} undone` });
      setProc({ why: '', phase: 'play', at: -1, ring: 0 });
      const then = r.p.then && specFor(r.p.then) ? r.p.then : null;
      begin(r.p.kind, 0, g, (done) => {
        if (g !== gen || !done) return;
        if (then) { phase = 'between'; setProc({ phase: 'wait', at: sp.steps.length - 1, ring: sp.steps.length }); return; }
        phase = 'done'; setProc({ phase: 'done', at: useProc.getState().steps.length - 1, ring: -1 });
      });
    };
    // (the figure may still be turning back from the lobule: a Next waits with it, for a few seconds at most, rather than leaving)
    if (sceneApi.figureView === 'body') go();
    else { starting = true; let tries = 0; const poll = (): void => { if (g !== gen) return; if (sceneApi.figureView === 'body') go(); else if (++tries > 40) { starting = false; } else later(poll, 100); }; later(poll, 100); }
    return true;
  }

  /** The reading after the main run (TIPS, then its gradient): one more run on the same card. */
  function startThen(): boolean {
    const then = plan?.then && specFor(plan.then) ? plan.then : null, sp = plan ? specFor(plan.kind) : null;
    if (!plan || !then || !sp) return false;
    const w = specFor(then)!.can(currentParams(), latestMetrics() as never);
    if (w) { phase = 'done'; setProc({ phase: 'done' }); return false; }
    const g = gen;
    setProc({ phase: 'play', ring: sp.steps.length });
    begin(then, sp.steps.length, g, (done) => {
      if (g !== gen) return;
      if (!done) { phase = 'between'; setProc({ phase: 'wait', at: sp.steps.length - 1, ring: sp.steps.length - 1 }); return; }
      phase = 'done'; setProc({ phase: 'done', at: useProc.getState().steps.length - 1, ring: -1 });
    });
    return true;
  }

  /** Next (dir 1) or Back (dir -1) on a slide that has a procedure: true when the procedure took the key, false when the slide moves on. Registered with the presenter's move (ui/deck/proc-step.ts). */
  function onKey(dir: 1 | -1): boolean {
    if (!plan || !key) return false;
    if (starting) return dir > 0;   // (the figure is turning to the anatomy: a Next waits with it, a Back leaves)
    const a = procKey(cursor(), dir);
    switch (a.act) {
      case 'pass': return false;
      case 'start': return start();
      case 'then': return startThen();
      case 'aim': aimStep(a.at); return true;
      case 'rush': aimStep(ctl!.n - 1, true); return true;
      case 'rewind': aimStep(-1); return true;
    }
  }

  /** The card's button: the first press starts the procedure, each press after it plays the next step (the same as Next); on a played-through slide it plays it again from the start. */
  function press(): void {
    if (phase === 'done') { stopPlay(); start(); return; }
    onKey(1);
  }

  const viewNow = () => { const { stops, pos } = useUi.getState(); return stops.length ? viewAt(stops, pos) : null; };
  const slideNow = (): CopiedSlide | null => {
    const { deck, stops, pos } = useUi.getState();
    const st = stops[pos.stop];
    if (!deck || st?.kind !== 'slide') return null;
    const i = deck.slides.indexOf(st.slide);
    return i < 0 ? null : copiedOf(deck.id)?.slides[i] ?? null;
  };

  /** The two states a morph procedure runs between: the one before the slide (the slide before it in the deck's chain) and the slide's own. */
  function snapsOfSlide(): { before: unknown; own: unknown } | null {
    const { deck, stops, pos } = useUi.getState(), st = stops[pos.stop];
    if (!deck || st?.kind !== 'slide') return null;
    const i = deck.slides.indexOf(st.slide), res = useStates.getState().results[deck.id];
    const own = res?.[i]?.snap, before = i > 0 ? res?.[i - 1]?.snap : null;
    return own && before ? { before, own } : null;
  }

  // ── what a slide puts on the figure and what leaving it takes away ──
  function stopProbe(): void { probeOff?.(); probeOff = null; probeHold?.release(); probeHold = null; }
  /** The blocked hepatic vein: once the tip is at the ostium it pushes three times against the clot, each easing in and back out (stage-cath.js: 0.9 of the vein's radius x 1.6). */
  function probe(): void {
    const r3 = route3d('hvpg');
    if (!r3) return;
    const r = r3.route, push = (1.6 * 0.9 * (r3.lumen(r.free) * UNITS_PER_SCENE)) / (r.free - r.start || 1), t0 = clock.now();
    probeHold = clock.hold('probe'); probeOff = clock.on('tween', () => {
      const k = Math.min(1, (clock.now() - t0) / PROBE_MS), u = OSTIUM_U + Math.sin(k * 3 * Math.PI) ** 2 * push;
      sceneApi.setCatheter({ advance: u, balloon: 0 });
      if (k >= 1) stopProbe();
    }, 0, { name: 'procs-link' });
  }

  /** The slide's own procedure starts when its slide has landed (the camera still, the cards in), like a time-lapse: a Next before that moves on to the next slide. */
  function tryAuto(): void {
    const a = auto;
    if (!a) return;
    if (a.g !== gen || a.key !== key) { auto = null; return; }
    if (!slideLanded()) return;
    auto = null; start();
  }

  /** The lobule's layers between a talk's slides and after it. Inside a talk (its title and check pages) the slide-owned layers (zones, the trichrome stain) stay off, as on a slide that
   *  does not name them; once the talk is closed the viewer's own come back. Both ease (the scene's own fades), nothing pops. */
  function restoreLayers(): void {
    clock.cancel(layerTimer);
    const { zones, lymph, bile, trichrome, reticulin, hne, unit } = useShell.getState().figure, viewer = { zones, lymph, bile, trichrome, reticulin, hne };
    const talk = !!useUi.getState().deck;
    sceneApi.setLobuleLayers(talk ? layersWant(viewer, {}) : { ...viewer, units: false });
    sceneApi.setLobuleUnit(talk ? 'classic' : unit);
    layersOn = talk;
  }

  /** Take a slide's features off the figure. `keepLayers`: moving to another slide, which sets its own (the zone bands stay through a way out of the lobule). */
  function release(keepLayers = false): void {
    stopPlay(); stopProbe(); clearProc();
    if (key) { leaveEvRun(key); sceneApi.setStented([]); sceneApi.setStentGhost(false); }
    if (washKey) { sceneApi.setWash(false); washKey = ''; }
    if (ringKey) { sceneApi.setCatheterRing(null); ringKey = ''; }
    if (layersOn && !keepLayers) restoreLayers();
    plan = null; key = ''; auto = null; after.key = ''; after.fp = null; setAfter('', null);
  }

  // (the spec's own refusal for the patient now, '' when it can play or the patient already has its result)
  const whyNow = (): string => {
    const sp = plan ? specFor(plan.kind) : null, params = currentParams();
    return sp && params && !sp.had(params) ? sp.can(params, latestMetrics() as never) || '' : '';
  };

  const sync = (): void => {
    const { deck, stops, pos } = useUi.getState();
    if (pos.stop !== curStop) { prevStop = curStop; curStop = pos.stop; }
    const v = stops.length ? viewAt(stops, pos) : null;
    const s = deck && v?.slide && v.words === 'teach' ? slideNow() : null;
    const k = s && deck && v?.slide ? `${deck.id}/${v.slide.id}` : '';
    // (the talk closed between its slides: the viewer's own layers come back)
    if (!deck && !key && layersOn) restoreLayers();
    if (k !== key) {
      const wasView = lastView;
      release(!!k);
      key = k;
      if (!s || !k) { lastView = 'body'; return; }
      const ask = askOf(s), view = v!.scene?.view ?? 'body';
      lastView = view; dove = view !== wasView;
      sceneApi.setStented(ask.stented);
      sceneApi.setStentGhost(ask.ghostStent);
      // the lobule's layers: the viewer's own, zones off, and the slide's on; where the slide leaves the lobule they wait for the way out (2D slideLayers)
      const f = useShell.getState().figure, want = layersWant({ lymph: f.lymph, zones: f.zones, bile: f.bile, trichrome: f.trichrome, reticulin: f.reticulin, hne: f.hne }, s);
      layersOn = true;
      clock.cancel(layerTimer);
      const unit = unitOf(s);
      const apply = () => { sceneApi.setLobuleLayers(want); sceneApi.setLobuleUnit(unit); };
      // (the dive's own time, read from the camera a tick after the slide's move is sent: a typed 1250 ms put the layers on 250 ms before the 1.5 s dive landed, audit D1, 3 Dec)
      if (view === 'body' && wasView !== 'body') layerTimer = clock.after(() => { layerTimer = clock.after(apply, sceneApi.cameraMsLeft); }, 0); else apply();
      plan = ask.procedure;
      if (plan) {
        const sp = specFor(plan.kind), steps = stepsOfPlan(plan);
        // (why: the spec's own refusal for this patient, on the card from the start, as 2D's procEl)
        const why = whyNow();
        const done = landsDone(prevStop, pos.stop);
        setProc({ key: k, steps, at: done ? steps.length - 1 : -1, ring: done ? -1 : 0, phase: done ? 'done' : 'wait', why, name: sp?.name ?? plan.kind });
        // (Back from the slide after onto a played-through slide: it stands done, with its graph's line whole; Next moves on, the button plays it again. Any other way in lands before the procedure.)
        // Going forward the first Next starts it; `auto` starts it as the slide lands, after the camera and the cards have settled.
        phase = done ? 'done' : 'wait';
        if (done) { const spec = eventGraphOf(s); if (spec) restoreEvRun(k, spec); }
        // (a slide whose scope stands for the whole slide shows it standing when it lands played through, too)
        if (done && sp && HOLD_KINDS.has(plan.kind) && (sp as { scope?: 'scope' }).scope) useProbes.getState().setEndoscope({ on: true, mode: 'scope', place: true });
        if (!done && sp && plan.auto) { auto = { g: gen, key: k }; tryAuto(); }
      }
    }
    if (!key || !s) return;
    // the catheter's ring and the blocked vein's pushes follow the slide's state
    const cath = v!.cath, rk = cath ? `${key}|${cath}` : '';
    if (rk !== ringKey) {
      ringKey = rk;
      const ring = cath ? (CATH_END[cath as keyof typeof CATH_END]?.ring ?? null) : null;
      sceneApi.setCatheterRing(ring as 'free' | 'wedge' | 'bad' | null);
      stopProbe();
      if (cath === 'blocked') { later(probe, ARRIVE_MS + 300); }
    }
    // the wedge's wash, counted from when the view has landed
    if (askOf(s).wash && washKey !== key && (sceneApi.figureView === 'lobule' || sceneApi.figureView === 'sinusoid')) {
      washKey = key;
      const k = key, dived = dove;
      clock.after(() => { if (key === k) sceneApi.setWash(true, clock.now() + (dived ? sceneApi.cameraMsLeft : 0)); }, 0);
    }
  };

  // The refusal on the card is the spec's, for the patient now: a slide opened from a link or a jump is first met by the patient that stood before it (its own arrives with the engine's next frame),
  // so a refusal worked out at arrival ("There is no splenorenal shunt." on a patient who has one a moment later) is worked out again whenever the patient's parameters move, and on every
  // frame while one stands (the spec reads the readings too). Before the procedure plays only: a played one keeps its own words.
  const refreshWhy = (): void => {
    if (!plan || !key) return;
    const p = useProc.getState();
    if (p.key !== key || !(p.phase === 'wait' || (p.phase === 'idle' && p.at < 0))) return;
    const why = whyNow();
    if (why !== p.why) setProc(why ? { why } : { why, phase: 'wait' });
  };
  const offParams = useParamsTick.subscribe(refreshWhy);
  const offWhyFrames = engineFrames.on(() => { if (useProc.getState().why) refreshWhy(); });
  sync();
  const off = useUi.subscribe((s, prev) => { if (s.pos !== prev.pos || s.stops !== prev.stops || s.boxes.free !== prev.boxes.free) sync(); });
  const offLanded = onLanded(tryAuto);
  const offPlay = onPlay(() => press());
  setProcStep(Object.assign(onKey, { can: (dir: 1 | -1): boolean => !!plan && !!key && (starting ? dir > 0 : procKey(cursor(), dir).act !== 'pass') }));
  return () => { off(); offParams(); offWhyFrames(); offPlay(); offLanded(); setProcStep(null); release(); };
}

// The card's Play button asks the link to play (the link is one per talk; the card does not hold it).
const askers = new Set<() => void>();
function onPlay(fn: () => void): () => void { askers.add(fn); return () => { askers.delete(fn); }; }
/** The teaching card's Play button: plays the slide's procedure from its start. */
export function playProcedure(): void { askers.forEach((f) => f()); }
