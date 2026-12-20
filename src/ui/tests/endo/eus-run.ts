// What the EUS-PPG does while the needle plays (eus-ppg.js play / paint, monitor-takeover.js): the figure's own procedure (sceneApi.procedure), the readings taken as the
// needle reaches each vein, the monitor's clock, and the takeover (idle > run > hold > idle: the monitor takes the scope's place for the run and the result's few seconds, a tap on the held result
// takes it away sooner). The phase lives in `useScope` (the scene's devices read it); a word that changes bumps `useEus`, so nothing re-renders per frame.
import { create } from 'zustand';
import { clock } from '../../../clock/frame.ts';
import { latest, useEngine } from '../../../engine/index.ts';
import { sceneApi } from '../../../scene/api.ts';
import { READS, markAt, specOf } from '../../../scene/procedures/kit/proc-anim.js';
import { runCards, type CardRun } from '../../../scene/labels/proc-cards.ts';
import { Vector3 } from 'three';
import { useShell } from '../../shell/store.ts';
import { goToView } from '../../shell/view-actions.ts';
import { useUi } from '../../ui-store.ts';
import { freeRoom } from '../../shell/room.ts';
import { cutRoom } from '../room.ts';
import { tipShot, eusPan } from '../../deck/procs-plan.ts';
import { releaseCamera } from '../cam-release.ts';
import { createTakeover } from '../kit/monitor-takeover.js';
import { EUS, type Reads } from './eus-words.ts';
import { ENDO_WORDS as W } from '../kit/endo-words.js';
import { useScope } from './scope-state.ts';
import { claim } from '../owner.ts';
import { readFrame } from '../slide/reads.ts';
import { M, eusAt, pinLive, resetMonitor } from './eus-source.ts';
import { runKeyOf, runStop, refusalOf, STOP_WORDS, type RunKey } from './eus-guard.ts';

const readsRef = READS as unknown as { eus: Reads };
/** The three readings as the needle has taken them (NaN until each is). */
export const reads = (): Reads => ({ ...readsRef.eus });
/** No reading stands: the run's three numbers back to NaN (a new run, a refused one, a reset). */
const clearReads = (): void => { const r = readsRef.eus; r.pv = r.hv = r.ppg = NaN; };

/** The kept record of a run (the eus-ppg.js: run, step, done, playT). */
export const E = { run: false, step: -1, done: false, got: -1, playT: 0, stop: null as (() => void) | null };
/** Bumps when a word on the card changes: a reading taken, a step, a phase. */
export const useEus = create<{ n: number }>(() => ({ n: 0 }));
const bump = () => { useEus.setState((s) => ({ n: s.n + 1 })); claim('eus', E.run ? `EUS-PPG, step ${Math.max(0, E.step) + 1}` : null); };

/** The takeover's clock (monitor-takeover.js): its phase is the scope store's `eus`. */
export const tk = createTakeover({ onChange: (p: string) => { const ph = p as 'idle' | 'run' | 'hold'; useScope.getState().setEus(ph, ph === 'run' ? E.step : -1); bump(); } }) as {
  phase(): 'idle' | 'run' | 'hold'; shown(): boolean; start(): void; finish(done: boolean): void; close(): void; reset(): void; dispose(): void;
};

let cards: CardRun | null = null;   // (the readings' cards on the figure, and the names standing aside: the quiet)
let hold: { release(): void } | null = null;
const V = new Vector3();
const room = () => { const { vp, device } = useUi.getState(); return cutRoom(freeRoom(vp, device)); };
/** The camera follows the scope as the playProcedure does: the way in as one glide behind the tip, then a close shot where it works, home when it is out. */
let camAt = '';
function camera(shot: string): void {
  if (!shot) return;
  const tip = sceneApi.procedure.tip(V);
  if (!tip) return;
  if (shot === 'way') {
    if (camAt !== 'way') { camAt = 'way'; const sh = eusPan(tipShot('way', tip)); if (sh) sceneApi.goToSlide(sh, room()); }
    sceneApi.follow([tip.x, tip.y, tip.z]);
    return;
  }
  if (shot === camAt) return;
  const sh = eusPan(tipShot(shot, tip));
  if (!sh) return;
  camAt = shot; sceneApi.follow(null); sceneApi.goToSlide(sh, room());   // (guided moves timed by their reach: the one timing table, camera audit D4)
}
const camHome = () => { camAt = ''; releaseCamera(); };
const wake = () => { hold ||= clock.hold('eus-ppg'); };
/** The patient and the engine's verdict on the needle's two veins, as the readings are taken now. */
const keyNow = (): RunKey => runKeyOf(useEngine.getState().presetId, readFrame(latest.frame)?.metrics as object | undefined);
let began: RunKey | null = null, stopping = false;
const sleep = () => { hold?.release(); hold = null; };

