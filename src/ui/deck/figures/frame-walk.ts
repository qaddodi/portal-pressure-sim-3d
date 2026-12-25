// The app's side of the notes page's Mac-size figure frame (owner, 13 Dec 2026: "When drawing the notes the figures render Mac size so the notes are always good anywhere I open them").
// This page is the app inside a 1280 x 800 frame (boot/started.ts names it and drops its storage writes), so it lays itself out, styles itself and frames its figures exactly as a Mac does,
// whatever device holds it. It walks the talk it is given with the same walk the reader's own app uses (in-app.ts walkInApp) and posts each figure back as it is drawn. The notes page that
// holds it has no app of its own (src/entry.ts), and the app the reader left is gone (talk/library.ts leaves it by location.replace): one app at a time on the device.
import { useEngine } from '../../../engine/index.ts';
import { clock } from '../../../clock/frame.ts';
import { loadDeck } from '../deck-of.ts';
import { figureAsks } from './blocks.ts';
import { walkInApp } from './in-app.ts';
import { walkSnapshot, SnapUnavailable, type SnapLaps } from './snap-walk.ts';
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
  let stopped = false, running = false, sized: (() => void) | null = null;
  // (the page made the frame wide or the Mac's size again: the walk goes on once the app has had the resize)
  const shape = (wide: boolean): Promise<void> => new Promise((ok) => {
    let left = false;
    const go = (): void => { if (left) return; left = true; removeEventListener('resize', go); clock.afterReal(ok, 60, 'notes-frame'); };
    sized = () => { addEventListener('resize', go); clock.afterReal(go, 400, 'notes-frame'); };
    post({ nf: 'size', wide });
  });
  addEventListener('message', (e: MessageEvent) => {
    if (e.origin !== location.origin || e.source !== parent || !isFigureMsg(e.data)) return;
    const m = e.data;
    if (m.nf === 'stop') stopped = true;
    else if (m.nf === 'sized') { const s = sized; sized = null; s?.(); }
    else if (m.nf === 'start' && !running) {
      running = true;
      stopped = false;
      void loadDeck(m.deck).then(async (d) => {
        if (!d) { post({ nf: 'failed', why: `no talk ${m.deck}` }); return; }
        // (`only`: the figures the page has no picture of (figures/keep.ts keeps each by its key); the others are not drawn)
        // (the Mac-size figures first, then the wide ones: the frame is made wide once, after them)
        const want = figureAsks(d).filter((a) => !m.only || m.only.includes(a.block)), asks = [...want.filter((a) => !a.wide), ...want.filter((a) => a.wide)], hooks = {
          at: (i: number) => post({ nf: 'at', i }),
          took: (i: number, svg: string | null) => post(svg ? { nf: 'shot', i, block: asks[i]?.block, svg } : { nf: 'miss', i, block: asks[i]?.block }),
          extra: (key: string, svg: string) => post({ nf: 'extra', key, svg }),
          stopped: () => stopped,
        };
        // (the snapshot method, a quarter of a second a slide on his iPhone (snap-walk.ts); a talk of your own, or a page whose host cannot start, is walked the old way)
        const laps: SnapLaps = { warm: 0, prepare: 0, figures: [] };
        try {
          if (d.mine) throw new SnapUnavailable('a talk of your own');
          await walkSnapshot(d, asks, hooks, m.ratio, laps, shape);
          const each = laps.figures.map(Math.round).join(', ');
          console.info(`[notes] figures on the snapshot method: opening ${Math.round(laps.warm)} ms, states and charts ${Math.round(laps.prepare)} ms, figures ${each} ms`);
        } catch (e) {
          if (!(e instanceof SnapUnavailable)) throw e;
          console.warn(`[notes] the snapshot method could not start (${e.message}); the talk is walked`);
          const flat = asks.filter((a) => !a.wide), wide = asks.filter((a) => a.wide), off = flat.length;
          if (flat.length) await walkInApp(d, flat, hooks, m.ratio);
          if (wide.length && !stopped) {
            await shape(true);
            await walkInApp(d, wide, { ...hooks, at: (i) => hooks.at(i + off), took: (i, svg) => hooks.took(i + off, svg) }, m.ratio);
          }
        }
        post({ nf: 'done' });
      }).catch((err: unknown) => post({ nf: 'failed', why: String((err as Error)?.message ?? err) })).finally(() => { running = false; });
    }
  });
  void untilUp().then((up) => post(up ? { nf: 'hello' } : { nf: 'failed', why: 'the app didn\u2019t start in the frame' }));
}
