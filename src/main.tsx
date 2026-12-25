// Boot order: the saved look (before anything paints) → fonts and the engine's first patient, in parallel → React → the first card.
// Nothing is shown before it is ready: the screen is the look's ground until then, never white, never half-styled.
// The first two imports, before any module that could pull in a component's own sheet: the bundler orders stylesheets by first import, so the lifted base sheets are always below the app's own and
// equal-specificity rules cannot flip with the load order of a chunk (24 Nov: a lone slider filled half the action card). tests/css-same-selector.test.ts holds this.
// The first names the cascade's layers once, in order (first line of styles/tokens.css): a layer is placed where first named, so no sheet is read before it (tests/css-layers.test.ts).
// (the app's base stylesheets, src/ui/styles, the lifted chrome is styled by them)
import './ui/styles/index.css';
// (the page rules: in the `components` layer with the sheets it restates, where specificity and then order decide, as the build has always loaded it, after them)
import './ui/shell/global.css';
import './boot/started.ts';
import { engineBooted } from './boot/engine-start.ts';   // (second, before any other module is evaluated: the engine's worker computes the first patient while the main thread builds the scene; boot/engine-start.ts)
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/base-overrides.css';   // 3D's own changes to the copied base rules, same selectors, loaded after them (the copies are never edited)
import './ui/shell/ease.css';   // every control eases its state changes (zero weight: a control's own transition wins)
import './ui/humanized.css';   // the pills, chips and badges taken off: plain words (docs/HUMANIZED-DESIGN.md; tests/no-dot-pills.test.ts)
import './ui/numbers.css';   // which digits are tabular (the `numbers` layer): after every component, no !important (tests/numbers-proportional.test.ts)
import './ui/glass.css';   // the one glass for every panel, menu, pill and card (tests/glass.test.ts)
import './ui/shell/focus-ring.css';   // last: the one focus-ring rule, a ring only for the keyboard and one per control (tests/focus-ring.test.ts)
import { applyLook, launchImages, resolveLook } from './looks/looks.ts';
import { lookGlide } from './looks/glide.ts';
import { followDevice } from './looks/follow-device.ts';
import { useSettings, applyGlass, applyWordsSize } from './state/settings.ts';
import { bootLite } from './state/lite.ts';
import { fontsReady } from './boot/fonts.ts';
import { appStylesReady } from './boot/styles.ts';
import { useEngine } from './engine/index.ts';
import { App } from './App.tsx';
import { hasWebGL2, softwareRenderer } from './boot/webgl.ts';
import { layoutOnly } from './boot/layout-only.ts';
import { NoWebGL } from './ui/shell/NoWebGL.tsx';
import { BootCrash } from './ui/shell/BootCrash.tsx';
import { AppBoundary } from './ui/shell/AppBoundary.tsx';
import { markStale } from './boot/lazy-retry.ts';
import { useShell } from './ui/shell/store.ts';
import { UPDATE_TOAST } from './pwa/register.ts';
import { reloadKeepingState } from './boot/reload.ts';
import { installLayoutClass } from './ui/layout/layout-class.ts';
import { installNoPageZoom } from './ui/shell/no-page-zoom.ts';
import { installReturnFocus } from './ui/shell/return-focus.ts';
import { holdSplash } from './boot/ready.ts';
import { stamp } from './boot/timeline.ts';
import { spanAsync } from './boot/spans.ts';
import { bakedReady } from './scene/vessels/skin/baked.ts';
import { registerPwa } from './pwa/register.ts';
import { warmLater } from './boot/warm.ts';
import { buildSceneSliced } from './scene/api.ts';
import { wireScene } from './scene/Stage.tsx';
import { nextTask } from './clock/idle.ts';
import { mountTrials } from './ui/trials/mount.tsx';
import { mountA11y } from './ui/a11y/mount.ts';
import { installCrashNet } from './boot/crash-net.ts';
import { isPreview } from './shared/debug/gate.ts';
import { isNotesFrame } from './boot/started.ts';
import { flagOn, inspectRequested } from './shared/debug/flags.ts';

