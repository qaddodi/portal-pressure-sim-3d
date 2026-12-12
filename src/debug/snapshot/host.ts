// The app's side of the snapshot coordinator: each phase is done through the owner that already does it for a person (the patient flow, the Tests card's own action, the view
// switch, the look store, the camera's hand), with a wait that ends on what the app reports, never on a guess (docs/snapshot.md). Loaded only on a preview or local page with
// ?capture&snapshot (main.tsx); the live build does not contain it.
import { clock } from '../../clock/frame.ts';
import { useEngine, engine, latest, live } from '../../engine/index.ts';
import { useShell } from '../../ui/shell/store.ts';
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
import { stillPage, sleep, until, type SettleKit } from '../../ui/debug/audit/capture-settle.ts';
import { parkBackground } from '../../clock/idle.ts';
import { chromeClaims } from '../../scene/labels/chrome-claims.ts';
import { readUiWalls } from '../../scene/circuit/ui-walls.ts';
import { lookCapture } from '../look-hook.ts';
import { readRect, readMetric } from '../../ui/layout-snap.ts';
import type { LookChoice } from '../../looks/looks.ts';
import { SnapshotError, isSlide, isMicro, isBody, type AnyTarget, type Facts, type Target } from './types.ts';
import { traceStart, note, awakeWhy, needContext, afterReal, QUIET_MS, QUIET_HOLD_MS, q, boxKey, staleWalls, labelLevels, labelsMoved, canvasOf, whenTags, pausedForSure } from './host-lib.ts';
import { acceptSlide, modelSlide, finishSlide, movingOf } from './host-slide.ts';
import { pageKeys, pageFacts } from './host-keys.ts';
import { showMicro, finishMicro, microDeadline, MICRO_QUIET_MS } from './host-micro.ts';
import type { Host, Keys, Req } from './coordinator.ts';

/** How long a page that keeps the loop awake is waited for before its time is stopped, ms of real time (a moving part is known at once; the figure's own late label or font pass is over well within it). */
const FREEZE_AFTER_MS = 2500;

