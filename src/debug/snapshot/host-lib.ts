// Helpers the snapshot host's steps share (host.ts for the body, host-slide.ts for a talk's slide, host-micro.ts for the lobule and the sinusoid).
import { pageHolds } from '../../ui/debug/audit/page-holds.ts';
import { clock } from '../../clock/frame.ts';
import { engine, latest, live } from '../../engine/index.ts';
import { play } from '../../ui/shell/transport.ts';
import { cel } from '../../scene/api.ts';
import { chromeClaims } from '../../scene/labels/chrome-claims.ts';
import { warmRenderer } from '../../scene/materials/warm.ts';
import { readUiWalls } from '../../scene/circuit/ui-walls.ts';
import { readStyle, readRect } from '../../ui/layout-snap.ts';
import { arriving, readingsNow, type SettleKit } from '../../ui/debug/audit/capture-settle.ts';
import { speedAnimations } from '../../ui/debug/audit/speed.ts';
import { watchBlocks } from '../../clock/blocks.ts';
import { setLabelsShare } from '../../scene/labels/ride.ts';
import { SnapshotError } from './types.ts';
import { blocksCapture, waitKind, WAIT_CAPS } from './readiness.ts';
import { createDeadline, deadlineCaps, dependencyOf, progressOf, type PictureDeadline } from './deadline.ts';
import { depFacts } from './host-deps.ts';
import type { Req } from './coordinator.ts';
import { finishCssNow, finishFadesOn } from './static/finish-css.ts';

export const afterReal = (ms: number, fn: () => void): (() => void) => { const id = clock.afterReal(fn, ms, 'snapshot-deadline'); return () => { clock.cancel(id); }; };
/** The longest the clock may keep asking for frames after the draw before the state is called not still, ms of real time. */
export const QUIET_MS = 40000;
/** How long the loop must stay asleep, with no draw, before the state is taken as still (a late font or label pass starts within this). */
// (700, then 250 before 12 Dec: with the page's time run fast (fastClock) any page timer of up to SPEED x 16 ms fires within one 16 ms real tick, so a late label pass or a chip's claim
//  starts within this; the ticket's check after the picture still catches any draw or move)
export const QUIET_HOLD_MS = 24;
/** How fast the page's own time runs while a snapshot request holds the page (body and slide targets, not the microscopy builds). Every glide, fade, tween and page timer reads the
 *  clock, so at this speed a 16 ms real frame is 320 ms of page time: with skip mode (SKIP_CHUNK steps) the app's eases land in a few frames, where at 1x each ran its own
 *  length in real time (a camera glide, a card glide: the 1.8 to 4.4 s model phase of the 12 Dec run). */
// (200 at first, 12 Dec: each frame then replayed about 97 SKIP_CHUNK steps of every motion system, moving or not, so a frame cost 97 times its motion work while the page waited on
//  real-time work (a worker, a fetch); opening the talk took 10.8 s against 2.7. At 20 a 16 ms frame is 10 steps, and a 2 s glide still lands in a handful of frames.)
// (20 with skip mode off, 80ef4741d: frames cost 6 to 13 ms of work, the eases still took 0.4 s of real frames (the camera 367 ms). With no skip steps a higher speed costs nothing per frame.)
export const SPEED = 100;
/** The names' placement share of a frame while a snapshot request holds the page, ms of real time. */
export const LABELS_SNAP_MS = 250;

/** Runs the page's time at SPEED, and every CSS animation and transition at the same speed (the audit's speedAnimations), until the request ends.
 *  (Not 1 ms transitions finished as they start, the first try on 12 Dec: a card title's markLong takes its class off, measures and puts it back, each a font-size
 *  transition; ended at once they re-measured the card, moved the names and began again, a loop that never settled.) */
/** Puts every animation of `doc` at `n` times its speed as it is made, until the returned undo: a CSS transition or animation from its `transitionrun` or `animationstart`
 *  event (its element's own list is read then, with the styles just worked out), one made by script through `Element.prototype.animate` as it returns. */
