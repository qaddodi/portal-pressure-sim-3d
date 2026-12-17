// The app's side of the snapshot coordinator: each phase is done through the owner that already does it for a person (the patient flow, the Tests card's own action, the view
// switch, the look store, the camera's hand), with a wait that ends on what the app reports, never on a guess (docs/snapshot.md). Loaded only on a preview or local page with
// ?capture&snapshot (main.tsx); the live build does not contain it.
import { blocksCapture } from './readiness.ts';
import { pageHolds } from '../../ui/debug/audit/page-holds.ts';
import { freshPlacement } from '../../scene/labels/ride.ts';
import { clock } from '../../clock/frame.ts';
import { useEngine, engine, latest, live } from '../../engine/index.ts';
import { useShell } from '../../ui/shell/store.ts';
import { useUi } from '../../ui/ui-store.ts';
import { useTests } from '../../ui/tests/store.ts';
import { useTreat } from '../../ui/treat/store.ts';
import { useCase } from '../../ui/case/store.ts';
import { useCompare } from '../../ui/compare/store.ts';
import { selectStructure } from '../../ui/action/selection.ts';
import { talkOn } from '../../state/deck.ts';
import { leaveTalk } from '../../ui/shell/talk.ts';
import { setStainPick } from '../../ui/shell/figure-switch.ts';
import { goToView } from '../../ui/shell/view-actions.ts';
import { play } from '../../ui/shell/transport.ts';
import { useSettings } from '../../state/settings.ts';
import { useBlood } from '../../scene/blood/options.ts';
import { cel, sceneApi } from '../../scene/api.ts';
import { sleep, type SettleKit } from '../../ui/debug/audit/capture-settle.ts';
import { parkBackground } from '../../clock/idle.ts';
import { chromeClaims } from '../../scene/labels/chrome-claims.ts';
import { setLabelsShare } from '../../scene/labels/ride.ts';
import { setCoveredLook } from '../../boot/ready.ts';
import { setShapeBudget, SHAPE_BUDGET_MS } from '../../scene/vessels/shape-track.ts';
import { setLobuleAtOnce } from '../../scene/micro3d/lobule3d.ts';
import { readUiWalls } from '../../scene/circuit/ui-walls.ts';
import { lookCapture } from '../look-hook.ts';
import { renderStats } from '../../clock/render-stats.ts';
import { tallyDraws } from './draw-tally.ts';
import { readRect, readMetric } from '../../ui/layout-snap.ts';
import { lookInForce } from './look-lands.ts';
import type { LookChoice } from '../../looks/looks.ts';
import { SnapshotError, isSlide, isMicro, isBody, type AnyTarget, type Facts, type Target } from './types.ts';
import { traceStart, lapsNow, lapsClear, lap, note, awakeWhy, needContext, afterReal, QUIET_MS, QUIET_HOLD_MS, q, boxKey, staleWalls, labelLevels, labelsMoved, canvasOf, whenTags, pausedForSure,
  fastClock, untilReal, asleep, stillNow, sleepReal, noteSlowFrames, setStillCap, offView, deadlineNow, deadlineRanOut } from './host-lib.ts';
import { acceptSlide, modelSlide, finishSlide, movingOf } from './host-slide.ts';
import { pageKeys, pageFacts } from './host-keys.ts';
import { showMicro, finishMicro, microDeadline, MICRO_QUIET_MS } from './host-micro.ts';
import { tapEngine, pinModel, modelMoves } from './host-pin.ts';
import { canSkipHold, canSkipSecondFrame, earlySolveStands } from './static/stable-quiet.ts';
import { staticLayoutOn, solveLayoutOnce, layoutReading } from './static/layout-once.ts';
import type { Host, Keys, Req } from './coordinator.ts';

/** The longest a settle pass waits for the clock's loop to sleep with the figure not drawn (frames then cost the page's own work only), ms of REAL time. */
const SLEEP_WAIT_MS = 8000;
/** The real pause after the loop sleeps before the names are read again (a late label pass, a chip's claim, starts within it: at the request's fast page time any page timer
 *  fires within one 16 ms tick). 300 ms a look, then 80, before 12 Dec. */
const LOOK_MS = 20;
/** How long the figure's drawing stays held back after a request ends, ms of real time: the runner's next request comes within it (a batch draws nothing between two shots); a page left
 *  alone gets its drawing back. */
