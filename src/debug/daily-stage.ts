// The daily picture check's page side (daily-states.ts): `window.__look.stage(scene)` puts the app into one named scene in place, through the app's own actions (the same ones the
// capture, the stress capture and the promotion pictures use: page/live.ts openEntry, stress/moves.ts standAt, case/run.ts, bigtime/open.ts), waits until it is still with the
// capture's own wait (capture-settle.ts stillPage), and pauses the model so two runs of one build give one picture. Every scene starts from the free figure on its own patient:
// what the scene before left open is closed first, so a scene never depends on the one before it. Loaded only on a preview page with ?capture (look-app.ts).
import { useShell } from '../ui/shell/store.ts';
import { holdTraces, useEngine } from '../engine/index.ts';
import { useTests } from '../ui/tests/store.ts';
import { useTreat } from '../ui/treat/store.ts';
import { useCase } from '../ui/case/store.ts';
import { selectStructure } from '../ui/action/selection.ts';
import { talkOn } from '../state/deck.ts';
import { leaveTalk } from '../ui/shell/talk.ts';
import { setStainPick } from '../ui/shell/figure-switch.ts';
import { sceneOf } from './daily-states.ts';
import { cel, sceneApi } from '../scene/api.ts';
import { useUpdate } from '../pwa/update-state.ts';
import { stillPage, until, sleep, MENU_ROWS, type SettleKit } from '../ui/debug/audit/capture-settle.ts';

export interface StageResult { scene: string; ok: boolean; moving: string; note: string; preset: string; view: string }

const real = (ms: number): number => ms;
const kit = (up: () => boolean, why: string): SettleKit => ({ cardUp: up, extra: () => (up() ? '' : why) });
const nothingKit: SettleKit = { cardUp: () => true };

/** Back to the free figure: no talk, no case, no sheet, no panel, the anatomic view, no stain. */
async function clear(): Promise<void> {
  const run = await import('../ui/case/run.ts');
  if (talkOn()) { leaveTalk(); await sleep(300); }
  if (useCase.getState().phase !== 'off') { run.endCase(); await sleep(150); }
  useShell.getState().clearOverlays();
  useShell.getState().closeAll();
  if (useTests.getState().open) useTests.getState().close();
  if (useTreat.getState().open) useTreat.getState().setOpen(false);
  selectStructure(null);
  setStainPick('gross');
  if (useShell.getState().view !== 'anatomic') { const { goToView } = await import('../ui/shell/view-actions.ts'); goToView('anatomic'); }
  await sleep(200);
}

/** What changes from one day to the next without the app changing, kept out of the picture (memory and this page only): the build's own commit in Settings' first row, the row's
 *  "Update now" and the "A new version is ready" toast (both say a deploy landed, which the run's summary says instead). Otherwise every Settings picture would be "changed" every day. */
function quietTheDay(): void {
  if (useUpdate.getState().commit !== null) useUpdate.getState().clear();
  if (useShell.getState().toast) useShell.getState().dismissToast();
  const commit = document.querySelector<HTMLElement>('#settings-build .bt-text');
  if (commit) commit.style.visibility = 'hidden';
}

async function patient(id: string): Promise<void> {
  if (useEngine.getState().presetId === id) return;
  const { loadPatient } = await import('../ui/patients/index.ts');
  const f0 = useEngine.getState().frames;
  const unhold = holdTraces('daily-stage');   // (a settled patient posts a frame a second: this waits for three, so it asks for one at every check while it waits)
  await loadPatient(id);
  await until(() => useEngine.getState().frames >= f0 + 3, 15000);
  unhold();
}

/** The Lobule is made once per page and on a software GPU that takes minutes (the weld plan read in, the first plate painted in the worker): it is asked for when the page's first
 *  scene is staged, so it is ready by the time its scene comes, as the quiet ladder would ask on a person's fast link. Once per page. */
let microAsked = false;
/** What the Lobule's preparation is on, for a picture taken while it was still being made. */
const microNow = (): string => (cel.microPrimedNow ? 'ready' : cel.microWhat || 'not started');