/** Measure › EUS-PPG: the needle on the anatomy, the monitor taking the scope's place. */
export function playEus(): void {
  if (clock.now() - E.playT < 600 || E.run) return;
  E.playT = clock.now();
  if (sceneApi.procedure.playing || sceneApi.procedure.tip(V)) { useShell.getState().say(W.eusBusy); return; }
  // (the engine says the needle cannot read both veins: no run, no old reading left standing, and the reason in plain words)
  const no = refusalOf(readFrame(latest.frame)?.metrics as object | undefined);
  clearReads();
  if (no) { useShell.getState().say(no); bump(); return; }
  began = keyNow(); stopping = false;
  if (useShell.getState().view !== 'anatomic') goToView('anatomic');   // (the leaveFor: the needle is drawn on the body, so the Circuit, the lobule and the sinusoid close first)
  camAt = '';
  E.run = true; E.step = 0; E.done = false; E.got = -1; M.run = true;
  tk.start();
  resetMonitor();   // (a new run: the monitor starts afresh, waiting for the needle)
  wake(); bump();
  const spec = specOf('eus') as { capture(i: number, rd: unknown, f: unknown): void };
  cards?.end(); cards = runCards('eus', { quiet: true });
  sceneApi.procedure.play('eus', {
    onFrame: (r) => {
      // (the patient or the engine's verdict on the two veins moved since the run began: it ends here, nothing taken is kept, and the card says so)
      const why = began && !stopping ? runStop(began, keyNow()) : null;
      if (why) { stopping = true; useShell.getState().say(STOP_WORDS[why]); clock.after(() => { resetEus(); }, 0, 'eus-stop'); }
      if (stopping) return;
      const t = sceneApi.procedure.playing?.t ?? 0;
      eusAt(t);
      cards?.frame(t, latest.frame);
      camera(String(r.shot || ''));
      if (r.step !== E.step && r.step >= 0) { E.step = r.step; useScope.getState().setEus('run', r.step); bump(); }
      // each reading is taken once its callout has come (the needle has reached the vein and the pressure has settled): the model's frame then
      const mk = r.step < 0 ? -1 : t >= markAt('eus', r.step) ? r.step : r.step - 1;
      for (let i = E.got + 1; i <= mk; i++) { spec.capture(i, readsRef.eus, readFrame(latest.frame)); E.got = i; bump(); }
      if (t >= EUS.T.end - 1) E.done = true;
    },
    // (a run whose patient or veins changed in its last frames is not a result either)
    onEnd: () => {
      const ok = E.done && !stopping && !(began && runStop(began, keyNow()));
      camHome(); cards?.end(); cards = null; E.run = false; M.run = false; E.step = -1; E.done = ok;
      tk.finish(ok); pinLive(); sleep(); bump();
    },
    // stopped before its end (the Tests card closed, a new patient, another control stopped the layer): give back the camera, the readings and the owner, whatever phase it was in
    onStop: () => { camHome(); resetEus(); },
  });
}

/** The card going away, or a new patient: stop what plays and give the scope back. */
export function resetEus(): void {
  if (sceneApi.procedure.playing?.kind === 'eus') sceneApi.procedure.stop();   // (its onStop gives the camera back)
  if (camAt) camHome();   // (a claim the layer no longer shows, e.g. the run ended in the same frame)
  cards?.end(); cards = null;
  E.run = false; M.run = false; E.step = -1; E.done = false; began = null; stopping = false;
  clearReads();
  tk.reset(); sleep(); bump();
}