export function speedAsMade(doc: Document, n: number): () => void {
  const proto = Element.prototype, own = proto.animate;
  const set = (a: Animation): void => { if (a.playbackRate !== n) a.playbackRate = n; };
  proto.animate = function (this: Element, ...args: Parameters<Element['animate']>): Animation { const a = own.apply(this, args); set(a); return a; };
  const made = (e: Event): void => {
    const el = e.target as Element | null, pseudo = (e as TransitionEvent).pseudoElement;
    try { for (const a of el?.getAnimations?.({ subtree: !!pseudo }) ?? []) if (a.playState !== 'finished') set(a); } catch { /* one that will not change rate */ }
  };
  doc.addEventListener('transitionrun', made, true);
  doc.addEventListener('animationstart', made, true);
  return () => { proto.animate = own; doc.removeEventListener('transitionrun', made, true); doc.removeEventListener('animationstart', made, true); };
}
export function fastClock(r: Req): void {
  clock.setScale(SPEED);
  // (no skip mode at this speed: it replays every motion system in 33 ms steps over each frame's page time, about 60 steps after a 100 ms frame, which held the main thread
  //  (12 Dec, 0600dea78: frames of 90 to 270 ms with 23 ms of named work in them). The camera and the tweens read the clock's time, so they land by it; what integrates
  //  by a frame's motionDt gets up to the stall cap's SPEED x 50 ms a frame.)
  clock.setSkip(false);
  // (each animation is put at SPEED the moment it is made: a transition or CSS animation by its own event, one started by script through `animate`. The page-wide look,
  //  getAnimations, made the browser work its styles out afresh: every 16 ms it was 52 ms of the 12 Dec circ-ladder profile. It is kept as a rare sweep for what neither path sees)
  speedAnimations(document, SPEED);
  const unspeed = speedAsMade(document, SPEED);
  let sweepMs = 0;
  const tick = clock.every(() => {
    const s0 = clock.nowReal();
    speedAnimations(document, SPEED);
    sweepMs = Math.round(clock.nowReal() - s0);
    if (sweepMs >= 30) note(`the css sweep (getAnimations over the page) took ${sweepMs} ms`);
  }, 200, 'snapshot-css-speed');
  // (the names' placement takes what it needs in one frame: at a phone frame's 1.5 ms share it took 0.69 s of frames, 12 Dec)
  setLabelsShare(LABELS_SNAP_MS);
  // (the main thread held outside the clock's frames, 50 ms or more, into the log with the app's marks: a worker's answer that came 180 ms after it was sent, 12 Dec, was
  //  the page's own time, not the worker's)
  // (a stall of 200 ms or more also says what the page held and how long the css sweep above took last: a stall outside every frame was named by no system,
  //  Landmark trials 11, 13 Dec, 0.8 s and 0.6 s)
  const stopBlocks = watchBlocks((b) => {
    const big = b.ms >= 200 ? ` · ${pageHolds()}; the css sweep took ${sweepMs} ms last` : '';
    note(`the main thread was held ${Math.round(b.ms)} ms from ${Math.round(b.at - traceT0)} ms${b.marks.length ? ` (${b.marks.join(' ')})` : ''}${big}`);
  });
  r.onEnd(() => {
    stopBlocks(); unspeed();
    setLabelsShare(0);
    clock.cancel(tick); clock.setSkip(false); clock.setScale(1);
    try { for (const a of document.getAnimations()) if (a.playbackRate !== 1) a.updatePlaybackRate(1); } catch { /* one that will not change rate */ }
  });
}

/** The next moment worth looking: the next frame's tags phase while the loop runs, else a few real ms (a worker's answer, a fetch, a React commit arrive with no frame). */
export function beat(r: Req, idleMs = 4): Promise<void> {
  return new Promise((ok) => {
    let done = false;
    const go = (): void => { if (done) return; done = true; off(); cancel(); ok(); };
    const off = clock.on('tags', go, 100, { name: 'snapshot-beat' });
    const cancel = afterReal(clock.awake ? 50 : idleMs, go);
    r.onEnd(go);
  });
}
/** Real milliseconds, never scaled by the request's fast page time. */
export const sleepReal = (ms: number): Promise<void> => new Promise((ok) => { afterReal(ms, ok); });
/** Until `cond()` holds, looked at every beat, at most `ms` of REAL time (a talk's chunks are fetched in real time, whatever the page's clock says). */
export async function untilReal(r: Req, cond: () => boolean, ms: number): Promise<void> {
  const t0 = clock.nowReal();
  while (r.live() && !cond() && clock.nowReal() - t0 < ms) await beat(r);
}
/** Until the clock's loop sleeps (no hold, no ask left), on the clock's own word (onAwake), at most `ms` of real time. */
/** The lobule and the sinusoid are not in the picture: the figure shows the body or the circuit. Their making in the background (the plate painted, the pictures sent ahead) changes
 *  nothing drawn, and a body slide waited 2 x 400 ms on it (12 Dec run 47, Ascites 4: "micro: lobule3d:plate"). */
