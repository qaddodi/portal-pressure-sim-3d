// The app's side of the notes page's Mac-size figure frame (owner, 13 Dec 2026: "When drawing the notes the figures render Mac size so the notes are always good anywhere I open them").
// This page is the app inside a 1280 x 800 frame (boot/started.ts names it and drops its storage writes), so it lays itself out, styles itself and frames its figures exactly as a Mac does,
// whatever device holds it. It walks the talk it is given with the same walk the reader's own app uses (in-app.ts walkInApp) and posts each figure back as it is drawn. The notes page that
// holds it has no app of its own (src/entry.ts), and the app the reader left is gone (talk/library.ts leaves it by location.replace): one app at a time on the device.
import { useEngine } from '../../../engine/index.ts';
import { clock } from '../../../clock/frame.ts';
import { loadDeck } from '../deck-of.ts';
import { figureAsks } from './blocks.ts';
import { walkInApp } from './in-app.ts';
import { isFigureMsg, type FigureMsg } from './protocol.ts';

/** The longest the frame waits for the app to be up, ms of real time. */
const BOOT_WAIT_MS = 60000;

const post = (m: FigureMsg): void => { try { parent.postMessage(m, location.origin); } catch { /* (the page around it is gone) */ } };
/** The app is up: the engine has its patient, the cover is gone and the figure has drawn a frame. */
const appUp = (): boolean => useEngine.getState().status === 'ready' && useEngine.getState().frames > 0 && document.documentElement.dataset.boot !== 'wait';
async function untilUp(): Promise<boolean> {
  const t0 = clock.nowReal();
  while (!appUp()) { if (clock.nowReal() - t0 > BOOT_WAIT_MS) return false; await new Promise((ok) => { clock.afterReal(ok, 30, 'notes-frame'); }); }
  return true;
}

/** Starts the frame's side: says hello once the app is up, then walks the one talk it is asked for. */
export function runNotesFrame(): void {
  let stopped = false, started = false;
  addEventListener('message', (e: MessageEvent) => {
    if (e.origin !== location.origin || e.source !== parent || !isFigureMsg(e.data)) return;
    const m = e.data;
    if (m.nf === 'stop') stopped = true;
    else if (m.nf === 'start' && !started) {
      started = true;
      void loadDeck(m.deck).then(async (d) => {
        if (!d) { post({ nf: 'failed', why: `no talk ${m.deck}` }); return; }
        await walkInApp(d, figureAsks(d), {
          at: (i) => post({ nf: 'at', i }),
          took: (i, svg) => post(svg ? { nf: 'shot', i, svg } : { nf: 'miss', i }),
          stopped: () => stopped,
        }, m.ratio);
        post({ nf: 'done' });
      }).catch((err: unknown) => post({ nf: 'failed', why: String((err as Error)?.message ?? err) }));
    }
  });
  void untilUp().then((up) => post(up ? { nf: 'hello' } : { nf: 'failed', why: 'the app did not start in the frame' }));
}
