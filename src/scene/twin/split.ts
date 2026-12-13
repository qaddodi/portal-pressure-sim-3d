// The split orbit's driver (docs/approved/split-orbit.md): the slides ask for it (`splitWant`), the twin figure is made once the page is quiet, drawn beside the page's scene, turned with it and
// disposed the moment the slide is left. Off for everyone until a slide in decks/split-slides.ts asks. Nothing here draws or keeps time of its own: the page's clock steps it.
import { create } from 'zustand';
import type { WebGLRenderer, WebGLRenderTarget } from 'three';
import { clock, type TimerId } from '../../clock/frame.ts';
import { warmRenderer } from '../materials/warm.ts';
import { whenQuiet, type QuietJob } from '../../clock/idle.ts';
import { easeArrive } from '../../clock/tween.ts';
import { engine } from '../../engine/boot.ts';
import { patient } from '../../engine/store.ts';
import type { LookId } from '../../looks/looks.ts';
import type { Room } from '../camera/room.ts';
import { SHOTS, type Shot, type ShotName } from '../camera/shots.ts';
import { reduced } from '../../shared/a11y/motion.ts';
import type { CelScene } from '../scene.ts';
import type { EngineFrame } from '../../engine/hales/host/protocol.d.ts';
import { cutShare, halveRoom, type Region } from './region.ts';
import { Twin, healthyFrame, type HealthyProfile, type ThenPatient } from './twin.ts';
import { nameOver, splitShot, titleHeight, switchPlace, NAME_EDGE, SWEEP_DEG, SWITCH_H } from './fit.ts';
import { dragToOrbit, softLimit } from '../camera/rig.ts';
import type { Box } from '../labels/geometry.ts';

/** The host's answer to `healthyProfile`. */
interface HealthyReply { type: 'healthy'; reqId: number; P: number[]; Q: number[]; D: number[]; metrics?: unknown; [k: string]: unknown }
/** What a slide asks of the split: the two names, and the earlier slide's patient the left figure shows ("then and now"; absent or null: the healthy liver). */
export interface SplitWords { left: string; right: string; leftNote?: string; rightNote?: string; then?: ThenPatient | null }
/** What the labels over the two figures read: where each stands (CSS px: its middle across, its top) and the words; `on` eases their opacity. */
export interface SplitUi {
  on: boolean; left: string; right: string; leftNote?: string; rightNote?: string; lx: number; ly: number; rx: number; ry: number;
  /** the switch under the cut ("Turn together" or "Turn separately", 7 Dec, mock D): where it stands (CSS px: its middle across, its top) and whether the two figures are turned as one */
  cx: number; cy: number; together: boolean;
}
export const useSplitUi = create<SplitUi>(() => ({ on: false, left: '', right: '', lx: 0, ly: 0, rx: 0, ry: 0, cx: 0, cy: 0, together: true }));

/** The wipe that brings the twin in: the cut sweeps from the left edge to its place, so the page's figure is never cut at once (no pop). */
export const WIPE_MS = 700;
export { SWITCH_H };

interface Host { scene: CelScene; stage(): { w: number; h: number }; look(): LookId; phone(): boolean }
let host: Host | null = null;
let words: SplitWords | null = null;
let twin: Twin | null = null;
let job: QuietJob | null = null;
/** The twin while its scene is made in the idle slices (9 Dec): not drawn, not stepped, let go if the slide is left first. */
let pending: Twin | null = null;
let building = false;
let offClock: (() => void) | null = null;
let last: { shot: ShotName | Shot; room: Room; ms: number | undefined } | null = null;
let lastRoom: Room | null = null;
let wipeAt = -1;
let fetchGen = 0;
let sweepTimers: TimerId[] = [];
/** The drift's, and the wait before the figures ease home. */
let turnTimer: TimerId | null = null;
/** The viewer has hold of the figures (a finger or a pointer down and turning). */
let grab: { side: 0 | 1; from: [number, number] } | null = null;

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
  const changed = !words || words.left !== w.left || words.right !== w.right || words.leftNote !== w.leftNote || words.rightNote !== w.rightNote;
  words = w;
  if (twin && !twin.disposed) { if (changed) showLabels(); return; }
  if (building || job || !host.scene.post.on) return;   // (the twin is drawn into the figure's anti-aliasing target: without that pass the page keeps the whole canvas)
  building = true;
  const gen = ++fetchGen;
  // an earlier slide's patient: its recorded state is in hand, so the twin waits only for a quiet slot
  const then = w.then;
  if (then) {
    buildInSlices(gen, () => then.frame, then.params);
    return;
  }
  // the healthy patient at rest from the live host (a read: it touches no state), then the twin is made in a quiet slot, never inside a frame
  void engine().request<HealthyReply>({ type: 'healthyProfile' }).then((h) => {
    if (gen !== fetchGen || !host || !words) { building = false; return; }
    buildInSlices(gen, () => healthyFrame(h), null);
  }, () => { building = false; });
}

