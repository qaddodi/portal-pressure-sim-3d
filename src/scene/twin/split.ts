// The split orbit's driver (docs/approved/split-orbit.md): the slides ask for it (`splitWant`), the twin figure is made once the page is quiet, drawn beside the page's scene, turned with it and
// disposed the moment the slide is left. Off for everyone until a slide in decks/split-slides.ts asks. Nothing here draws or keeps time of its own: the page's clock steps it.
import { create } from 'zustand';
import type { WebGLRenderer, WebGLRenderTarget } from 'three';
import { clock, type TimerId } from '../../clock/frame.ts';
import { whenQuiet, type QuietJob } from '../../clock/idle.ts';
import { easeArrive } from '../../clock/tween.ts';
import { engine } from '../../engine/boot.ts';
import { patient } from '../../engine/store.ts';
import type { LookId } from '../../looks/looks.ts';
import type { Room } from '../camera/room.ts';
import { SHOTS, type Shot, type ShotName } from '../camera/shots.ts';
import { reduced } from '../../ui/a11y/motion.ts';
import type { CelScene } from '../scene.ts';
import type { EngineFrame } from '../../engine/hales/host/protocol.d.ts';
import { cutShare, halveRoom, type Region } from './region.ts';
import { Twin, healthyFrame, type HealthyProfile, type ThenPatient } from './twin.ts';
import { nameOver, splitShot, NAME_EDGE, SWEEP_DEG } from './fit.ts';

/** The host's answer to `healthyProfile`. */
interface HealthyReply { type: 'healthy'; reqId: number; P: number[]; Q: number[]; D: number[]; metrics?: unknown; [k: string]: unknown }
/** What a slide asks of the split: the two names, and the earlier slide's patient the left figure shows ("then and now"; absent or null: the healthy liver). */
export interface SplitWords { left: string; right: string; then?: ThenPatient | null }
/** What the labels over the two figures read: where each stands (CSS px: its middle across, its top) and the words; `on` eases their opacity. */
export interface SplitUi { on: boolean; left: string; right: string; lx: number; ly: number; rx: number; ry: number }
export const useSplitUi = create<SplitUi>(() => ({ on: false, left: '', right: '', lx: 0, ly: 0, rx: 0, ry: 0 }));

/** The wipe that brings the twin in: the cut sweeps from the left edge to its place, so the page's figure is never cut at once (no pop). */
export const WIPE_MS = 700;

interface Host { scene: CelScene; stage(): { w: number; h: number }; look(): LookId; phone(): boolean }
let host: Host | null = null;
let words: SplitWords | null = null;
let twin: Twin | null = null;
let job: QuietJob | null = null;
let building = false;
let offClock: (() => void) | null = null;
let last: { shot: ShotName | Shot; room: Room; ms: number | undefined } | null = null;
let lastRoom: Room | null = null;
let wipeAt = -1;
let fetchGen = 0;
let sweepTimers: TimerId[] = [];

/** The page's scene hands itself over once (Stage); nothing is built without it. */
export function bindSplit(h: Host | null): void { host = h; if (!h) leaveSplit(); }

/** Whether a twin is up and drawing now. */
export const splitActive = (): boolean => twin !== null && !twin.disposed && host?.scene.split != null;

/** A slide asks for the split (words), or none (null). Idempotent: the same ask again does nothing; a different slide's ask changes the words only. */
export function splitWant(w: SplitWords | null): void {
  if (!host) return;
  if (!w) { leaveSplit(); return; }
  // (another patient on the left, a second "then" slide: the twin is let go and made again for it; the words alone only change the names)
  const thenKey = (x: SplitWords | null) => x?.then?.key ?? null;
  if (words && thenKey(words) !== thenKey(w) && (twin || building || job)) leaveSplit();
  const changed = !words || words.left !== w.left || words.right !== w.right;
  words = w;
  if (twin && !twin.disposed) { if (changed) showLabels(); return; }
  if (building || job || !host.scene.post.on) return;   // (the twin is drawn into the figure's anti-aliasing target: without that pass the page keeps the whole canvas)
  building = true;
  const gen = ++fetchGen;
  // an earlier slide's patient: its recorded state is in hand, so the twin waits only for a quiet slot
  const then = w.then;
  if (then) {
    job = whenQuiet(() => { job = null; building = false; if (gen === fetchGen && host && words) enter(then.frame, then.params); return true; }, { tag: 'split-twin', budgetMs: 40 });
    return;
  }
  // the healthy patient at rest from the live host (a read: it touches no state), then the twin is made in a quiet slot, never inside a frame
  void engine().request<HealthyReply>({ type: 'healthyProfile' }).then((h) => {
    if (gen !== fetchGen || !host || !words) { building = false; return; }
    job = whenQuiet(() => { job = null; building = false; if (gen === fetchGen && host && words) enter(healthyFrame(h), null); return true; }, { tag: 'split-twin', budgetMs: 40 });
  }, () => { building = false; });
}