export const offView = (): boolean => cel.figureView === 'body' || cel.figureView === 'circuit';
/** The micro parts whose motion is their own traffic (scene/parts/frame.ts microWhy): the sinusoid's, and the lobule's when nothing else of it moves. */
const TRAFFIC: ReadonlySet<string> = new Set(['sinus3d', 'lobule3d-traffic']);
export function asleep(r: Req, ms: number, ambientOk = false): Promise<void> {
  // (only ambient motion left, nothing held: a pool's ripple going round never ends and is no state the picture waits for; the static capture draws it as it stands. 400 ms a wait on a phone, 12 Dec)
  // (and the sinusoid's own traffic, the one part of the micro scene that never stops: nothing in it is a change the picture waits for. Named by part, not by the loop)
  const trafficOnly = (): boolean => {
    const ids = cel.movingSystems;
    if (!ids.length || !ids.every((id) => id === 'micro' || id === 'disease' || id === 'flow' || id === 'probes' || id === 'procedures')) return false;
    // (the HVPG catheter's reading ring pulses for as long as it stands, the same: his 12 Dec 9d9eba9a run, HVPG 3 waited 2 x 400 ms on it)
    if (ids.includes('procedures') && !cel.procs.loopOnly) return false;
    // (the FibroScan probe's tap and shear waves go round for as long as it stands: NCPH 6 waited 2 x 400 ms on them, 12 Dec)
    if (ids.includes('probes') && !cel.probes.loopOnly) return false;
    return (!ids.includes('micro') || offView() || cel.microWhy.split('+').every((w) => TRAFFIC.has(w))) && (!ids.includes('disease') || cel.ambientOnly);
  };
  const rests = (): boolean => ambientOk && (cel.ambientOnly || trafficOnly()) && clock.stats().holds.length === 0;
  return new Promise((ok) => {
    if (!clock.awake || rests()) { ok(); return; }
    // (a wait over 30 ms says what kept the loop up when it began: the next fix is named by the log)
    let done = false;
    const t0 = clock.nowReal(), why0 = awakeWhy();
    const go = (): void => {
      if (done) return; done = true; off(); cancel();
      const took = clock.nowReal() - t0;
      if (took > 30) note(`the loop slept after ${Math.round(took)} ms; at the start ${why0}`);
      ok();
    };
    const off0 = clock.onAwake((on) => { if (!on) go(); });
    const ambient = ambientOk ? clock.on('tags', () => { if (rests()) { note('only ambient motion is left: drawn as it stands'); go(); } }, 99, { name: 'snapshot-ambient' }) : () => {};
    const off = (): void => { off0(); ambient(); };
    // (what is still keeping it up a quarter second in: the list at the start is of the frame before)
    const mid = afterReal(250, () => { note(`the loop is still awake after 250 ms: ${awakeWhy()}`); });
    const cancel0 = afterReal(ms, () => { note(`the loop did not sleep in ${ms} ms: ${awakeWhy()}`); go(); });
    const cancel = (): void => { mid(); cancel0(); };
    r.onEnd(go);
  });
}
/** Resolves at the first change the cards make (a card mounted or gone, a card's phase, a line added), or after `ms` of real time: a press has reached the page only once React has
 *  committed it, and the still check before that would judge the slide before as still. */
