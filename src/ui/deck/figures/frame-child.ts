// The app's side of the Lecture notes' figures (owner, 13 Dec 2026, recs.md option A): this page is the app inside the notes' figure frame (boot/started.ts), held by the reader's own page
// at a paper box's size (run.ts). It opens the talk, and for each figure it is asked for goes to the slide, steps it to its end as the room last sees it, waits until it is still, and draws it:
// the figure at three times the box (the device's own GPU, scene/figure-shot.ts) and the app's own names read off the label layers as items (capture-dom.ts readLayers), written as one SVG
// with real text (svg.ts). No card stands here (plan.ts barePlan), so the camera frames the subject in the whole box and the names are solved there, at a phone's sizes, the same on every
// device. The walk is the one Settings > Capture this deck already ships (capture-settle.ts stillPage, capture-jump.ts stepToEnd), at the audit's clock speed.
import { clock } from '../../../clock/frame.ts';
import { useEngine } from '../../../engine/index.ts';
import { useUi } from '../../ui-store.ts';
import { talkId } from '../../../state/deck.ts';
import { startTalk } from '../../shell/talk.ts';
import { useSettings } from '../../../state/settings.ts';
import { useBlood } from '../../../scene/blood/options.ts';
import { sceneApi } from '../../../scene/api.ts';
import { figureShot } from '../../../scene/figure-shot.ts';
import { readLayers } from '../../capture/capture-dom.ts';
import { readStyle } from '../../layout-snap.ts';
import { viewAt, cathPlace } from '../presenter-machine.ts';
import { cameraAsk } from '../camera-ask.ts';
import { figureAspect } from '../../layout/plan.ts';
import { SHOTS } from '../../../scene/camera/shots.ts';
import type { Item } from '../../shell/figure-image.ts';
import { LOOKS, type LookChoice } from '../../../looks/looks.ts';
import { BOX, boxFor, type BoxName } from './blocks.ts';
import { figureSvg, figureWords } from './svg.ts';
import { isFigureMsg, type FigureMsg } from './protocol.ts';

/** The page clock's speed for the walk: every glide and fade lands in a few frames (the audit's speed mode). */
const SPEED = 20;
/** The figure is drawn at this many times its box (recs.md section 4, choice 7: about 300 dpi at a column's width). */
const RATIO = 3;
/** The JPEG's quality (the figure is the only raster on the page). */
const QUALITY = 0.85;
/** The longest the frame waits for the app to be up, and for a resize to reach it, ms of real time. */
const BOOT_WAIT_MS = 60000, SIZE_WAIT_MS = 3000;

const post = (m: FigureMsg): void => { try { parent.postMessage(m, location.origin); } catch { /* (the page around it is gone) */ } };
const waitReal = (ms: number): Promise<void> => new Promise((ok) => { clock.afterReal(ok, ms, 'notes-figure'); });
async function untilReal(cond: () => boolean, ms: number): Promise<boolean> {
  const t0 = clock.nowReal();
  while (!cond()) { if (clock.nowReal() - t0 > ms) return false; await waitReal(30); }
  return true;
}

/** The app is up: the engine has its patient, the cover is gone and the figure has drawn a frame. */
const appUp = (): boolean => useEngine.getState().status === 'ready' && useEngine.getState().frames > 0 && document.documentElement.dataset.boot !== 'wait';

/** The stop of a slide by its id, or -1. */
const stopOf = (slide: string): number => useUi.getState().stops.findIndex((st) => st.kind === 'slide' && st.slide.id === slide);

/** The box the slide's subject wants, from the shot the camera is asked for now (CardLayer's own reading: camera-ask.ts, plan.ts figureAspect). */
function boxNow(): BoxName {
  const u = useUi.getState(), v = viewAt(u.stops, u.pos), asked = cameraAsk(v, cathPlace(u.stops, u.pos)).shot;
  const subject = asked === undefined ? undefined : typeof asked === 'string' ? SHOTS[asked] : asked;
  return boxFor(figureAspect(v.scene?.view, BOX.wide, subject));
}

/** The frame made the box's size (the page around it lets the frame size itself: same origin), and the app has seen it. */
async function sizeTo(box: BoxName): Promise<void> {
  const want = BOX[box], el = window.frameElement as HTMLElement | null;
  if (el) { el.style.width = `${want.w}px`; el.style.height = `${want.h}px`; }
  await untilReal(() => { const vp = useUi.getState().vp; return vp.w === want.w && vp.h === want.h; }, SIZE_WAIT_MS);
}