/** The twin's scene made a small step at a time in the idle slices, then drawn.
 *  Root cause of the 807 and 395 ms 'split-twin' steps in the iPhone ?perf (3c89c597, 9 Dec): the twin's CelScene built all of itself
 *  (every vessel, the circuit, the lobule's network) in the one step the slot was handed, a whole frame budget many times over.
 *  The scene already builds as a generator (the boot's); the twin takes the same steps, one vessel a step, and is drawn when the last has run. */
function buildInSlices(gen: number, frameOf: () => EngineFrame, params: unknown): void {
  let t: Twin | null = null, warm: (() => boolean) | null = null;
  job = whenQuiet(() => {
    if (gen !== fetchGen || !host || !words) { job = null; building = false; return true; }
    if (!t) { t = new Twin(frameOf(), patient.reference, { look: host.look(), phone: host.phone(), sliced: true }, params); pending = t; }
    if (t.buildStep()) return false;
    // (then its buffers and pictures go to the GPU, one a step, while the page is still: the cut's first frame found them unsent, 9 Dec)
    if (!warm) { const gl = warmRenderer(); warm = gl ? t.warmer(gl) : () => false; }
    if (warm()) return false;
    job = null; pending = null; building = false;
    adopt(t);
    return true;
  }, { tag: 'split-twin', budgetMs: 4, label: () => `twin ${pending?.scene.buildWhat ?? 'built'}` });
}

function enter(frame: EngineFrame, params: unknown): void {
  if (!host) return;
  adopt(new Twin(frame, patient.reference, { look: host.look(), phone: host.phone() }, params));
}

function adopt(t0: Twin): void {
  if (!host) return;
  twin = t0;
  // (a look or a phone change that came while it was being made: the page's scene took it, the twin was not there yet)
  if (twin.look !== host.look()) twin.scene.applyLook(host.look());
  if (twin.phone !== host.phone()) twin.scene.setPhone(host.phone());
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
  const over = (room: Room, note: string | undefined) => (last ? nameOver(splitShot(last.shot), room, w, h, titleHeight(note)) : { x: room.x + room.w / 2, y: room.y + NAME_EDGE });
  const a = over(r.twin, words.leftNote), b = over(r.main, words.rightNote);
  const title = { left: words.left, right: words.right, leftNote: words.leftNote, rightNote: words.rightNote, lx: a.x, ly: a.y, rx: b.x, ry: b.y };
  useSplitUi.setState({ on: true, ...title, ...switchPlace(title, r.main.x, lastRoom.y) });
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
  // (the slide's own camera call took the turn: the figures drift again after the idle time, as after a hand)
  if (!grab) homeLater();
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
  cancelSweep(); grab = null; fetchGen++; words = null; building = false;
  job?.cancel(); job = null;
  pending?.dispose(); pending = null;
  offClock?.(); offClock = null;
  if (host?.scene.split) host.scene.split = null;
  const t = twin; twin = null; wipeAt = -1;
  t?.dispose();
  if (useSplitUi.getState().on) useSplitUi.setState({ on: false });
  if (!useSplitUi.getState().together) useSplitUi.setState({ together: true });
  clock.invalidate('twin-left');
}

/** For tests: the twin made at once, without the engine or a quiet slot. */
export const splitEnterNow = (h: HealthyProfile, w: SplitWords): void => { words = w; if (w.then) enter(w.then.frame, w.then.params); else enter(healthyFrame(h), null); };

/** For tests: the patient the twin shows now (its frame and parameters), null with none. */
export const splitTwinPatient = (): { frame: EngineFrame | null; params: unknown } | null => (twin && !twin.disposed ? { frame: twin.source.frame(), params: twin.source.params() } : null);

/** For tests: the state without the page. */
export const splitDebug = (): { twin: boolean; building: boolean; job: boolean } => ({ twin: twin !== null, building, job: job !== null });
/** For tests: the twin whose scene is being made in the idle slices, null with none. */
export const splitPending = (): Twin | null => pending;

