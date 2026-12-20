// The app's side of the look board (WP11): an address with `capture` (preview copy or a local run only) makes the page apply one look-board state in place and hand out its canvas.
//   ?capture&look=dark&preset=cirr-decomp&view=circuit&chevrons=0&orbit=25
// `window.__look.apply(state)` moves the page to another state without reloading (the board visits a device's states one after another that way); `capture()` reads the canvas in the
// frame that draws it (look-hook.ts) and returns a PNG. The look, the figure's switches and the patient are set in memory only: nothing here writes the viewer's own settings.
import { useSettings } from '../state/settings.ts';
import type { LookChoice } from '../looks/looks.ts';
import { useShell } from '../ui/shell/store.ts';
import { holdTraces, useEngine } from '../engine/index.ts';
import { clock } from '../clock/frame.ts';
import { cel, sceneApi } from '../scene/api.ts';
import { useBlood } from '../scene/blood/options.ts';
import { parseState, type LookState } from './look-states.ts';
import { lookCapture } from '../scene/gl/look-hook.ts';

export interface CaptureInfo { settled: boolean; ms: number; w: number; h: number; look: string; view: string; preset: string; build: string }
export interface LookApi {
  apply(s: Partial<LookState> & { chevrons?: boolean }): Promise<{ settled: boolean; ms: number }>;
  capture(): Promise<{ blob: Blob; info: CaptureInfo }>;
  ready: Promise<{ settled: boolean; ms: number }>;
  /** The daily picture check (daily-states.ts): puts the page into one named scene in place and waits until it is still (daily-stage.ts). */
  stage(scene: string): Promise<import('./daily-stage.ts').StageResult>;
}

const sleep = (ms: number) => new Promise<void>((ok) => clock.after(ok, ms));
async function until(test: () => boolean, ms: number): Promise<boolean> { const t0 = clock.now(); while (!test()) { if (clock.now() - t0 > ms) return false; await sleep(50); } return true; }

/** The look and the figure's switches, set before the first paint (held in memory only: the viewer's own saved settings are not touched). */
export function applyBefore(search: string): void {
  const st = parseState(search);
  if (!st) return;
  if (st.look) useSettings.getState().setUnsaved({ look: st.look as LookChoice, lookChosen: true });
  if (!st.chevrons) useBlood.getState().setUnsaved({ chevrons: false, keyChevrons: false });   // (memory only: the viewer's saved Blood choices are not touched)
}

let cur: { preset?: string; view?: string; look?: string; orbit: number } = { orbit: 0 };

async function apply(s: Partial<LookState> & { chevrons?: boolean }) {
  const { settle } = await import('../ui/debug/page/live.ts');
  const { loadPatient } = await import('../ui/patients/index.ts');
  const { goToView } = await import('../ui/shell/view-actions.ts');
  const { play } = await import('../ui/shell/transport.ts');
  if (s.look && s.look !== cur.look) { useSettings.getState().setUnsaved({ look: s.look as LookChoice, lookChosen: true }); cur.look = s.look; }
  if (s.chevrons !== undefined) { useBlood.getState().setUnsaved({ chevrons: s.chevrons, keyChevrons: false }); sceneApi.setBlood({}); }
  await until(() => useEngine.getState().status === 'ready' && useEngine.getState().frames > 0, 60000);
  if (s.preset && s.preset !== useEngine.getState().presetId) {
    const f0 = useEngine.getState().frames;
    const unhold = holdTraces('look-app');   // (a settled patient posts a frame a second: this waits for three, so it asks for one at every check while it waits)
    await loadPatient(s.preset); cur.preset = s.preset;
    await until(() => useEngine.getState().frames >= f0 + 3, 15000);
    unhold();   // (the new patient's own frames reach the figure before the model is paused)
  }
  play(false);   // the model stands still, so two captures of one state are the same picture
  await sleep(250);
  if (s.view && s.view !== useShell.getState().view) { cur.view = s.view; goToView(s.view); }
  const turn = s.orbit ?? 0;
  if (turn !== cur.orbit || turn) { cur.orbit = turn; if (cel.rig.setOrbit((turn * Math.PI) / 180)) clock.invalidate('look-orbit'); }
  clock.invalidate('look-apply');
  await sleep(300);
  return settle({ timeoutMs: 30000, quietMs: 900 });
}

function capture(): Promise<{ blob: Blob; info: CaptureInfo }> {
  return new Promise((ok, no) => {
    const give = clock.after(() => { no(new Error('no frame was drawn to read')); }, 8000);
    lookCapture.ask((canvas) => {
      canvas.toBlob((blob) => {
        clock.cancel(give);
        if (!blob) { no(new Error('the canvas gave no picture')); return; }
        ok({ blob, info: {
          settled: true, ms: 0, w: canvas.width, h: canvas.height, look: document.documentElement.dataset.look ?? '', view: useShell.getState().view,
          preset: useEngine.getState().presetId ?? '', build: String(import.meta.env.VITE_BUILD ?? 'dev'),
        } });
      }, 'image/png');
    });
    clock.invalidate('look-capture');
  });
}

/** Mount `window.__look` and apply the address's own state. */
export function mountLookCapture(search: string): void {
  const st = parseState(search);
  if (!st) return;
  const ready = apply(st);
  (window as unknown as { __look: LookApi }).__look = { apply, capture, ready, stage: async (scene) => (await import('./daily-stage.ts')).stage(scene) };
}