const DRAW_BACK_MS = 3000;

// What a request that draws what is there waits for at each step, ms of real time: the loop's sleep, the still check. With the state landed at once (direct) a part that is still moving
// after this is one that never rests (a probe's waves, the flow marks, the dew), and the picture is of its moment.
const DIRECT_SLEEP_MS = 400, DIRECT_STILL_MS = 1500;
/** The longest a slide waits for the Lobule's tissue plate, painted in its worker for the slide's patient, ms of real time (the first plate brings the strands and their times: seconds). */
const PLATE_WAIT_MS = 20000;
/** The names' placement share of a frame for a request that lands its state directly: a placement is solved whole in one frame, ms of real time (no frame budget). */
const NO_LABEL_BUDGET_MS = 600000;

/** The longest a picture waits for its look to be in force on the page, ms of real time (a look change runs inside a View Transition:
 *  the browser takes the old picture first, then paints the new look). */
const LOOK_LAND_MS = 3000;
/** A look set for a picture is in force on the page (`html.dataset.look`, the figure's look with it) before the picture's passes begin.
 *  The change is eased (looks/glide.ts) and lands a few frames later, so the first picture of a run, whose look differed from the page's own
 *  (a phone on Dark asked for Light), was made before it and its check found "the camera, size or look changed"
 *  (capture e97a66f2, 01-hvpg 13: try 1 lost 616 ms). */
async function lookLands(r: Req, look: string): Promise<void> {
  await untilReal(r, () => lookInForce(look, document.documentElement), LOOK_LAND_MS);
}

/** `direct: true` (with `liveDraw: false`, the audit's capture behind its curtain) puts a slide's final state in at once instead of waiting for it to arrive: the camera lands each move in its next
 *  frame and the names are solved whole and fully in (the app's own covered look, boot/ready.ts coveredLook, the way the loading cover reaches a start), and the names' placement has no frame budget.
 *  What `settle` then does is confirm, with the same checks, not wait out the easing. Default false; the runner's page passes true
 *  (mount.ts, `&paced` to keep the app's own pace).
 *
 *  `liveDraw: false` (the audit's capture in a person's own browser): the live view is never drawn, not at the commit and not after a request ends. The picture's one draw is the capture's own, made
 *  off the live view's cycle in the same task it is read (figure-shot.ts), so the commit only lets the page's frames place the cards and names
 *  (frames of the page only, no figure draw). Default true (the runner). */