function enter(frame: EngineFrame, params: unknown): void {
  if (!host) return;
  twin = new Twin(frame, patient.reference, { look: host.look(), phone: host.phone() }, params);
  const { w, h: hh } = host.stage();
  twin.resize(w, hh);
  const t = twin;
  const draw = (gl: WebGLRenderer, into: WebGLRenderTarget, region: Region, dpr: number) => t.draw(gl, into, region, dpr);
  wipeAt = clock.now();
  host.scene.split = { get at() { return currentAt(); }, drawTwin: draw };
  offClock = clock.on('camera', (f) => { if (twin && twin.step(f.time)) clock.invalidate('twin'); if (wipeAt >= 0) { if (f.time - wipeAt < WIPE_MS) clock.invalidate('twin-wipe'); else wipeAt = -2; } }, 1, { name: 'split' });
  if (last) applyCamera(last.shot, last.room, last.ms);
  else if (lastRoom) applyRoom(lastRoom);
  // (the page's figure glides into the right half as the cut sweeps in, in the same time, framed as a half frames it: fit.ts splitShot)
  if (last && lastRoom) host.scene.goTo(splitShot(last.shot), halveRoom(lastRoom).main, clock.now(), WIPE_MS, easeArrive);
  else if (lastRoom) host.scene.setRoom(halveRoom(lastRoom).main, clock.now(), WIPE_MS, false, true, easeArrive);
  showLabels();
  startSweep();
  clock.invalidate('twin-built');
}

/** The share of the canvas the twin owns now: the cut's place, swept in from the left edge while the twin arrives. */
function currentAt(): number {
  if (!host || !lastRoom) return 0;
  const target = cutShare(lastRoom, host.stage().w);
  if (wipeAt === -2 || wipeAt < 0) return target;
  const k = Math.min(1, (clock.now() - wipeAt) / WIPE_MS);
  return target * easeArrive(k);
}

/** Each name over its own figure (3 Dec: they stood at the room's top, far above figures that sit low): just above the top of the frame its half fits, never above the room. */
function showLabels(): void {
  if (!host || !words || !lastRoom) { useSplitUi.setState({ on: false }); return; }
  const r = halveRoom(lastRoom), { w, h } = host.stage();
  const over = (room: Room) => (last ? nameOver(splitShot(last.shot), room, w, h) : { x: room.x + room.w / 2, y: room.y + NAME_EDGE });
  const a = over(r.twin), b = over(r.main);
  useSplitUi.setState({ on: true, left: words.left, right: words.right, lx: a.x, ly: a.y, rx: b.x, ry: b.y });
}

/** The rooms the two cameras are fitted to while the split is up; the page's own room otherwise. */
function roomsFor(room: Room): { main: Room; twin: Room | null } {
  if (!twin || twin.disposed) return { main: room, twin: null };
  const r = halveRoom(room);
  return { main: r.main, twin: r.twin };
}

function applyCamera(shot: ShotName | Shot, room: Room, ms: number | undefined): void {
  if (!twin || twin.disposed) return;
  const r = halveRoom(room);
  twin.scene.goTo(splitShot(shot), r.twin, clock.now(), ms);
}
function applyRoom(room: Room, ms?: number, ease?: (k: number) => number): void {
  if (!twin || twin.disposed) return;
  twin.scene.setRoom(halveRoom(room).twin, clock.now(), ms, false, true, ease ?? null);
}

/** The shot the page's camera takes: as a half frames it while the twin stands beside it (fit.ts), else the shot itself. */
export function splitShotFor(shot: ShotName | Shot): ShotName | Shot { return twin && !twin.disposed ? splitShot(shot) : shot; }