export function createAppHost(): Host {
  // (the target the request holds: the quiet wait's limit is the target's, a microscopy view finishes its strands and pictures in bands for far longer than a body does)
  let current: AnyTarget | null = null;
  // (what moves on the slide taken now: a moving trace or a time-lapse, said once by the accept step; '' for a still one)
  let movingOnSlide = '';
  return {
    now: () => clock.nowReal(),
    after: afterReal,
    draws: () => lookCapture.draws,

    async accept(t) { movingOnSlide = ''; if (isSlide(t)) { await acceptSlide(t); movingOnSlide = await movingOf(t); } },

    async finish(t, r) { needContext('commit'); if (isMicro(t)) finishMicro(t); return isSlide(t) ? finishSlide(t, r) : undefined; },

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
      traceStart();
      current = t;
      // (a request that froze the page's time puts it back whenever it ends, however it ends)
      r.onEnd(() => { if (clock.frozen) { clock.freeze(false); } clock.setDrawing(true); });
      if (!isSlide(t)) r.onEnd(parkBackground());
      const run = await import('../../ui/case/run.ts');
      if (talkOn() && !isSlide(t)) { leaveTalk(); await sleep(300); }
      if (useCase.getState().phase !== 'off') { run.endCase(); await sleep(150); }
      if (!r.live()) return;
      useShell.setState({ sheet: null, dialog: null });
      useShell.getState().closeAll();
      const tests = useTests.getState();
      if ((!isBody(t) || t.panel === 'none') && tests.open) tests.close();
      if (useTreat.getState().open) useTreat.getState().setOpen(false);
      useCompare.getState().stop();
      selectStructure(null);
      setStainPick('gross');
      if (useShell.getState().toast) useShell.getState().dismissToast();
    },

    async model(t, r) {
      if (isSlide(t)) { await modelSlide(t, r); return; }
      if (useEngine.getState().status !== 'ready') throw new SnapshotError('engine-not-ready', 'model', `the engine is ${useEngine.getState().status}`);
      if (useEngine.getState().presetId !== t.preset) {
        const { loadPatient } = await import('../../ui/patients/index.ts');
        // (quiet: a snapshot is not the learner's session; nothing is kept, no note is said)
        const ok = await loadPatient(t.preset, { as: 'quiet' });
        if (!r.live()) return;
        if (!ok) throw new SnapshotError('load-refused', 'model', `the patient ${t.preset} did not load`);
        if (useEngine.getState().presetId !== t.preset) throw new SnapshotError('wrong-patient', 'model', `${t.preset} was loaded but the page holds ${useEngine.getState().presetId}`);
      }
      await pausedForSure(r);
    },

    async ui(t, r) {
      needContext('ui');
      if (isMicro(t)) {
        // the look and the chevrons as for a body shot; the view and its parts are made by the micro step below
        if (useSettings.getState().look !== t.look || !useSettings.getState().lookChosen) useSettings.setState({ look: t.look as LookChoice, lookChosen: true });
        if (useSettings.getState().autoDetail) useSettings.setState({ autoDetail: false });
        const bl = useBlood.getState();
        if (bl.chevrons !== t.chevrons || bl.keyChevrons) { useBlood.setState({ chevrons: t.chevrons, keyChevrons: false }); sceneApi.setBlood({}); }
        await showMicro(t, r);
        if (!r.live()) return;
        clock.setSkip(true); r.onEnd(() => { clock.setSkip(false); });
        clock.invalidate('snapshot-ui');
        return;
      }
      if (isSlide(t)) {
        // the look and the figure's switches, as for a body shot; the view, the camera and the cards are the talk's own
        r.onEnd(parkBackground());
        if (useSettings.getState().look !== t.look || !useSettings.getState().lookChosen) useSettings.setState({ look: t.look as LookChoice, lookChosen: true });
        if (useSettings.getState().autoDetail) useSettings.setState({ autoDetail: false });
        const b = useBlood.getState();
        if (b.chevrons !== t.chevrons || b.keyChevrons) { useBlood.setState({ chevrons: t.chevrons, keyChevrons: false }); sceneApi.setBlood({}); }
        clock.setSkip(true); r.onEnd(() => { clock.setSkip(false); });
        clock.invalidate('snapshot-ui');
        return;
      }
      if (!isBody(t)) throw new SnapshotError('unsupported', 'ui', 'this kind of target is not part of this host yet');
      // the look, the figure's switches: set in memory only (setState, never the settings' own save); the figure's automatic detail is pinned off,
      // so a slow draw cannot lower the picture's quality
      if (useSettings.getState().look !== t.look || !useSettings.getState().lookChosen) useSettings.setState({ look: t.look as LookChoice, lookChosen: true });
      if (useSettings.getState().autoDetail) useSettings.setState({ autoDetail: false });
      const b = useBlood.getState();
      if (b.chevrons !== t.chevrons || b.keyChevrons) { useBlood.setState({ chevrons: t.chevrons, keyChevrons: false }); sceneApi.setBlood({}); }
      // the Tests card's Pressure pane at Half through the same action daily-stage uses
      if (t.panel === 'pressure') { useTests.getState().show('profile'); useTests.getState().setSheetSize(0); }
      if (useShell.getState().view !== t.view) { if (!goToView(t.view)) throw new SnapshotError('view-refused', 'ui', `the ${t.view} view is not drawn yet`); }
      // the hand's pan and zoom back to the fit, the turn to the target's (nothing is changed when it is already there, so no draw is asked for nothing)
      const h = cel.rig.handView, want = (t.orbitDeg * Math.PI) / 180;
      if (h.k !== 1 || h.x !== 0 || h.y !== 0 || Math.abs(cel.rig.orbitAngle - want) > 1e-6) sceneApi.setCameraView({ orbit: want, k: 1, x: 0, y: 0 });
      // (finite transitions: the clock's own skip mode counts a slow frame's real time as motion, so a glide lands in the frame that is drawn instead of in dozens of them. Held from here to the end
      //  of the settle wait only; every request's end puts it back. The stall rule stays as it is for every person's page.)
      clock.setSkip(true); r.onEnd(() => { clock.setSkip(false); });
      await until(() => useShell.getState().view === t.view, 8000);
      if (!r.live()) return;
      if (useShell.getState().view !== t.view) throw new SnapshotError('view-refused', 'ui', `the page stayed on ${useShell.getState().view}`);
      clock.invalidate('snapshot-ui');
    },

    async settle(t, r) {
      const pressure = isBody(t) && t.panel === 'pressure';
      const kit: SettleKit = isSlide(t)
        ? { cardUp: () => !!document.querySelector('.dk-card[data-phase="in"], .dk-plate[data-phase="in"]'), stop: () => !r.live() }
        : {
          cardUp: () => !pressure || !!document.querySelector('#dock[data-state]'),
          stop: () => !r.live(),
          extra: () => (pressure && !document.querySelector('#dock[data-state]') ? 'the Tests card is not up yet' : ''),
        };
      await until(() => !document.querySelector('.sh-waitcue'), 30000);
      clock.setSkip(true);   // (the moves that finish in frames, not in clock time, are finished by the quiet wait below, which puts it back)
      const s = await stillPage((ms) => ms, false, false, kit);
      if (!r.live() || s.moving) return r.live() ? s.moving : 'cancelled';
      cel.finishFlow();   // (the flow marks' own easing: finished in the next frame, not over dozens of slow ones)
      // The names keep off what is painted: the keep-out boxes were read once, a quarter second after the last change, and a chip still gliding then stays claimed where it was
      // (the zoom pill after the Tests card shuts took "Small bowel" with it). Read again until the claims are the painted chips and no name is half faded.
      let before = labelLevels(), moved = 0;
      for (let i = 0; i < 14 && r.live(); i++) {
        if (staleWalls().length) chromeClaims.reread();
        await sleep(300);
        const now = labelLevels();
        moved = labelsMoved(before, now); before = now;
        if (!staleWalls().length && moved === 0) return '';
      }
      const stale = staleWalls().length;
      const said = [stale ? `${stale} painted chip(s) are not in the names' keep-out list` : '', moved ? `${moved} name(s) still changing their opacity` : ''];
      return said.filter(Boolean).join('; ');
    },

    async commit(_t, r) {
      needContext('commit');
      const d0 = lookCapture.draws;
      // (a frozen page's figure was held back after the last pass: draw it once more, at the stopped moment)
      if (clock.frozen) clock.setDrawing(true);
      // one ordinary figure invalidation; the draw that answers it, then the tags phase after that draw (the labels place themselves there)
      await whenTags(r, () => lookCapture.draws > d0, () => { clock.invalidate('snapshot-commit'); });
      await new Promise<void>((ok) => { const off = clock.on('tags', () => { off(); ok(); }, 99, { name: 'snapshot-after-draw' }); r.onEnd(off); clock.invalidate('snapshot-commit-2'); });
    },

    quiet(r) {
      // Nothing may be asking for a frame: the clock's loop is asleep (it sleeps when no hold and no ask is left). Checked every 40 ms for at most QUIET_MS; a draw in that time is a state that
      // is not still, and says which holds kept it up. A page whose loop never sleeps (a moving trace, a time-lapse, a part that never comes to rest: flow marks going round, a ring pulsing on a
      // held catheter, the Sinusoid's strands) is not refused: its time is STOPPED at one moment (clock.freeze), the figure is drawn once at that moment and held (no more draws), and the
      // picture is of that moment (docs/snapshot.md). The ticket says `frozen`.
      const d0 = lookCapture.draws;
      return new Promise<boolean>((ok0, no0) => {
        const ok = (again: boolean): void => { if (!again && !clock.frozen) clock.setSkip(false); ok0(again); };
        const no = (e: SnapshotError): void => { clock.setSkip(false); no0(e); };
        const t0 = clock.nowReal();
        const limit = current && isMicro(current) ? MICRO_QUIET_MS : QUIET_MS;
        let cancel = (): void => {}, noted = false;
        if (clock.frozen) {
          // (the second and later passes of a frozen page: the loop keeps running at the stopped moment, only the figure's draw is held back; the figure must not draw in the hold)
          clock.setDrawing(false);
          const d1 = lookCapture.draws;
          cancel = afterReal(QUIET_HOLD_MS, () => ok(lookCapture.draws !== d1)); r.onEnd(cancel);
          return;
        }
        const freezeNow = (why: string): void => {
          note(`frozen: ${why}`);
          clock.freeze(true);
          // (a CSS or Web animation runs on the browser's own clock, not the app's: stopped where it stands, and let go again when the request ends)
          const paused = document.getAnimations().filter((a) => a.playState === 'running');
          for (const a of paused) a.pause();
          r.onEnd(() => { for (const a of paused) { try { a.play(); } catch { /* (an animation that ended or was removed) */ } } });
          // (the figure draws once more at the stopped moment: this pass answers "again")
          ok(true);
        };
        const look = (): void => {
          if (!r.live()) { ok(false); return; }
          if (!clock.awake) { cancel = afterReal(QUIET_HOLD_MS, () => ok(lookCapture.draws !== d0 || clock.awake)); r.onEnd(cancel); return; }
          const elapsed = clock.nowReal() - t0;
          // a part that never rests (scene systems moving with no hold asking: a ring, the strands) or a running instrument is known soon; a view that is still laying its pictures up in bands is not
          // (that one ends by itself): it is waited for to its own limit
          const never = cel.movingSystems.length > 0 && !clock.stats().holds.length;
          const moving = !!current && isSlide(current) && !!movingOnSlide;
          if (elapsed > (never || moving ? FREEZE_AFTER_MS : limit)) { freezeNow(`${awakeWhy()}`); return; }
          if (!noted) { noted = true; note(`quiet: ${awakeWhy()}`); }
          cancel = afterReal(40, look); r.onEnd(cancel);
        };
        look();
      });
    },

    keys: pageKeys,
    facts: pageFacts,
  };
}