export function cardsTurn(r: Req, ms = 250): Promise<void> {
  return new Promise((ok) => {
    let done = false;
    const go = (): void => { if (done) return; done = true; mo.disconnect(); cancel(); ok(); };
    const mo = new MutationObserver((list) => {
      for (const m of list) {
        const el = m.target instanceof Element ? m.target : m.target.parentElement;
        if (el?.closest('.dk-card, .dk-plate, .dk-layer, [data-card]') || m.attributeName === 'data-phase') { go(); return; }
      }
    });
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-phase', 'data-card'] });
    const cancel = afterReal(ms, go);
    r.onEnd(go);
  });
}
/** How long a still check waits for the page to stop, ms of real time (the runner's 12 s; a request that draws what is there sets it short, `setStillCap`). */
let stillCapMs = 12000;
/** What a still check is waiting on: data that is still being made (a patient not reached, a number not in, a "Preparing…" cue), the camera, or anything else that blocks a picture. */
// (a short cap is the direct landing's: it is the one that waits for data past the cap, below)
export const setStillCap = (ms: number): void => { stillCapMs = ms > 0 ? ms : 12000; patient = ms > 0; };
let patient = false;
/** The page is still: nothing is arriving (the audit's own list: camera, motion holds, cards leaving, fonts, readings not in, charts, menus, the figure behind the slide) and the cards'
 *  readings are the same at two beats running. Looked at every frame or every few real ms, never on a fixed wait; at most `ms` of real time. Returns '' when still, else what moved. */
/** Until one of the page's running animations ends, or `ms` of real time. */
function anyAnimationEnds(r: Req, ms: number): Promise<void> {
  return new Promise((ok) => {
    let done = false;
    const go = (): void => { if (done) return; done = true; cancel(); ok(); };
    const cancel = afterReal(ms, go);
    r.onEnd(go);
    try { for (const a of document.getAnimations()) if (a.playState === 'running') a.finished.then(go, go); } catch { go(); }
  });
}
export async function stillNow(r: Req, kit: SettleKit, ms = stillCapMs): Promise<string> {
  const t0 = clock.nowReal();
  let prev = readingsNow(), calm = 0, why = '', lastAt = t0, named = '', detail = '', namedFor = '', namedAt = -1e9;
  // (the picture's own deadline, shared by every still check of its request and by its retakes: what each wait spends is charged to it, deadline.ts. Before 13 Dec each check began its own 15 s: the
  //  model step's, the settle step's and the retake's stacked into the 54.8 s of one picture)
  const dl = deadlineNow();
  while (r.live() && !kit.stop?.()) {
    // (the static method: a fade that has an end is put at it, as the layout step does, and not waited for in its own time)
    if (finishFadesOn()) finishCssNow();
    // (a CSS fade it waited on: looked at again the moment one of the running ones ends, not at the next beat; 12 Dec run: 90 to 200 ms a fade)
    if (/ is running on /.test(why)) await anyAnimationEnds(r, 60); else await beat(r);
    // (a camera, a tween or a card that is "moving" only advances in a frame: a clock that went to sleep with the flag still up is never asked, and the wait ran to its cap, 40 s on NCPH 3,
    //  12 Dec. A frame of the page's own work is asked for while anything is moving; the figure's picture is left as it stands, draws: 'dom')
    if (why) clock.invalidate('snapshot-still', { draws: 'dom' });
    const was = why;
    why = arriving(true, true, 99, kit) || kit.extra?.() || '';
    const now = readingsNow();
    if (!why && now !== prev) why = 'a reading on a card changed';
    prev = now;
    // (the log says each thing it waited on, once as it starts)
    if (why && why !== was) note(`still check waits: ${why}`);
    calm = why ? 0 : calm + 1;
    if (calm >= 2) { dl.came(); return ''; }
    // (a cap is for motion. Data that has not come, a camera on its way, a cue saying it is preparing: real work in the page that a retry would only wait for again, so it is waited for to
    //  the picture's allowance of that kind, not failed at the cap: 12 Dec, a phone's ascites 7 lost 4.5 s to a try that stopped at 1.5 s and was taken again)
    const at = clock.nowReal(), took = at - t0, kind = why ? waitKind(why) : 'none';
    if (kind !== 'none') {
      // (the page is asked what the wait is on when the wait changes and twice a second after, not on every beat)
      if (why !== namedFor || at - namedAt > 500) { const f = depFacts(); named = dependencyOf(why, f); detail = progressOf(f); namedFor = why; namedAt = at; }
      dl.charge(kind, named, at - lastAt, detail);
    }
    lastAt = at;
    if (took > ms && !(patient && why && blocksCapture(why) && (kind === 'none' ? false : dl.left(kind) > 0))) return why;
  }
  return r.live() ? why : 'cancelled';
}