/** The room the page's camera is fitted to while a twin is up (the right half of `room`), else `room`: what `roomIs` compares against. */
export function splitMainRoom(room: Room): Room { return twin && !twin.disposed ? halveRoom(room).main : room; }

// The turn (the mock's three frames: about 49 degrees toward the patient's left, front, 49 the other way): both cameras are sent to the same turned shot together, in the same time, so the two
// livers turn as one. It plays once after the twin has come in and the page's own move has landed, then rests at the front; any camera call from the slide cancels what is left of it, and a viewer who
// asks for reduced motion gets the front only.
//
// Mock D (Mohammad, 7 Dec: "Yes B title and D rotation"): after that arrival turn the pair drifts very slowly (DRIFT_DEG each way) so the figure never looks
// frozen; a touch stops the drift, a drag turns the figures (both together, or only the one grabbed when the switch says separately), and DRIFT_HOME_MS after
// the last touch they ease home and drift again. Every turn of the two cameras is one call, `turnTo`.
export { SWEEP_DEG };
export const LEG_MS = 2000;
const SWEEP_AFTER_MS = WIPE_MS + 500;
/** The drift's reach each way (degrees), the time of one leg across (ms; the first, from the front to the first end, takes half),
 *  the idle time before the figures ease home, and how long that takes. */
export const DRIFT_DEG = 10;
export const DRIFT_LEG_MS = 7000;
export const DRIFT_HOME_MS = 6000;
export const HOME_MS = 900;

/** The yaws of the legs, radians: left, right, home. Pure, for the test. */
export function sweepYaws(base: number, deg = SWEEP_DEG): number[] { const r = (deg * Math.PI) / 180; return [base - r, base + r, base]; }

/** The turn a drag asks, radians from the front: the hand's turn from where the grab began (camera/rig.ts dragToOrbit, the one rule for every input), kept inside the turn the figures were framed for
 *  (a soft stop at SWEEP_DEG: nothing reaches the cut). Pure, for the test. */
export function dragYaw(start: number, dx: number, deg = SWEEP_DEG): number { return softLimit(dragToOrbit(start, dx), (deg * Math.PI) / 180); }

/** The drift's legs, radians from the front: the first end, then each end in turn. Pure, for the test. */
export function driftYaws(n: number, deg = DRIFT_DEG): number[] { const r = (deg * Math.PI) / 180; return Array.from({ length: n }, (_, i) => (i % 2 === 0 ? r : -r)); }


function cancelSweep(): void { for (const t of sweepTimers) clock.cancel(t); sweepTimers = []; if (turnTimer) { clock.cancel(turnTimer); turnTimer = null; } }

/** The slide's shot as one half frames it, and the rooms the two halves stand in; null with no twin up. */
function turnFrame(): { front: Shot; twinRoom: Room; mainRoom: Room } | null {
  if (!host || !twin || twin.disposed || !last) return null;
  const base = typeof last.shot === 'string' ? SHOTS[last.shot] : last.shot, r = halveRoom(last.room);
  return { front: splitShot(base), twinRoom: r.twin, mainRoom: r.main };
}

/** Both figures to a turn (radians from the front, left then right), in `ms`: the one place a turn is asked of the two cameras. */
function turnTo(yl: number, yr: number, ms: number, ease?: (k: number) => number): void {
  const f = turnFrame();
  if (!f || !host || !twin) return;
  twin.scene.goTo({ ...f.front, yaw: f.front.yaw + yl }, f.twinRoom, clock.now(), ms, ease);
  host.scene.goTo({ ...f.front, yaw: f.front.yaw + yr }, f.mainRoom, clock.now(), ms, ease);
  clock.invalidate('twin-turn');
}

/** Where each figure's camera stands now, radians from the front (read from the cameras, so a turn in flight is taken where it is). */
function yawsNow(): [number, number] {
  const f = turnFrame();
  if (!f || !host || !twin) return [0, 0];
  return [twin.scene.rig.pose.shot.yaw - f.front.yaw, host.scene.rig.pose.shot.yaw - f.front.yaw];
}