/** The figure as drawn now, with its names: one SVG, or the reason it could not be made. */
async function drawFigure(label: string): Promise<{ svg: string } | { why: string }> {
  const shot = figureShot.take(RATIO, { restore: true });
  if (!shot) return { why: 'the figure could not be drawn' };
  const out = Object.assign(document.createElement('canvas'), { width: shot.canvas.width, height: shot.canvas.height });
  const g = out.getContext('2d');
  if (!g) return { why: 'no canvas to lay the figure on' };
  // (the stage's own ground under the figure, as the page shows it: a JPEG keeps no transparency)
  const bg = readStyle(document.body).backgroundColor;
  g.fillStyle = !bg || bg === 'transparent' || /,\s*0\)$/.test(bg) ? readStyle(document.documentElement).getPropertyValue('--bg').trim() || LOOKS.light.bg : bg;
  g.fillRect(0, 0, out.width, out.height);
  g.drawImage(shot.canvas, 0, 0);
  const blob = await new Promise<Blob | null>((ok) => out.toBlob(ok, 'image/jpeg', QUALITY));
  if (!blob) return { why: 'the figure could not be encoded' };
  const picture = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
  const items = readLayers([...document.querySelectorAll('.lb-layer:not(.lb-key-layer)')])
    .filter((i): i is Item => i.k === 'text' || i.k === 'line' || i.k === 'path' || i.k === 'box');
  const words = figureWords(items, shot.css);
  return { svg: figureSvg({ stage: shot.css, picture, items, label: words ? `${label}: ${words}` : label }) };
}

/** Starts the frame's side: says hello, opens the talk it is given, then draws each figure asked for, one at a time. */
export function runNotesFrame(): void {
  let speedBack: (() => void) | null = null;
  let queue: Promise<void> = Promise.resolve();
  const kitP = import('../../debug/audit/capture-settle.ts');
  const jumpP = import('../../debug/audit/capture-jump.ts');

  const open = async (deck: string): Promise<void> => {
    if (!(await untilReal(appUp, BOOT_WAIT_MS))) { post({ nf: 'failed', why: 'the app did not start in the frame' }); return; }
    // the look the notes print in (Light), the flow marks off and the figure's own detail pinned: set in memory only (the frame keeps nothing, boot/started.ts)
    useSettings.getState().setUnsaved({ look: 'light' as LookChoice, lookChosen: true, autoDetail: false });
    if (useBlood.getState().chevrons) { useBlood.getState().setUnsaved({ chevrons: false, keyChevrons: false }); sceneApi.setBlood({}); }
    const k = await kitP;
    speedBack = k.startCaptureClock(SPEED, false);
    if (!startTalk(deck, 0)) { post({ nf: 'failed', why: `the talk ${deck} would not open` }); return; }
    if (!(await untilReal(() => talkId() === deck && useUi.getState().stops.length > 0, BOOT_WAIT_MS))) { post({ nf: 'failed', why: 'the talk did not open in the frame' }); return; }
    post({ nf: 'ready' });
  };

  const take = async (i: number, slide: string, title: string): Promise<void> => {
    try {
      const [k, j] = await Promise.all([kitP, jumpP]);
      const real = (ms: number): number => ms * SPEED;
      const kit = { cardUp: () => true };
      const still = async (): Promise<string> => (await k.stillPage(real, false, false, kit)).moving;
      const at = stopOf(slide);
      if (at < 0) { post({ nf: 'miss', i, why: `slide ${slide} is not in the talk` }); return; }
      const store = useUi.getState, stops = store().stops.length;
      if (j.needsBackJump(store().pos.stop, at, stops)) store().go(stops - 1);
      store().go(at);
      await j.stepToEnd({ stop: () => store().pos.stop, move: (m) => store().move(m), still: async () => { await still(); } }, at);
      if (store().pos.stop !== at) store().go(at);
      await sizeTo(boxNow());
      const moving = await still();
      // (a figure whose own state did not arrive is not printed: never a wrong picture, recs.md section 5)
      if (moving && k.STATE_WAIT.test(moving)) { post({ nf: 'miss', i, why: moving }); return; }
      const made = await drawFigure(title);
      post('svg' in made ? { nf: 'shot', i, svg: made.svg } : { nf: 'miss', i, why: made.why });
    } catch (e) { post({ nf: 'miss', i, why: String((e as Error)?.message ?? e) }); }
  };

  addEventListener('message', (e: MessageEvent) => {
    if (e.origin !== location.origin || e.source !== parent || !isFigureMsg(e.data)) return;
    const m = e.data;
    if (m.nf === 'start') queue = queue.then(() => open(m.deck));
    else if (m.nf === 'take') queue = queue.then(() => take(m.i, m.slide, m.title));
    else if (m.nf === 'stop') { speedBack?.(); speedBack = null; }
  });
  post({ nf: 'hello' });
}
