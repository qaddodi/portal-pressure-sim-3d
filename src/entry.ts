// THE page's entry (index.html loads this, not main.tsx). It decides, from the address alone and before any of the app is downloaded or run, which page this is:
//   · a page that is NOT the app (the build's progress page, a talk's notes window, the device frame, the self-test's outer page, the look board) is opened here, at once, with the loading cover lifted;
//   · the app itself is main.tsx, fetched from here (`import('./main.tsx')`): its whole code, the 3D scene's construction and the engine's worker start only for a page that draws the figure.
// Root cause it replaces (22 Nov, "?audit keeps loading and never starts", "the app takes forever to load, even on the Mac"): main.tsx was the entry and statically imports the whole app, and the scene is built when its
// module is first run, so EVERY page, the self-test's empty outer page included, first downloaded, parsed and ran the app (seconds of CPU on a laptop, many on a phone) before its first line of start() could say
// "this one is not the app". tests/boot-route.test.ts holds the rule: nothing but the light gate and flag tables is imported here.
import './boot/started.ts';
import { appStylesReady } from './boot/styles.ts';
import { plainPage } from './boot/plain-page.ts';
import { isPreview } from './shared/debug/gate.ts';
import { flagOn, flagValue, debugPage, auditPage } from './shared/debug/flags.ts';

/** False in the live site's build (VITE_CHANNEL=live, set by the Pages workflow for main): the bundler then drops every branch below that opens a debug tool, so the debug chunks are not built, not downloaded and not held offline.
 *  On the preview copy and in a local run it is true, and each tool still asks isPreview()/its flag's gate. tests/live-no-debug.test.ts holds this. */
const DEBUG = import.meta.env.VITE_CHANNEL !== 'live';

/** What index.html's inline boot script puts on the window (the cover's lift, its failure note and the errors it has kept). */
type Cover = Window & { ppsBootLift?: () => void; ppsBootFail?: () => void; ppsBootErrors?: string[] };

/** Which page: opens a page that is not the app and returns true, or returns false (the app). */
async function plain(): Promise<boolean> {
  // (the app's stylesheets load beside the cover, not in front of it, boot/styles.ts: a page that is not the app puts nothing on screen until they are on)
  const styles = appStylesReady();
  // ?safe=47,0,34,0 (the preview copy and a local run only): the safe edges of the phone or tablet a frame stands for (the promotion pictures); the app lays out round them as on the device.
  const safe = DEBUG && isPreview() ? flagValue('safe') : null;
  if (safe !== null) { const m = await import('./ui/debug/safe-edges.ts'); const e = m.parseSafe(safe); if (e) m.applySafe(e); }
  // ?presenter-view=<session>: the notes window of a talk (text only, no engine, no GL).
  if (new URLSearchParams(location.search).has('presenter-view')) {
    const { run } = await import('./ui/deck/presenter-window.ts');
    await styles;
    run();
    return true;
  }
  // ?remote#<code>: the iPhone remote of a talk, opened from the code on the Mac's title slide (docs/approved/lecture-remote.md). A picture and words, no engine, no GL.
  if (new URLSearchParams(location.search).has('remote')) {
    const { run } = await import('./ui/deck/remote/remote-phone.tsx');
    await styles;
    run();
    return true;
  }
  // ?take=<talk>: the page a phone opens from the code on a talk's last slide (docs/approved/take-home.md). The talk and its notes, no engine, no GL.
  const takeOf = new URLSearchParams(location.search).get('take');
  if (takeOf) {
    const { run } = await import('./ui/deck/take/take-page.tsx');
    await styles;
    run(takeOf);
    return true;
  }
  // ?notes=<talk> (or several, a,b,c): printed notes, which Print notes leaves the app for (same tab).
  // The page draws the slides' figures in a Mac-size frame (the only app on the device), then lays out the notes.
  const notesOf = new URLSearchParams(location.search).get('notes');
  // ?notes=list (and ?notes where no build made the download page): talks to pick notes from. A plain page: no engine, no GL.
  if (notesOf === '' || notesOf === 'list') {
    const { run } = await import('./ui/deck/notes-list/notes-list.tsx');
    await styles;
    plainPage();
    run();
    return true;
  }
  if (notesOf) {
    const { runNotesPage } = await import('./ui/deck/figures/notes-page.ts');
    await styles;
    plainPage();
    runNotesPage(notesOf);
    return true;
  }
  // ?audit on a Mac (the preview copy and a local run only): the self-test's outer page, which holds the app in sized frames one after the other. It starts no app itself.
  if (DEBUG && isPreview() && auditPage(undefined, matchMedia('(pointer: fine)').matches) === 'frames') {
    const { bootOuter } = await import('./ui/debug/audit/outer.ts');
    await styles;
    plainPage();
    bootOuter();
    return true;
  }
  // ?promotion (the preview copy and a local run only): the promotion pictures' outer page: sized frames, each slide laid in a device outline.
  // It starts no app itself.
  if (DEBUG && isPreview() && flagOn('promotion')) {
    const { bootPromotion } = await import('./ui/debug/promo/outer.ts');
    await styles;
    plainPage();
    bootPromotion();
    return true;
  }
  // ?stress (the preview copy and a local run only, on any device): the stress capture's page. One button; it holds the app in one sized frame at a time. It starts no app itself.
  if (DEBUG && isPreview() && flagOn('stress') && flagValue('audit') !== 'capture') {
    const { bootStress } = await import('./ui/debug/stress/outer.ts');
    await styles;
    plainPage();
    bootStress();
    return true;
  }
  // ?look (the preview copy and a local run only): the Mac look board, an outer page that photographs the figure in a frame (WP11). It starts no app itself.
  if (DEBUG && isPreview() && flagValue('look') === '' && !flagOn('capture') && !debugPage()) {
    const { bootLookBoard } = await import('./debug/look-board.ts');
    await styles;
    plainPage();
    bootLookBoard();
    return true;
  }
  return false;
}

async function route() {
  if (await plain()) return;
  // The simulation's worker starts now, on its own thread, while the app's code downloads and the main thread builds the scene (src/engine/pool.ts early): the first patient is computed beside them, not after them. A part
  // that cannot be fetched or a worker that cannot start is not this call's to report: the app's own boot (bootEngine) asks for the worker again and says why.
  void import('./engine/pool.ts').then((m) => m.enginePool.early()).catch(() => undefined);
  // A link to a talk (?script=) opens it right after the first picture: its UI is a chunk of its own (ui/shell/deck-ui-load.ts), fetched now beside the app's code, not after it. Any other load reads it in when idle (boot/warm.ts).
  if (new URLSearchParams(location.search).has('script')) void import('./ui/shell/deck-ui-load.ts').then((m) => m.loadDeckUi()).catch(() => undefined);
  await import('./main.tsx');   // the app: its first lines of code run when this resolves
}
route().catch((e) => {
  // (a part that cannot be fetched: a tab open across two deploys, or the network. The cover says so with Reload, never a page that waits for ever)
  const w = window as Cover;
  w.ppsBootErrors?.push(String((e as Error)?.message ?? e));
  console.error(e);
  w.ppsBootFail?.();
});