function startSweep(): void {
  cancelSweep();
  if (!host || !last || reduced()) return;
  const r = (SWEEP_DEG * Math.PI) / 180;
  [-r, r, 0].forEach((yaw, i) => {
    sweepTimers.push(clock.after(() => { if (grab) return; turnTo(yaw, yaw, LEG_MS); }, SWEEP_AFTER_MS + i * LEG_MS, 'split-turn'));
  });
  // (then the slow drift, from the front, once the turn has landed)
  turnTimer = clock.after(() => { turnTimer = null; startDrift(); }, SWEEP_AFTER_MS + 3 * LEG_MS, 'split-drift');
}

/** The slow drift: from the front to the first end in half a leg, then end to end, each leg eased from rest to rest. Under Reduce Motion nothing drifts. */
function startDrift(): void {
  if (grab || !turnFrame()) return;
  const ends = driftYaws(2);
  let leg = 0;
  const step = (): void => {
    turnTimer = null;
    if (grab || !turnFrame()) return;
    const y = ends[leg % 2]!, ms = leg === 0 ? DRIFT_LEG_MS / 2 : DRIFT_LEG_MS;
    turnTo(y, y, ms);
    leg++;
    turnTimer = clock.after(step, ms, 'split-drift');
  };
  // (Reduce Motion: the figures hold still, and only a hand turns them)
  if (!reduced()) step();
}

/** After the last touch: the figures wait DRIFT_HOME_MS, ease home together, and drift again. A touch on the way cancels it (splitTurnBegin). */
function homeLater(): void {
  if (turnTimer) { clock.cancel(turnTimer); turnTimer = null; }
  turnTimer = clock.after(() => {
    turnTimer = null;
    if (grab || !turnFrame()) return;
    turnTo(0, 0, HOME_MS, easeArrive);
    turnTimer = clock.after(() => { turnTimer = null; startDrift(); }, HOME_MS, 'split-drift');
  }, DRIFT_HOME_MS, 'split-home');
}

/** Whether a drag on the figure turns the pair now (the twin is up and drawn): the gesture controller asks (Stage.tsx), and a talk's figure is otherwise held. */
export const splitTurnable = (): boolean => splitActive();

/** A touch or a press goes down on the figure at canvas `x`: the drift and the arrival turn stop where they are, and the figure on that side of the cut is the one grabbed. */
export function splitTurnBegin(x: number): void {
  const f = turnFrame();
  if (!f || !host) return;
  cancelSweep();
  const cut = f.mainRoom.x, now = yawsNow();
  grab = { side: x < cut ? 0 : 1, from: now };
  turnTo(now[0], now[1], 0);   // (holds both exactly where they stand: a turn in flight stops under the finger)
}

/** The drag has moved `dx` CSS px from where it began: the grabbed figure turns, and the other with it while they turn together. */
export function splitTurnMove(dx: number): void {
  if (!grab) return;
  const together = useSplitUi.getState().together, g = grab;
  const y = dragYaw(g.from[g.side], dx);
  turnTo(together || g.side === 0 ? y : g.from[0], together || g.side === 1 ? y : g.from[1], 0);
}

/** The hand is lifted: the figures stay where it left them, then ease home when it has been still. */
export function splitTurnEnd(): void {
  if (!grab) return;
  grab = null;
  homeLater();
}

/** The switch under the cut: turn together, or one at a time. Turning together again brings the other figure to this one's turn. */
export function splitSetTogether(together: boolean): void {
  if (useSplitUi.getState().together === together) return;
  useSplitUi.setState({ together });
  if (together && turnFrame()) { const y = yawsNow()[0]; turnTo(y, y, HOME_MS, easeArrive); }
  homeLater();
  clock.invalidate('twin-link');
}

/** The two halves of the free room as label boxes (CSS px) while the twin is up, else null: the page's labels stand in the right one, the twin's in the left (labels/LabelLayer.tsx). */
export function splitHalves(): { twin: Box; main: Box } | null {
  if (!twin || twin.disposed || !lastRoom) return null;
  const r = halveRoom(lastRoom), box = (m: Room): Box => ({ x0: m.x, y0: m.y, x1: m.x + m.w, y1: m.y + m.h });
  return { twin: box(r.twin), main: box(r.main) };
}

/** For tests: the twin's scene, null with none. */
export const splitTwinScene = (): CelScene | null => (twin && !twin.disposed ? twin.scene : null);

/** For tests: the state of the turn by hand. */
export const splitTurnDebug = (): { grabbed: boolean; timer: boolean; yaws: [number, number] } => ({ grabbed: grab !== null, timer: turnTimer !== null, yaws: yawsNow() });