/** The deadline of the picture in hand: begun by the runner of a batch for each picture (`beginPicture`, its retakes share it), else the request's own. */
let picture: PictureDeadline | null = null;
let own: PictureDeadline = createDeadline('request', deadlineCaps(WAIT_CAPS));
export const deadlineNow = (): PictureDeadline => picture ?? own;
export const beginPicture = (id: string): void => { picture = createDeadline(id, deadlineCaps(WAIT_CAPS)); };
export const endPicture = (): void => { picture = null; };
/** A request that began with no picture of a batch round it has a fresh deadline of its own. */
const freshOwn = (): void => { own = createDeadline('request', deadlineCaps(WAIT_CAPS)); };
/** True when the wait that ended with `why` ran the picture's allowance out (a reason that is data, a camera on its way: not motion), so the picture is failed with the unfinished
 * dependency named and not taken again. */
export const deadlineRanOut = (why: string): boolean => { if (!why || !blocksCapture(why)) return false; const k = waitKind(why); return deadlineNow().expired(k); };
export const q = (n: number, k = 4): string => (Number.isFinite(n) ? n.toFixed(k) : 'nan');
export const boxKey = (b: { x0: number; y0: number; x1: number; y1: number }): string => `${Math.round(b.x0)},${Math.round(b.y0)},${Math.round(b.x1)},${Math.round(b.y1)}`;
/** The chips painted now that the figure's words are not keeping off (the claims are read 260 ms after a change and can be of a chip still gliding), and the names still fading in or out. */
export const staleWalls = (): string[] => { const have = new Set(chromeClaims.boxes.map(boxKey)); return readUiWalls().map(boxKey).filter((k) => !have.has(k)); };
/** The names, callouts and figure cards as they stand now, by element: opacity, place and size (half a pixel), and the words. A name that is still sliding to its spot, still
 *  growing to its wider form or still fading is a picture that is not still: opacity alone missed a name that had moved (the owner's run of 3ebae30d3, 12 Dec: the first and the
 *  repeated slide differed by 9,588 pixels, all of them round the names). A level of its own is fine (a dimmed secondary name stands at 0.65 for good): only a CHANGE counts. */
const half = (v: number): number => Math.round(v * 2) / 2;
export const labelLevels = (): Map<Element, string> =>
  new Map([...document.querySelectorAll<HTMLElement>('.lb-layer [data-on]')].map((e) => {
    const r = readRect(e);
    return [e, `${Math.round(Number(readStyle(e).opacity) * 100) / 100}@${half(r.x)},${half(r.y)},${half(r.width)}x${half(r.height)}:${(e.textContent ?? '').trim()}`];
  }));
/** How many of the names differ from an earlier reading, in opacity, place, size or words (an element that came or went counts). */
export const labelsMoved = (before: Map<Element, string>, now: Map<Element, string>): number => {
  let n = 0;
  for (const [e, v] of now) if (before.get(e) !== v) n++;
  for (const e of before.keys()) if (!now.has(e)) n++;
  return n;
};
/** The same reading as one string, in a fixed order: the ticket's layout key carries it, so a name that moves between the picture and its check fails the check. */
export const labelsKey = (): string => [...labelLevels().values()].sort().join(';');
export const canvasOf = (): HTMLCanvasElement | null => document.querySelector<HTMLCanvasElement>('.stage-root canvas');

/** Resolves once `test()` holds, checked in the clock's tags phase (after each frame) and once at the start; never resolves for a request that has ended. */
export function whenTags(r: Req, test: () => boolean, ask: () => void): Promise<void> {
  return new Promise((ok) => {
    if (test()) { ok(); return; }
    const off = clock.on('tags', () => { if (!r.live()) { off(); return; } if (test()) { off(); ok(); } }, 99, { name: 'snapshot-wait' });
    r.onEnd(off);
    ask();
  });
}

/** Waits (on the engine's own protocol) until the model is paused and the worker has said so: `run: false` is a request, the worker's `perfStats` answer comes after it in the
 *  same ordered stream, and the frame the pause made has been taken in by the clock's engine phase (the shown frame is the live one, unless Compare holds another). */