/** The page's `goTo`, asked what room to use and told the shot: with the split up the page's scene takes the right half of the room and the twin the left, the same shot and time. */
export function splitGoTo(shot: ShotName | Shot, room: Room, ms: number | undefined): Room {
  last = { shot, room, ms }; lastRoom = room;
  if (!twin || twin.disposed) return room;
  cancelSweep();
  applyCamera(shot, room, ms); showLabels();
  return roomsFor(room).main;
}
/** The page's `setRoom`, the same. */
export function splitSetRoom(room: Room, ms?: number, ease?: (k: number) => number): Room {
  lastRoom = room;
  if (!twin || twin.disposed) return room;
  applyRoom(room, ms, ease); showLabels();
  return roomsFor(room).main;
}

export function splitResize(w: number, h: number): void { twin?.resize(w, h); }
export function splitLook(look: LookId): void { twin?.scene.applyLook(look); }
export function splitPhone(phone: boolean): void { twin?.scene.setPhone(phone); }

/** Leaving the slide: the page's scene has all of the canvas again, the twin is let go. Safe at any time, any number of times. */
export function leaveSplit(): void {
  // (the page's camera had the right half and the half's frame: it goes back to the slide's own shot in the whole room, from where it is; a slide's own move after this retargets it)
  if (twin && !twin.disposed && host && last && lastRoom) host.scene.goTo(last.shot, lastRoom, clock.now(), WIPE_MS, easeArrive);
  cancelSweep(); fetchGen++; words = null; building = false;
  job?.cancel(); job = null;
  offClock?.(); offClock = null;
  if (host?.scene.split) host.scene.split = null;
  const t = twin; twin = null; wipeAt = -1;
  t?.dispose();
  if (useSplitUi.getState().on) useSplitUi.setState({ on: false });
  clock.invalidate('twin-left');
}

/** For tests: the twin made at once, without the engine or a quiet slot. */
export const splitEnterNow = (h: HealthyProfile, w: SplitWords): void => { words = w; if (w.then) enter(w.then.frame, w.then.params); else enter(healthyFrame(h), null); };

/** For tests: the patient the twin shows now (its frame and parameters), null with none. */
export const splitTwinPatient = (): { frame: EngineFrame | null; params: unknown } | null => (twin && !twin.disposed ? { frame: twin.source.frame(), params: twin.source.params() } : null);

/** For tests: the state without the page. */
export const splitDebug = (): { twin: boolean; building: boolean; job: boolean } => ({ twin: twin !== null, building, job: job !== null });

/** The room the page's camera is fitted to while a twin is up (the right half of `room`), else `room`: what `roomIs` compares against. */
export function splitMainRoom(room: Room): Room { return twin && !twin.disposed ? halveRoom(room).main : room; }

// The turn (the mock's three frames: about 49 degrees toward the patient's left, front, 49 the other way): both cameras are sent to the same turned shot together, in the same time, so the two
// livers turn as one. It plays once after the twin has come in and the page's own move has landed, then rests at the front; any camera call from the slide cancels what is left of it, and a viewer who
// asks for reduced motion gets the front only.
export { SWEEP_DEG };
export const LEG_MS = 2000;
const SWEEP_AFTER_MS = WIPE_MS + 500;

/** The yaws of the legs, radians: left, right, home. Pure, for the test. */
export function sweepYaws(base: number, deg = SWEEP_DEG): number[] { const r = (deg * Math.PI) / 180; return [base - r, base + r, base]; }

function cancelSweep(): void { for (const t of sweepTimers) clock.cancel(t); sweepTimers = []; }

function startSweep(): void {
  cancelSweep();
  if (!host || !last || reduced()) return;
  const { shot, room } = last;
  const base = typeof shot === 'string' ? SHOTS[shot] : shot;
  const yaws = sweepYaws(base.yaw);
  yaws.forEach((yaw, i) => {
    sweepTimers.push(clock.after(() => {
      if (!host || !twin || twin.disposed) return;
      // (both figures as a half frames them: the front's frame, turned, so the turn is one zoom from start to end)
      const front = splitShot(base);
      const turned: Shot = i === yaws.length - 1 ? front : { ...front, yaw };
      const r = halveRoom(room);
      twin.scene.goTo(turned, r.twin, clock.now(), LEG_MS);
      host.scene.goTo(turned, r.main, clock.now(), LEG_MS);
      clock.invalidate('twin-turn');
    }, SWEEP_AFTER_MS + i * LEG_MS, 'split-turn'));
  });
}