/** Puts the page into `scene` and waits until it is still. Never throws: a scene that cannot be reached says why in `note` and is taken as it stands. */
export async function stage(id: string): Promise<StageResult> {
  const scene = sceneOf(id);
  const out = (ok: boolean, moving: string, note: string): StageResult => ({ scene: id, ok, moving, note, preset: useEngine.getState().presetId ?? '', view: useShell.getState().view });
  if (!scene) return out(false, '', `no scene called ${id}`);
  const { play } = await import('../ui/shell/transport.ts');
  let note = '', k: SettleKit = nothingKit;
  if (!microAsked) { microAsked = true; sceneApi.prepareMicro(); }
  try {
    await clear();
    await patient(scene.preset);
    play(false);
    switch (id) {
      case 'free-healthy': break;
      case 'talk-two-cards': {
        // (the talk opened first with a long wait: its own chunk and its first card take a while on a software GPU; standAt then walks to the slide's end, as the stress capture does)
        const { standAt } = await import('../ui/debug/stress/moves.ts');
        const { deckKit } = await import('../ui/debug/audit/capture-settle.ts');
        const { startTalk } = await import('../ui/shell/talk.ts');
        const { talkId } = await import('../state/deck.ts');
        const { useUi } = await import('../ui/ui-store.ts');
        // (Circuit 4: a words card and a chart card over the Circuit, all still. Variceal bleed 13 bled and beat on every picture: 2 % of the screen moved between two takes)
        const deck = 'circuit';
        startTalk(deck, 0);
        await until(() => talkId() === deck && useUi.getState().stops.length > 0 && !!document.querySelector('.dk-card[data-phase="in"]'), 120000);
        note = (await standAt(deck, 3, () => false)) ?? '';
        k = deckKit;
        break;
      }
      case 'tests-half':
      case 'gastric': {
        const t = useTests.getState();
        t.show(id === 'gastric' ? 'endoscopy' : 'profile');
        useTests.getState().setSheetSize(0);
        if (id === 'gastric') { const { useScope } = await import('../ui/tests/endo/scope-state.ts'); useScope.getState().askSite('gas'); }
        k = kit(() => !!document.querySelector('#dock[data-state]') && (id !== 'gastric' || !!document.querySelector('.endo[data-site="gas"]')), 'the Tests card is not up yet');
        break;
      }
      case 'treat': useTreat.getState().setOpen(true); k = kit(() => useTreat.getState().open, 'Treat has not opened yet'); break;
      case 'lobule-stain': {
        const { goToView } = await import('../ui/shell/view-actions.ts');
        goToView('lobule');
        await until(() => useShell.getState().view === 'lobule', 8000);
        setStainPick('trichrome');
        // (the lobule is made on first visit: "Preparing the lobule…" stands for minutes on a software GPU)
        await until(() => cel.microPrimedNow && !document.querySelector('.sh-waitcue'), 600000);
        if (!cel.microPrimedNow) note = `the lobule was still being made after 10 minutes (${microNow()})`;
        break;
      }
      case 'case-stop': {
        const run = await import('../ui/case/run.ts');
        const { caseUp, stopKit } = await import('../ui/debug/audit/capture-cases.ts');
        if (!(await run.startCase('hist-ascites'))) { note = 'the Ascites case did not start'; break; }
        await until(caseUp, 25000);
        const stops = useCase.getState().stops, i = Math.min(3, stops.length - 1);
        if (useCase.getState().at !== i || useCase.getState().phase !== 'stop') run.goStop(i);
        await until(() => useCase.getState().phase === 'stop' && useCase.getState().at === i, 5000);
        k = stopKit(i, stops[i]!);
        break;
      }
      case 'menu':
        useShell.getState().setMenu({ menuTab: 'present', menuQuery: '' }); useShell.getState().open('menu');
        k = kit(() => useShell.getState().sheet === 'menu' && !!document.querySelector(MENU_ROWS), 'the menu has not opened yet');
        break;
      case 'settings': useShell.getState().open('settings'); k = kit(() => useShell.getState().sheet === 'settings', 'Settings has not opened yet'); break;
      case 'chart': {
        const { openHistory } = await import('../ui/histories/open.ts');
        const { openChart } = await import('../ui/bigtime/open.ts');
        if (!(await openHistory('hist-ascites'))) { note = 'the Ascites patient would not open'; break; }
        openChart({ side: 'graph' });
        k = kit(() => useShell.getState().sheet === 'timeline' && !!document.querySelector('.bt'), 'the chart has not opened yet');
        break;
      }
      default: note = `scene ${id} has no recipe`;
    }
  } catch (e) { note = `${note ? `${note}; ` : ''}${String(e).slice(0, 200)}`; }
  // (anything still being made says "Preparing…": the lobule, a pane, a dive; on a software GPU that can take a minute, longer than the capture's own wait)
  await until(() => !document.querySelector('.sh-waitcue'), 90000);
  let r = await stillPage(real, false, false, k);
  if (r.moving) r = await stillPage(real, false, false, k);
  play(false);   // (a talk or a case sets the model going: it stands still for the picture, as the look board's states do)
  quietTheDay();
  await sleep(400);
  return out(!note && !r.moving, r.moving, [note, r.perpetual].filter(Boolean).join('; '));
}
