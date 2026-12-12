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
import { SnapshotError, type Facts, type Target } from './types.ts';
import type { Host, Keys, Req } from './coordinator.ts';

const afterReal = (ms: number, fn: () => void): (() => void) => { const id = clock.afterReal(fn, ms, 'snapshot-deadline'); return () => { clock.cancel(id); }; };
/** The longest the clock may keep asking for frames after the draw before the state is called not still, ms of real time. */
const QUIET_MS = 20000;
/** How long the loop must stay asleep, with no draw, before the state is taken as still (a late font or label pass starts within this). */
const QUIET_HOLD_MS = 700;
const q = (n: number, k = 4): string => (Number.isFinite(n) ? n.toFixed(k) : 'nan');
const boxKey = (b: { x0: number; y0: number; x1: number; y1: number }): string => `${Math.round(b.x0)},${Math.round(b.y0)},${Math.round(b.x1)},${Math.round(b.y1)}`;
/** The chips painted now that the figure's words are not keeping off (the claims are read 260 ms after a change and can be of a chip still gliding), and the names still fading in or out. */
const staleWalls = (): string[] => { const have = new Set(chromeClaims.boxes.map(boxKey)); return readUiWalls().map(boxKey).filter((k) => !have.has(k)); };
const labelsFading = (): number => [...document.querySelectorAll<HTMLElement>('.lb-layer [data-on]')].filter((e) => { const o = Number(getComputedStyle(e).opacity); return o > 0.02 && o < 0.98; }).length;
const canvasOf = (): HTMLCanvasElement | null => document.querySelector<HTMLCanvasElement>('.stage-root canvas');

/** Resolves once `test()` holds, checked in the clock's tags phase (after each frame) and once at the start; never resolves for a request that has ended. */
function whenTags(r: Req, test: () => boolean, ask: () => void): Promise<void> {
  return new Promise((ok) => {
    if (test()) { ok(); return; }
    const off = clock.on('tags', () => { if (!r.live()) { off(); return; } if (test()) { off(); ok(); } }, 99, { name: 'snapshot-wait' });
    r.onEnd(off);
    ask();
  });
}

/** Waits (on the engine's own protocol) until the model is paused and the worker has said so: `run: false` is a request, the worker's `perfStats` answer comes after it in the
 *  same ordered stream, and the frame the pause made has been taken in by the clock's engine phase (the shown frame is the live one, unless Compare holds another). */
async function pausedForSure(r: Req): Promise<void> {
  play(false);
  const a = await engine().request<{ type: 'perfStats'; reqId: number; running: boolean; morph: boolean; lapse: string }>({ type: 'perfStats' });
  if (!r.live()) return;
  if (a.running || a.morph || a.lapse) throw new SnapshotError('model-not-paused', 'model', `the worker says running=${a.running} morph=${a.morph} lapse=${a.lapse || 'none'}`);
  await whenTags(r, () => !!live.frame && latest.frame === live.frame && live.frame.running === false, () => { clock.invalidate('snapshot-model'); });
}