/** False in the live site's build (VITE_CHANNEL=live, set by the Pages workflow for main): the bundler then drops every branch below that opens a debug tool, so the debug chunks are not built, not downloaded and not held offline.
 *  On the preview copy and in a local run it is true, and each tool still asks isPreview()/its flag's gate. Only ?gl and ?perf (and the open-a-slide links) work on the live site. tests/live-no-debug.test.ts holds this. */
const DEBUG = import.meta.env.VITE_CHANNEL !== 'live';

const dark = window.matchMedia('(prefers-color-scheme: dark)');
lookGlide.onLook((id) => applyLook(id));   // (the page's colours; the figure's applier is Stage's)
const paint = () => lookGlide.change(resolveLook(useSettings.getState().look, dark.matches));
paint();
useSettings.subscribe(paint);
useSettings.subscribe((s, prev) => { if (s.look !== prev.look) launchImages(s.look); });
followDevice({ doc: document, win: window, mq: dark, glide: lookGlide, choice: () => useSettings.getState().look });
applyGlass(useSettings.getState().blur);
useSettings.subscribe((s, prev) => { if (s.blur !== prev.blur) applyGlass(s.blur); });
applyWordsSize(useSettings.getState().textSize);
useSettings.subscribe((s, prev) => { if (s.textSize !== prev.textSize) applyWordsSize(s.textSize); });
installCrashNet();   // errors no boundary sees (handlers, timers, promises, a clock system): kept for the reports, and a quiet recovery when the app is left broken (boot/crash-net.ts)
installReturnFocus();   // coming back to the window never shows a focus ring the keyboard did not ask for (ui/shell/return-focus.ts)
installLayoutClass();   // (the root's data-layout, from the first line the window has a size: the stylesheets and every reader ask it, ui/layout/layout-class.ts)
installNoPageZoom();   // the browser's page zoom never fires: every pinch is the figure's
// A lazy part's file is gone (a tab open across two deploys) or the network failed: Vite fires this before the import rejects. The rejection is NOT swallowed: lazyRetry tries again and the pane says so (LazyBoundary);
// here the page learns a newer build may be out, and, online, offers the update toast once.
let preloadToast = false;
window.addEventListener('vite:preloadError', () => {
  markStale();
  if (preloadToast || navigator.onLine === false) return;
  preloadToast = true;
  useShell.getState().say(UPDATE_TOAST, 'info', { label: 'Reload', run: () => { void reloadKeepingState(); } });
});