export function createAppHost(o: { liveDraw?: boolean; direct?: boolean; stableQuiet?: boolean } = {}): Host {
  const liveDraw = o.liveDraw !== false, direct = o.direct === true;
  // (the target the request holds: the quiet wait's limit is the target's, a microscopy view finishes its strands and pictures in bands for far longer than a body does)
  const settled = new WeakMap<Req, string>();
  /** What the layout read after the settle step's solve (any static capture, not only the fast-quiet one): the commit's second frame is skipped when its first leaves the reading as it was. */
  const solvedReading = new WeakMap<Req, string>();
  let current: AnyTarget | null = null;
  // (the patient this host loaded itself with the model paused, and the count of the model's moves then: while neither changed, the model is still at that load's own moment)
  let loaded: { preset: string; moves: number } | null = null;
  // (the slide taken now carries a moving instrument (a Doppler, the vital signs, a trace): the page's time is stopped from the commit to the end of its picture, freezeForPicture)
  let movingOnSlide = false;
  const thaws: (() => void)[] = [];
  /** Page time stops at this moment (clock.freeze: `now()` and every frame's time stand still, dt 0) and the CSS and Web animations stop where they are: the picture is of ONE set moment
   *  of what moves by the clock, the same on every take. Put back by `thaw` (the next settle, a press's, or the request's end). Said in the ticket (`frozen`). */
  const freezeForPicture = (r: Req): void => {
    if (clock.frozen) return;
    clock.freeze(true);
    const paused = document.getAnimations().filter((a) => a.playState === 'running');
    for (const a of paused) a.pause();
    thaws.push(() => { for (const a of paused) { try { a.play(); } catch { /* (an animation that ended or was removed) */ } } });
    note(`frozen: page time stopped, ${paused.length} animation(s) paused`);
    r.onEnd(thaw);
  };
  const thaw = (): void => { if (clock.frozen) clock.freeze(false); for (const f of thaws.splice(0)) f(); };
  // THE DRAWING GATE (the audit's own, clock.setDrawing: the figure's GL draw is held back while a state is reached; everything else runs, the camera, the cards, the labels, the charts).
  // A request reaches its state with the figure not drawn, then the commit draws it once, at the state (the owner's run of 3ebae30d3: 23 to 66 figure draws per slide, each 0.5 to 1.5 s
  // on the software renderer, were most of the 51 s median). Held from the reset to the commit, held again for each settle pass, and given back a moment after the request ends.
  let drawBack = (): void => {};
  const holdDrawing = (r: Req): void => {
    drawBack();
    clock.setDrawing(false);
    r.onEnd(() => { drawBack(); if (liveDraw) drawBack = afterReal(DRAW_BACK_MS, () => { clock.setDrawing(true); }); });
  };
  return {
    now: () => clock.nowReal(),
    after: afterReal,
    draws: () => lookCapture.draws,
    asked: () => clock.askedAll(),
    laps: lapsNow, lapsClear,
    // (the request's log begins as its first phase does: the talk's own load in `accept` is in it)
    mark: (line) => {
      if (line === 'reset start') traceStart();
      note(`${line} · figure draws ${lookCapture.draws}${line === 'reset start' ? ` · ${pageHolds()}` : ''}`);
    },

    async accept(t) {
      movingOnSlide = false;
      if (!isSlide(t)) return;
      // (a moving instrument is taken only where the page is the audit's own (`direct`): the model paused, the page's time frozen for the picture; the runner's page still refuses it)
      await acceptSlide(t, direct);
      movingOnSlide = direct && !!(await movingOf(t));
      note(`slide accepted (its talk loaded)${movingOnSlide ? '; it carries a moving instrument: its picture is taken with the page\'s time frozen' : ''}`);
    },

    async finish(t, r) { noteSlowFrames(); needContext('commit'); if (isMicro(t)) finishMicro(t); return isSlide(t) ? finishSlide(t, r) : undefined; },

    // (a first talk is a set of chunks to fetch and read, and a first Lobule is minutes of building on a software renderer: each has its own longer deadline, the rest keep the default)
    deadline: (t, phase) => {
      if (isMicro(t) && phase === 'ui') return microDeadline(t.view);
      if (isMicro(t) && (phase === 'settle' || phase === 'commit')) return MICRO_QUIET_MS + 60000;
      if (isSlide(t) && phase === 'reset') return 90000;
      if (isSlide(t) && phase === 'model') return 180000;
      return undefined;
    },

    async reset(t, r) {
      // Everything the target does not ask for is closed through the app's own actions. The view is NOT sent home here: the ui phase goes straight to the target's.
      // the background slot stays shut while this request owns the page (a job that builds the lobule draws frames of an unchanged picture, for minutes on a software renderer);
      // a talk's slide opens its own parts through that slot, so for a slide it is shut once the slide is up (the ui phase)
      current = t;
      tapEngine();
      // (the worker's job counters start over with the request: the pin's log then names what this slide had the worker do; the answer is not waited for)
      void engine().request({ type: 'perfStats' }).catch(() => undefined);
      // (the micro views make their parts and plates over many frames that the view needs drawn: their drawing is not held back)
      if (!isMicro(t)) holdDrawing(r); else { drawBack(); clock.setDrawing(true); }
      // (the page's time runs fast for the request: every ease lands in a frame instead of taking its own length in real time; the microscopy builds keep their own pace)
      if (!isMicro(t)) fastClock(r);
      // (a slide landed directly: nobody sees the glides and fades, the camera and the names take their final state in the next frames, and a placement is made whole in one)
      if (direct && isSlide(t)) {
        // (and the vessels' tubes are rebuilt whole in the frame their shape changes, not a vessel at a time within 4 ms a frame)
        setCoveredLook(true); setLabelsShare(NO_LABEL_BUDGET_MS); setShapeBudget(Infinity); setStillCap(DIRECT_STILL_MS); setLobuleAtOnce(true);
        r.onEnd(() => { setCoveredLook(false); setShapeBudget(SHAPE_BUDGET_MS); setStillCap(0); setLobuleAtOnce(false); });
      }
      clock.resetStats();   // (the request's own slow frames are named at its end: noteSlowFrames)
      // (a slide parks the hidden microscopy's build from the start, not at its ui phase: it ran 43 ms of the 12 Dec circ-ladder prepare while the slide landed. The slide's own work, a liver
      //  prebake, still runs until the ui phase parks everything; a dive to the Lobule rushes its build, and a rushed job is never parked)
      r.onEnd(isSlide(t) ? parkBackground(['micro']) : parkBackground());
      note('reset: drawing held, clock fast');
      if (talkOn() && !isSlide(t)) { leaveTalk(); await sleep(300); }
      // (the case runner is read only when a case is on: an awaited import on every reset cost 648 ms in the 12 Dec run)
      if (useCase.getState().phase !== 'off') { (await import('../../ui/case/run.ts')).endCase(); await sleep(150); }
      if (!r.live()) return;
      useShell.getState().clearOverlays();
      useShell.getState().closeAll();
      const tests = useTests.getState();
      if ((!isBody(t) || t.panel === 'none') && tests.open) tests.close();
      if (useTreat.getState().open) useTreat.getState().setOpen(false);
      useCompare.getState().stop();
      selectStructure(null);
      // (a slide's own stain stays: its layers are laid on only when the slide key changes, procs-link.ts, so a second
      //  request of the same slide that cleared the stain never got it back. The notes' Cirrhosis on trichrome printed
      //  its Compensated button stained and its own Decompensated panel plain, 14 Dec 2026, audit item 3)
      if (!isSlide(t)) setStainPick('gross');
      if (useShell.getState().toast) useShell.getState().dismissToast();
      note('reset: closed what the target does not want');
    },

    async model(t, r) {
      if (isSlide(t)) { await modelSlide(t, r); return; }
      if (useEngine.getState().status !== 'ready') throw new SnapshotError('engine-not-ready', 'model', `the engine is ${useEngine.getState().status}`);
      // the model's moment: the patient is loaded with the model paused, so it stands at the load's own first moment (a patient that was running since the page opened stood wherever the
      // pause found it); loaded again whenever anything moved the model since this host's own load
      const fresh = loaded && loaded.preset === t.preset && loaded.moves === modelMoves() && useEngine.getState().presetId === t.preset;
      if (!fresh) {
        play(false);
        const { loadPatient } = await import('../../ui/patients/index.ts');
        // (quiet: a snapshot is not the learner's session; nothing is kept, no note is said)
        const ok = await loadPatient(t.preset, { as: 'quiet' });
        if (!r.live()) return;
        if (!ok) throw new SnapshotError('load-refused', 'model', `the patient ${t.preset} did not load`);
        if (useEngine.getState().presetId !== t.preset) throw new SnapshotError('wrong-patient', 'model', `${t.preset} was loaded but the page holds ${useEngine.getState().presetId}`);
        loaded = { preset: t.preset, moves: modelMoves() };
      }
      await pausedForSure(r);
      if (loaded && loaded.moves !== modelMoves()) { loaded = null; note('model moment: something moved the model after the paused load (the moment is where the pause found it)'); }
    },

    async ui(t, r) {
      needContext('ui');
      if (isMicro(t)) {
        // the look and the chevrons as for a body shot; the view and its parts are made by the micro step below
        if (useSettings.getState().look !== t.look || !useSettings.getState().lookChosen) useSettings.getState().setUnsaved({ look: t.look as LookChoice, lookChosen: true });
        if (useSettings.getState().autoDetail) useSettings.getState().setUnsaved({ autoDetail: false });
        const bl = useBlood.getState();
        if (bl.chevrons !== t.chevrons || bl.keyChevrons) { useBlood.getState().setUnsaved({ chevrons: t.chevrons, keyChevrons: false }); sceneApi.setBlood({}); }
        await lookLands(r, t.look);
        await showMicro(t, r);
        if (!r.live()) return;
        clock.setSkip(true); r.onEnd(() => { clock.setSkip(false); });
        clock.invalidate('snapshot-ui');
        return;
      }
      if (isSlide(t)) {
        // the look and the figure's switches, as for a body shot; the view, the camera and the cards are the talk's own
        r.onEnd(parkBackground());
        if (useSettings.getState().look !== t.look || !useSettings.getState().lookChosen) useSettings.getState().setUnsaved({ look: t.look as LookChoice, lookChosen: true });
        if (useSettings.getState().autoDetail) useSettings.getState().setUnsaved({ autoDetail: false });
        const b = useBlood.getState();
        if (b.chevrons !== t.chevrons || b.keyChevrons) { useBlood.getState().setUnsaved({ chevrons: t.chevrons, keyChevrons: false }); sceneApi.setBlood({}); }
        // the phone's second view: the card column slid or the instrument tucked, as the audit's walk presses it (useUi.setDocked); every other request puts the cards back
        if (useUi.getState().docked !== (t.dock === true)) useUi.getState().setDocked(t.dock === true);
        await lookLands(r, t.look);
        clock.setSkip(clock.scale === 1); r.onEnd(() => { clock.setSkip(false); });
        clock.invalidate('snapshot-ui');
        return;
      }
      if (!isBody(t)) throw new SnapshotError('unsupported', 'ui', 'this kind of target is not part of this host yet');
      // the look, the figure's switches: set in memory only (setState, never the settings' own save); the figure's automatic detail is pinned off,
      // so a slow draw cannot lower the picture's quality
      if (useSettings.getState().look !== t.look || !useSettings.getState().lookChosen) useSettings.getState().setUnsaved({ look: t.look as LookChoice, lookChosen: true });
      if (useSettings.getState().autoDetail) useSettings.getState().setUnsaved({ autoDetail: false });
      const b = useBlood.getState();
      if (b.chevrons !== t.chevrons || b.keyChevrons) { useBlood.getState().setUnsaved({ chevrons: t.chevrons, keyChevrons: false }); sceneApi.setBlood({}); }
      await lookLands(r, t.look);
      // the Tests card's Pressure pane at Half through the same action daily-stage uses
      if (t.panel === 'pressure') { useTests.getState().show('profile'); useTests.getState().setSheetSize(0); }
      if (useShell.getState().view !== t.view) { if (!goToView(t.view)) throw new SnapshotError('view-refused', 'ui', `the ${t.view} view is not drawn yet`); }
      // the hand's pan and zoom back to the fit, the turn to the target's (nothing is changed when it is already there, so no draw is asked for nothing)
      const h = cel.rig.handView, want = (t.orbitDeg * Math.PI) / 180;
      if (h.k !== 1 || h.x !== 0 || h.y !== 0 || Math.abs(cel.rig.orbitAngle - want) > 1e-6) sceneApi.setCameraView({ orbit: want, k: 1, x: 0, y: 0 });
      // (finite transitions: the clock's own skip mode counts a slow frame's real time as motion, so a glide lands in the frame that is drawn instead of in dozens of them. Held from here to the end
      //  of the settle wait only; every request's end puts it back. The stall rule stays as it is for every person's page.)
      clock.setSkip(clock.scale === 1); r.onEnd(() => { clock.setSkip(false); });
      await untilReal(r, () => useShell.getState().view === t.view, 8000);
      if (!r.live()) return;
      if (useShell.getState().view !== t.view) throw new SnapshotError('view-refused', 'ui', `the page stayed on ${useShell.getState().view}`);
      clock.invalidate('snapshot-ui');
    },

    async settle(t, r) {
      // (a press on the held slide, or a second pass: time goes on while the page moves to its next state; frozen again at the commit)
      thaw();
      const pressure = isBody(t) && t.panel === 'pressure';
      const kit: SettleKit = isSlide(t)
        ? { cardUp: () => !!document.querySelector('.dk-card[data-phase="in"], .dk-plate[data-phase="in"]'), stop: () => !r.live() }
        : {
          cardUp: () => !pressure || !!document.querySelector('#dock[data-state]'),
          stop: () => !r.live(),
          extra: () => (pressure && !document.querySelector('#dock[data-state]') ? 'the Tests card is not up yet' : ''),
        };
      // (a second pass: the figure is not drawn again until this pass's own commit; a micro view keeps drawing, its plates come in by frames)
      if (!isMicro(t)) clock.setDrawing(false);
      await untilReal(r, () => !document.querySelector('.sh-waitcue'), 30000);
      clock.setSkip(clock.scale === 1);   // (the moves that finish in frames, not in clock time, are finished by the quiet wait below, which puts it back)
      const painting = (): string => {
        if (offView()) return '';
        return cel.microWhy.includes('plate painted') ? 'tissue plate' : /(^|\+)detail(\+|$)/.test(cel.microWhy) ? 'fine fibres window' : '';
      };
      const tStill = clock.nowReal();
      // (the static method, nothing of the lobule being painted: the layout solve runs in the same page frames as the still check,
      //  which looked at the page for two frames and then the solve for two more.
      //  The solve's answer is used only if the page is still when the check ends and the layout reads as the solve left it; otherwise it is solved again below, as ever)
      const overlap = isSlide(t) && staticLayoutOn() && direct && !painting();
      if (overlap) { r.onEnd(freshPlacement()); cel.finishFlow(); }
      const early = overlap ? solveLayoutOnce(r) : null;
      const moving = await stillNow(r, kit);
      lap('settle.still', tStill);
      const solvedEarly = early ? await early : null;
      note(moving ? `settle: not still: ${moving}` : 'settle: still');
      // (landed directly, what still moves after the short wait is drawn as it stands: the picture is of that moment)
      // (only MOTION is drawn as it stands: a patient that has not arrived, a number not in or a card not up is not, readiness.ts)
      // (the picture's one deadline ran out on it: failed with the dependency named, and not taken again, `deadline`: a retake waits on the same thing with nothing left to wait with)
      if (r.live() && deadlineRanOut(moving)) throw new SnapshotError('deadline', 'settle', deadlineNow().report());
      if (!r.live() || (moving && (!direct || blocksCapture(moving)))) return r.live() ? moving : 'cancelled';
      if (isSlide(t) && !overlap) r.onEnd(freshPlacement());
      // (the Lobule's tissue plate for this slide's patient is painted in a worker: a picture taken before it is in shows the slide before's tissue. It is the slide's data, never
      //  motion drawn as it stands: waited for, and the capture refused if it does not come. 12 Dec NCPH run 52: slide 7 was drawn after 2 x 400 ms with "plate painted" still up)
      // (and the fine fibres' window, painted in its own worker for where the camera rests: a picture taken before it shows the plate's softer strands. 12 Dec NCPH run 54: slides
      //  5 and 7 waited 2 x 400 ms on 'detail' and were drawn without it)
      // (only while the lobule is in the picture: on the body or the circuit what it paints in the background changes nothing drawn, and Ascites 7, a body slide after a sinusoid one,
      //  waited 2 x 20 s on it, his 12 Dec fd652199 run)
      let waitedForPaint = false;
      if (isSlide(t) && painting()) {
        waitedForPaint = true;
        const tp = clock.nowReal(), was = painting();
        await untilReal(r, () => !painting(), PLATE_WAIT_MS);
        const still = painting();
        note(`settle: the lobule's ${still || was} ${still ? 'still not in after' : 'came in after'} ${Math.round(clock.nowReal() - tp)} ms`);
        if (still && r.live()) return `the lobule ${still} is still being painted`;
      }
      cel.finishFlow();   // (the flow marks' own easing: finished in the next frame, not over dozens of slow ones)
      // The names keep off what is painted: the keep-out boxes were read once, a quarter second after the last change, and a chip still gliding then stays claimed where it was
      // (the zoom pill after the Tests card shuts took "Small bowel" with it). Read again until the claims are the painted chips and no name is half faded.
      // (each look waits for the frames to stop, with the figure not drawn, so those frames cost the page's own work only, then a short real pause: a fixed 300 ms a look before)
      // (the static method: the cards' claims and the names are put to a fixed point in a few passes with no timer in them, layout-once.ts; the loop below is then the same check, once)
      const statik = isSlide(t) && staticLayoutOn();
      settled.delete(r); solvedReading.delete(r); // again() can reuse the request after a choice.
      if (statik) {
        const tLay = clock.nowReal();
        // (the solve that ran beside the still check stands when it converged, the page was still, nothing was painted since and the layout reads as it left it)
        const early = earlySolveStands(solvedEarly, moving, waitedForPaint || !!painting(), layoutReading(), staleWalls().length);
        if (early && solvedEarly) note(`settle: the layout solved beside the still check stands (${solvedEarly.frames} pass(es))`);
        const solved = early && solvedEarly ? solvedEarly : await solveLayoutOnce(r);
        lap('settle.layout', tLay);
        if (o.stableQuiet && direct && !liveDraw && solved.converged && r.live()) settled.set(r, layoutReading());
        if (direct && !liveDraw && solved.converged && r.live()) solvedReading.set(r, layoutReading());
      }
      const maxLooks = statik ? 2 : direct ? 4 : 14;
      let before = labelLevels(), moved = 0;
      const tLooks = clock.nowReal();
      const sleepMs = direct ? DIRECT_SLEEP_MS : SLEEP_WAIT_MS;
      for (let i = 0; i < maxLooks && r.live(); i++) {
        if (staleWalls().length) chromeClaims.reread();
        // (traffic and ambient motion never end and are no state the picture waits for: a slide lets them run in either method. Only the static method let them, and the runner's
        //  lobule and sinusoid slides each waited out two 400 ms sleeps on the fluids going round, 12 Dec run 47)
        await asleep(r, sleepMs, isSlide(t));
        if (!statik) await sleepReal(LOOK_MS);
        const now = labelLevels();
        moved = labelsMoved(before, now); before = now;
        note(`settle: names look ${i + 1}: ${moved} moved, ${staleWalls().length} stale chip(s)`);
        if (!staleWalls().length && moved === 0) {
          // THE QUIET BEFORE THE DRAW: everything the scene still eases (the flow's pause, a patient's colours, the reveal) is let run out HERE, with the figure not drawn, so the one draw of
          // the commit is of the landed picture. Before, these ran after the commit with the drawing on: 5 to 12 draws of 0.5 to 1.5 s each in the quiet wait (12 Dec run, varices-burst 7.3 s).
          await asleep(r, sleepMs, isSlide(t));
          lap('settle.labels', tLooks);
          if (!direct && clock.awake && cel.movingSystems.length && !clock.stats().holds.length) {
            throw new SnapshotError('perpetual-motion', 'settle', `${awakeWhy()}: the figure has a part that never comes to rest, so a still of it is one moment of a loop`);
          }
          return '';
        }
      }
      settled.delete(r);
      lap('settle.labels', tLooks);
      const stale = staleWalls().length;
      const said = [stale ? `${stale} painted chip(s) are not in the names' keep-out list` : '', moved ? `${moved} name(s) still changing their opacity` : ''];
      // (landed directly: what could not be confirmed in its few looks is drawn as it stands, and said in the log)
      if (direct) { note(`settle: drawn as it stands: ${said.filter(Boolean).join('; ')}`); return ''; }
      return said.filter(Boolean).join('; ');
    },

    async commit(_t, r) {
      needContext('commit');
      if (movingOnSlide) freezeForPicture(r);
      if (!liveDraw && !isMicro(_t)) {
        // (no live draw: two frames of the page only, the cards and names place themselves in them; the picture's own draw comes from the capture after the ticket)
        for (const tag of ['snapshot-commit', 'snapshot-commit-2']) {
          await new Promise<void>((ok) => {
            const off = clock.on('tags', () => { off(); ok(); }, 99, { name: 'snapshot-after-draw' });
            r.onEnd(off); clock.invalidate(tag, { draws: 'dom' });
          });
          // (the first frame left the layout as the settle step's solve read it: the second frame has nothing to lay out)
          if (tag === 'snapshot-commit' && staticLayoutOn() && canSkipSecondFrame(solvedReading.get(r), document.fonts?.status, () => staleWalls().length, layoutReading)) {
            note('commit: the layout is as the settle step solved it after the first frame, the second frame skipped');
            break;
          }
        }
        return;
      }
      cel.landEases();
      const d0 = lookCapture.draws;
      // the drawing back on, one ordinary figure invalidation; the draw that answers it, then the tags phase after that draw (the labels place themselves there), and one more frame of the
      // page only (no figure draw: the picture is the one just drawn), so a name the labels' pass moved is laid out before the quiet wait looks
      // (the log times the draw: its own frame's script, then the next frame, which waits for the GPU to finish it; and what the draw built: programs and pictures sent for the
      //  first time are work the GPU does in that draw that could have been done while the page settled)
      const p0 = renderStats()?.programs ?? 0, c0 = clock.nowReal();
      // (what the draw sent, by object: the draw is most of a slide's time on the software renderer)
      const tally = tallyDraws(cel.scene);
      clock.setDrawing(true);
      await whenTags(r, () => lookCapture.draws > d0, () => { clock.invalidate('snapshot-commit'); }).finally(() => { note(`commit: ${tally()}`); });
      const rs = renderStats(), c1 = clock.nowReal();
      note(`commit: the draw's frame took ${Math.round(c1 - c0)} ms to its tags; programs ${p0} -> ${rs?.programs ?? 0}, `
        + `${rs?.newTextures ?? 0} new picture(s) ${(rs?.uploads ?? []).slice(0, 3).join('; ')}, ${rs?.calls ?? 0} draw calls, ${rs?.triangles ?? 0} triangles`);
      // ONE draw: the drawing is held back again the moment it is made (this is the tags phase of that frame), so a scene system's own "I moved" after it asks a frame of the page
      // only and the canvas keeps the picture just drawn (12 Dec run: 2 draws, 639 ms of SwiftShader). A real change after it still fails the ticket's keys.
      if (!isMicro(_t)) clock.setDrawing(false);
      await new Promise<void>((ok) => {
        const off = clock.on('tags', () => { off(); ok(); }, 99, { name: 'snapshot-after-draw' });
        r.onEnd(off); clock.invalidate('snapshot-commit-2', { draws: 'dom' });
      });
      note(`commit: the next frame came ${Math.round(clock.nowReal() - c1)} ms after (the GPU finishing the draw)`);
    },

    quiet(r) {
      // (landed directly: the picture is checked by the keys after it, not by waiting for a loop that may never sleep)
      if (direct && !(current && isMicro(current))) {
        const before = settled.get(r);
        settled.delete(r);
        if (before !== undefined && r.live() && current && isSlide(current) && staticLayoutOn()
          && canSkipHold(before, clock.awake && !movingOnSlide, document.fonts?.status, () => staleWalls().length, layoutReading)) {
          note(`quiet: stable layout after the commit, timer skipped${movingOnSlide && clock.awake ? ' (the page stands frozen for its moving instrument: its held frames change nothing)' : ''}`);
          return Promise.resolve(false);
        }
        return new Promise<boolean>((ok) => { const c = afterReal(QUIET_HOLD_MS, () => ok(false)); r.onEnd(c); });
      }
      // Nothing may be asking for a frame: the clock's loop is asleep (it sleeps when no hold and no ask is left). Looked at when the loop sleeps, for at most QUIET_MS;
      // a draw in that time, or a loop that never
      // sleeps (flow marks going round: chevrons on), is a state that is not still, and says which holds kept it up.
      const d0 = lookCapture.draws;
      return new Promise<boolean>((ok0, no0) => {
        const ok = (again: boolean): void => { if (!again) clock.setSkip(false); ok0(again); };
        const no = (e: SnapshotError): void => { clock.setSkip(false); no0(e); };
        const t0 = clock.nowReal();
        const limit = current && isMicro(current) ? MICRO_QUIET_MS : QUIET_MS;
        let cancel = (): void => {}, noted = false;
        const look = (): void => {
          if (!r.live()) { ok(false); return; }
          // (the static method: the loop is asleep and no draw came since the commit; the late label pass the hold waits for was solved by the layout solve, so no real wait)
          if (!clock.awake && current && isSlide(current) && staticLayoutOn()) { ok(lookCapture.draws !== d0); return; }
          if (!clock.awake) { cancel = afterReal(QUIET_HOLD_MS, () => ok(lookCapture.draws !== d0 || clock.awake)); r.onEnd(cancel); return; }
          if (clock.nowReal() - t0 > limit) {
            const why = `kept asking for frames for ${limit} ms: ${awakeWhy()}`;
            // a scene system that never rests (a ring pulsing on a held catheter) is a picture with no still of it: named as such, not as a wait that ran out
            no(cel.movingSystems.length && !clock.stats().holds.length
              ? new SnapshotError('perpetual-motion', 'commit', `${why}: the figure has a part that never comes to rest, so a still of it is one moment of a loop`)
              : new SnapshotError('not-converged', 'commit', why));
            return;
          }
          if (!noted) { noted = true; note(`quiet: ${awakeWhy()}`); }
          // (looked at again the moment the loop goes to sleep, on the clock's own word, or at the limit: a 40 ms poll before 12 Dec)
          const off = clock.onAwake((on) => { if (!on) { off(); stop(); look(); } });
          const stop = afterReal(Math.max(1, limit - (clock.nowReal() - t0) + 1), () => { off(); look(); });
          cancel = () => { off(); stop(); }; r.onEnd(cancel);
        };
        look();
      });
    },

    keys: pageKeys,
    facts: pageFacts,
  };
}