export function createAppHost(): Host {
  return {
    now: () => performance.now(),
    after: afterReal,
    draws: () => lookCapture.draws,

    async reset(t, r) {
      // Everything the target does not ask for is closed through the app's own actions. The view is NOT sent home here: the ui phase goes straight to the target's.
      // the background slot stays shut while this request owns the page (a job that builds the lobule draws frames of an unchanged picture, for minutes on a software renderer)
      r.onEnd(parkBackground());
      const run = await import('../../ui/case/run.ts');
      if (talkOn()) { leaveTalk(); await sleep(300); }
      if (useCase.getState().phase !== 'off') { run.endCase(); await sleep(150); }
      if (!r.live()) return;
      useShell.setState({ sheet: null, dialog: null });
      useShell.getState().closeAll();
      const tests = useTests.getState();
      if (t.panel === 'none' && tests.open) tests.close();
      if (useTreat.getState().open) useTreat.getState().setOpen(false);
      useCompare.getState().stop();
      selectStructure(null);
      setStainPick('gross');
      if (useShell.getState().toast) useShell.getState().dismissToast();
    },

    async model(t, r) {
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
      // the look, the figure's switches: set in memory only (setState, never the settings' own save), and the figure's automatic detail drops pinned off so a slow draw cannot lower the picture's quality
      if (useSettings.getState().look !== t.look || !useSettings.getState().lookChosen) useSettings.setState({ look: t.look as never, lookChosen: true });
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
      const kit: SettleKit = {
        cardUp: () => t.panel !== 'pressure' || !!document.querySelector('#dock[data-state]'),
        stop: () => !r.live(),
        extra: () => (t.panel === 'pressure' && !document.querySelector('#dock[data-state]') ? 'the Tests card is not up yet' : ''),
      };
      await until(() => !document.querySelector('.sh-waitcue'), 30000);
      clock.setSkip(true);   // (the moves that finish in frames, not in clock time, are finished by the quiet wait below, which puts it back)
      const s = await stillPage((ms) => ms, false, false, kit);
      if (!r.live() || s.moving) return r.live() ? s.moving : 'cancelled';
      cel.finishFlow();   // (the flow marks' own easing: finished in the next frame, not over dozens of slow ones)
      // The names keep off what is painted: the keep-out boxes were read once, a quarter second after the last change, and a chip still gliding then stays claimed where it was
      // (the zoom pill after the Tests card shuts took "Small bowel" with it). Read again until the claims are the painted chips and no name is half faded.
      for (let i = 0; i < 12 && r.live(); i++) {
        if (!staleWalls().length && labelsFading() === 0) return '';
        if (staleWalls().length) chromeClaims.reread();
        await sleep(300);
      }
      const stale = staleWalls().length, fading = labelsFading();
      return stale || fading ? `${stale ? `${stale} painted chip(s) are not in the names' keep-out list` : ''}${stale && fading ? '; ' : ''}${fading ? `${fading} name(s) still fading` : ''}` : '';
    },

    async commit(_t, r) {
      const d0 = lookCapture.draws;
      // one ordinary figure invalidation; the draw that answers it, then the tags phase after that draw (the labels place themselves there)
      await whenTags(r, () => lookCapture.draws > d0, () => { clock.invalidate('snapshot-commit'); });
      await new Promise<void>((ok) => { const off = clock.on('tags', () => { off(); ok(); }, 99, { name: 'snapshot-after-draw' }); r.onEnd(off); clock.invalidate('snapshot-commit-2'); });
    },

    quiet(r) {
      // Nothing may be asking for a frame: the clock's loop is asleep (it sleeps when no hold and no ask is left). Checked every 40 ms for at most QUIET_MS; a draw in that time, or a loop that never
      // sleeps (flow marks going round: chevrons on), is a state that is not still, and says which holds kept it up.
      const d0 = lookCapture.draws;
      return new Promise<boolean>((ok0, no0) => {
        const ok = (again: boolean): void => { if (!again) clock.setSkip(false); ok0(again); };
        const no = (e: SnapshotError): void => { clock.setSkip(false); no0(e); };
        const t0 = performance.now();
        let cancel = (): void => {};
        const look = (): void => {
          if (!r.live()) { ok(false); return; }
          if (!clock.awake) { cancel = afterReal(QUIET_HOLD_MS, () => ok(lookCapture.draws !== d0 || clock.awake)); r.onEnd(cancel); return; }
          if (performance.now() - t0 > QUIET_MS) { const st = clock.stats(); no(new SnapshotError('not-converged', 'commit', `the clock kept asking for frames for ${QUIET_MS} ms (holds: ${st.holds.map(String).join(', ') || 'none'}; timers: ${st.timers.join(', ') || 'none'})`)); return; }
          cancel = afterReal(40, look); r.onEnd(cancel);
        };
        look();
      });
    },

    keys(): Keys {
      const cam = cel.rig.camera, c = canvasOf(), st = useSettings.getState();
      const dock = document.querySelector<HTMLElement>('#dock');
      const rect = dock?.getBoundingClientRect();
      const f = latest.frame;
      return {
        renderKey: [`${c?.width}x${c?.height}@${q(window.devicePixelRatio, 2)}`, document.documentElement.dataset.look ?? '', cel.view, `lite${st.lite ? 1 : 0}`, `blur${st.blur ? 1 : 0}`, `detail${st.figureDetail}`,
          `drop${document.documentElement.dataset.detailDrop ?? ''}`, cam.matrixWorld.elements.map((v) => q(v)).join(','), cam.projectionMatrix.elements.map((v) => q(v)).join(',')].join('|'),
        modelKey: [useEngine.getState().presetId, f ? `${f.gen}:${q(f.t, 6)}:${q(f.clockS, 6)}:${f.running ? 'run' : 'paused'}` : 'noframe', latest.frame === live.frame ? 'shown=live' : 'shown!=live'].join('|'),
        layoutKey: [`${innerWidth}x${innerHeight}`, useTests.getState().open ? `tests:${useTests.getState().pane}:${useTests.getState().sheetSize}` : 'tests:off', useTests.getState().open ? (dock?.dataset.state ?? '') : '',
          useTests.getState().open && rect ? `${Math.round(rect.x)},${Math.round(rect.y)},${Math.round(rect.width)},${Math.round(rect.height)}` : 'nodock',
          `claims:${chromeClaims.boxes.map(boxKey).join(';')}`, `names:${[...document.querySelectorAll('.lb-layer [data-on]')].map((e) => (e.textContent ?? '').trim()).filter(Boolean).sort().join('|')}`, `room:${cel.rig.targetRoom.x},${cel.rig.targetRoom.y},${cel.rig.targetRoom.w},${cel.rig.targetRoom.h}`].join('|'),
        actualView: useShell.getState().view as Keys['actualView'],
        actualPreset: useEngine.getState().presetId ?? '',
      };
    },

    facts(): Facts {
      const c = canvasOf(), st = useSettings.getState();
      return { build: String(import.meta.env.VITE_BUILD ?? 'dev'), canvasW: c?.width ?? 0, canvasH: c?.height ?? 0, cssW: c?.clientWidth ?? 0, cssH: c?.clientHeight ?? 0, dpr: window.devicePixelRatio, lite: !!st.lite, blur: !!st.blur, look: document.documentElement.dataset.look ?? '', view: useShell.getState().view, preset: useEngine.getState().presetId ?? '' };
    },
  };
}