export async function pausedForSure(r: Req, waitMs = 0): Promise<void> {
  play(false);
  const t0 = clock.nowReal();
  let a = await engine().request<{ type: 'perfStats'; reqId: number; running: boolean; morph: boolean; lapse: string }>({ type: 'perfStats' });
  // (a slide's procedure or morph ends in the worker's own time: asked again until it has, within `waitMs`)
  while (r.live() && (a.running || a.morph || a.lapse) && clock.nowReal() - t0 < waitMs) {
    // (asked again at once: the answer itself is the wait, a round trip to the worker; 400 ms of real time between asks before 12 Dec)
    await sleepReal(4);
    play(false);
    a = await engine().request<{ type: 'perfStats'; reqId: number; running: boolean; morph: boolean; lapse: string }>({ type: 'perfStats' });
  }
  if (!r.live()) return;
  if (a.running || a.morph || a.lapse) throw new SnapshotError('model-not-paused', 'model', `the worker says running=${a.running} morph=${a.morph} lapse=${a.lapse || 'none'}`);
  await whenTags(r, () => !!live.frame && latest.frame === live.frame && live.frame.running === false, () => { clock.invalidate('snapshot-model'); });
}


/** The request's own log, newest request only: what the page did and saw, with the page's time (ms since the request began).
 *  The runner reads it with the failure, so a wait that never ended says what it was on. */
const trace: string[] = [];
let traceT0 = 0;
export const traceStart = (): void => { trace.length = 0; traceT0 = clock.nowReal(); freshOwn(); };
// (the request's laps, laps.ts: re-exported so the host's files read them from here)
export { lap, lapsNow, lapsClear } from './laps.ts';
export const note = (msg: string): void => { if (trace.length < 400) trace.push(`${Math.round(clock.nowReal() - traceT0)} ms  ${msg}`); };
export const traceLines = (): string[] => [...trace];

/** What keeps the clock's loop going, named: the holds, the one-frame asks, the scene systems that moved at the last frame and the timers. */
// (which part of the disease layer reported motion: the next fix is named by the log)
const diseaseWhy = (): string => {
  const ids = cel.movingSystems;
  return `${ids.includes('disease') ? ` (disease: ${cel.disease.firstMover || 'unnamed'})` : ''}${ids.includes('micro') ? ` (micro: ${cel.microWhy || 'unnamed'})` : ''}`;
};
export const awakeWhy = (): string => {
  const st = clock.stats(), list = (a: readonly unknown[]): string => a.map(String).join(', ') || 'none';
  return `the clock is awake (holds: ${list(st.holds)}; asked: ${list(st.asked)}; scene systems moving: ${list(cel.movingSystems)}${diseaseWhy()}; timers: ${list(st.timers)})`;
};

/** The request's slowest frames into its log, in REAL ms (a frame's own numbers are page time, which runs at the clock's scale): what the main thread spent, by system, while the state was
 *  reached. Read from the clock's own slow-frame list, reset when the request began. */
export const noteSlowFrames = (n = 6): void => {
  const k = clock.scale || 1, r1 = (v: number): number => Math.round((v / k) * 10) / 10;
  const slow = [...clock.stats().slow].sort((a, b) => b.ms - a.ms).slice(0, n);
  for (const f of slow) note(`slow frame: ${r1(f.ms)} ms work (${(f.top ?? []).slice(0, 4).map(([name, v]) => `${name} ${r1(v)}`).join(', ')})`);
};

/** The figure's drawing context: lost for good (a GPU reset, the tab's budget, a driver) means nothing more will be drawn, and a picture of the page would be of a figure that is not there. */
let lost = false;
export const watchContext = (): void => {
  document.addEventListener('webglcontextlost', () => { lost = true; note('the WebGL context was lost'); }, true);
};
// (read through the page's renderer, never by asking the canvas for a context: the app has two contexts, ever, and only their owners ask, tests/webgl-budget.test.ts)
export const contextLost = (): boolean => lost || !!(warmRenderer()?.getContext?.() as { isContextLost?(): boolean } | undefined)?.isContextLost?.();
export const needContext = (phase: 'ui' | 'commit'): void => { if (contextLost()) throw new SnapshotError('context-lost', phase, 'the figure\'s WebGL context was lost: nothing more is drawn'); };