async function start() {
  // The stylesheets are loaded beside the cover's first paint, not in front of it (boot/styles.ts): nothing is put in #root until they are all on, so no part of the app is ever drawn unstyled.
  const styles = appStylesReady();
  const noGpu = layoutOnly();   // ?layout: no figure is drawn, so no WebGL is needed (boot/layout-only.ts)
  if (!noGpu && !hasWebGL2()) { await styles; createRoot(document.getElementById('root')!).render(<StrictMode><NoWebGL /></StrictMode>); return; }
  // A software renderer (no GPU behind WebGL) takes the lite figure before anything is drawn; a person who has already chosen, either way, is never
  // overruled (state/lite.ts). Slow first frames decide later, in Stage.
  // A capture page (the look board, the daily pictures) is the full figure even there: its pictures are of the app as a person's GPU draws it (state/lite.ts bootLite).
  const capturing = DEBUG && isPreview() && flagOn('capture');
  const liteNow = noGpu ? null : bootLite({ capture: capturing, software: !capturing && softwareRenderer(), liteBy: useSettings.getState().liteBy });
  if (liteNow === 'lite') useSettings.getState().setLite(true, 'device');
  else if (liteNow === 'full') useSettings.getState().setUnsaved({ liteBy: 'person' });
  // The scene is built a step per task while the worker computes the first patient and the fonts and the baked files arrive: no one task is the whole scene, so the cover's bar and the browser's input run between the steps.
  const sceneBuilt = buildSceneSliced(nextTask).then(wireScene);
  // (each wait is a startup span, `wait:<name>` until it settled: ?perf then says which of them held "engine ready" back)
  const waitFor = <T,>(name: string, p: Promise<T>): Promise<T> => spanAsync(`wait:${name}`, () => p);
  const [fonts] = await Promise.all([
    waitFor('fonts', fontsReady()), waitFor('engine', engineBooted), waitFor('skins file', bakedReady), waitFor('scene', sceneBuilt), waitFor('styles', styles),
  ]);   // (the junction skins baked at build time are fetched with them: the figure's first frame has its welds)
  if (!fonts) console.warn('[boot] fonts were late; continuing with fallback faces');
  // The engine did not start (its worker failed, crashed or never answered: bootEngine leaves the reason in the store): say so, with Reload, never a page that waits for ever.
  const eng = useEngine.getState();
  if (eng.status === 'crashed' || !eng.presetId) { createRoot(document.getElementById('root')!).render(<StrictMode><BootCrash reason={eng.crash} /></StrictMode>); return; }
  if (DEBUG && isPreview() && flagOn('capture')) { const m = await import('./debug/look-app.ts'); m.applyBefore(location.search); }   // ?capture: one look-board state (WP11)
  stamp('engine');
  // (the notes page's Mac-size figure frame: the app walks the talk it is given and posts each figure back, ui/deck/figures/frame-walk.ts; boot/started.ts)
  const notesFrame = isNotesFrame();
  holdSplash();   // the splash stays until the figure has drawn and its labels are placed (boot/ready.ts), then eases away over the app
  createRoot(document.getElementById('root')!).render(<StrictMode><AppBoundary layer="root"><App /></AppBoundary></StrictMode>);
  if (DEBUG && isPreview() && flagOn('capture') && !flagOn('snapshot')) void import('./debug/look-app.ts').then((m) => m.mountLookCapture(location.search));
  // ?capture&snapshot: the snapshot tool owns the state instead (debug/snapshot)
  if (DEBUG && isPreview() && flagOn('capture') && flagOn('snapshot')) void import('./debug/snapshot/mount.ts').then((m) => m.mountSnapshot(location.search));
  if (notesFrame) void import('./ui/deck/figures/frame-walk.ts').then((m) => m.runNotesFrame());
  mountA11y();   // the live region, the figure's description, slide announcements, Reduce Motion fades (batch B14)
  // ?perf: the readout and the meter are a chunk of their own, read in only when the address asks (ui/perf/mount.ts and the files that only it feeds are not in the boot entry)
  if (new URLSearchParams(location.search).has('perf')) void import('./ui/perf/mount.ts').then((m) => m.mountPerf());
  if (DEBUG && inspectRequested()) void import('./ui/debug/inspect/panel.ts').then((m) => m.mountInspect());   // ?inspect, ?joins=debug: the inspector's panel (turn the figure, switch shaders, passes and layers live)
  if (flagOn('gl')) void import('./debug/gl-check.tsx').then((m) => m.mountGl());   // ?gl: every shader program, compiled on this device (WP10)
  if (DEBUG) {
    // ?watch / ?debug / ?audit on the preview copy only (batch B14): fetched, never in the boot entry (docs/layers.md)
    if (isPreview()) void import('./ui/debug/mount.ts').then((m) => m.mountDebug());
    if (isPreview()) { mountTrials(); }   // ?trials: the Trials pane on its own (batch B12; the Tests card mounts the same pane)
  }
  if (notesFrame) return;   // (the frame keeps nothing and installs nothing: the notes page around it is the app's own page)
  registerPwa();   // offline: after the first picture, once the page is idle (src/pwa/register.ts)
  warmLater();     // a talk's charts are read in once the page is idle (src/boot/warm.ts)
}
start().catch((e) => {
  // (a step of the scene's build that threw, or any part of the start: the cover says so with Reload, as it does for a part that cannot be fetched (entry.ts), never a splash that waits for ever)
  const w = window as Window & { ppsBootFail?: () => void; ppsBootErrors?: string[] };
  w.ppsBootErrors?.push(String((e as Error)?.message ?? e));
  console.error(e);
  w.ppsBootFail?.();
});
