// What the other threads call. The scene is one object (CelScene) for the whole page; this file is its handle and the few things that
// have to be asked of it by name. Every call asks the clock for a frame, so nothing here draws and nothing runs when nobody asked.
import type { LobuleHit } from './lobule/pick.ts';
import { Vector3 } from 'three';
import { clock } from '../clock/frame.ts';
import { CelScene } from './scene.ts';
import { bindTests } from './devices/probes/bind-tests.ts';
import { startReconciler } from './reconcile.ts';
import { setLayer } from './intent.ts';
import type { Room } from './camera/room.ts';
import type { ScopeRingScreen } from './disease/scope-ring.ts';
import type { Shot, ShotName } from './camera/shots.ts';
import type { CatheterState } from './catheter.ts';
import type { CommDraw } from './procedures/bridge.ts';
import type { PlayOptions, DriveOptions } from './procedures/layer.ts';
import type { CATH_END } from './procedures/kit/cath-arrival.js';
import { create } from 'zustand';
import { engine } from '../engine/boot.ts';
import type { LensId } from './lenses/model.ts';
import type { FigureView } from './scene.ts';
import { isPortrait } from './sinusoid/index.ts';
import { arteryCourses, type ArteryCourses } from './artery-shot.ts';
/** Whether the sinusoid runs top to bottom: the rule on the STAGE (sinusoid-view.js ensureGeo(W, H): W < H * 0.95), not on the room the cards leave (a card at a phone's foot does not turn it). */
const stagePortrait = (): boolean => { const s = cel.rig.stageSize; return isPortrait(s.w, s.h); };
import { lobuleShot, type LobuleCam, type LobuleLayers } from './lobule/index.ts';
import type { UnitId } from './lobule/geometry.ts';
import { circuitShot, circuitBoxShot } from './circuit/shots.ts';
import type { ResKey } from './circuit/res-model.ts';
import { TURN_MS } from './circuit/data.ts';
import { useCircuitTurn, entryUpright } from './circuit/pref.ts';
import { setLensId } from './lenses/store.ts';
import { useBlood } from './blood/options.ts';
import type { BloodChoice } from './blood/options.ts';
import type { Gestures } from './gesture/controller.ts';
import { DIVE_BODY_MS, diveMs } from './camera/dive.ts';
import { createFrameQueue } from './gesture/frame-queue.ts';
import { splitGoTo, splitMainRoom, splitSetRoom, splitShotFor } from './twin/split.ts';

/** The vessel picked in free play (topology edge ID), for the data card. */
export const usePick = create<{ picked: string | null }>(() => ({ picked: null }));
let built: CelScene | null = null;
/** The scene while the boot is building it a step per task (buildSceneSliced); null otherwise. */
let building: CelScene | null = null;
/** How many times a first use found the sliced build unfinished and built the rest at once (a use before the boot's own await: `?perf` and the tests read it; the page expects 0). */
export const sceneDrained = { count: 0 };
/** The scene (R6): built on the first call, never at import, so a module that only imports this file (a test, a tool) constructs nothing. A call while the boot is building it in slices builds the rest at once. */
export const scene = (): CelScene => {
  if (built) return built;
  const sc = building ?? new CelScene();
  if (building) { building = null; if (!sc.builtAll) sceneDrained.count++; }
  sc.finishNow();
  return (built = wire(sc));
};
/** The boot's scene, built one small step per task (CelScene `sliced`): the cover's bar and the browser's input run between the steps, and no one task is the whole scene (before 24 Nov it was one task of about a second on a laptop,
 *  several on a phone, the "snag" a few seconds into the splash). Resolves when the scene is built and wired. Nothing may use `cel` before this is awaited: a use builds the rest at once, and is counted (`sceneDrained`). */
export async function buildSceneSliced(next: () => Promise<void>): Promise<void> {
  if (built || building) return;
  const sc = (building = new CelScene({ sliced: true }));
  await sc.finishSliced(next);
  if (building === sc) { building = null; built = wire(sc); }
}
/** The page's pick store follows the scene's one pick, whatever changed it (integration review I6). */
function wire(sc: CelScene): CelScene { sc.highlight.onPicked = (id) => { if (usePick.getState().picked !== id) usePick.setState({ picked: id }); }; return sc; }
/** Whether the scene has been built yet. */
export const sceneBuilt = (): boolean => built !== null;
/** The scene as the many callers already write it (`cel.rig`, `cel.goTo(...)`): a handle that builds the scene on its first use. New code calls `scene()`. */
export const cel: CelScene = new Proxy({} as CelScene, {
  get(_t, prop) { const sc = scene(); const v = Reflect.get(sc, prop, sc); return typeof v === 'function' ? v.bind(sc) : v; },
  set(_t, prop, value) { const sc = scene(); return Reflect.set(sc, prop, value, sc); },
  has(_t, prop) { return Reflect.has(scene(), prop); },
});
/** The Tests card drives the Doppler, FibroScan and endoscope devices on the figure (src/scene/devices/probes/). */
export const stopProbeBinding = bindTests();
/** A dive between the body, the lobule and the sinusoid: longer than a move between two body shots (camera/slide-time.ts),
 *  because it covers a few hundred times the distance. */
export const DIVE_MS = DIVE_BODY_MS;

/** The gestures' asks for "the next frame", run by the clock's tween phase (Stage.tsx). */
export const frames = createFrameQueue(() => clock.invalidate('gesture'));
/** The live gesture controller, set by Stage while mounted. */
export const gesturesRef: { current: Gestures | null } = { current: null };

/** How many shots have been asked for (a double tap's frame is undone by Fit only while no other shot has come since: Stage.tsx `unframe`). */
let shotsAsked = 0;
export const sceneApi = {
  /** The count of shots asked for so far (`goTo`). */
  shotCount(): number { return shotsAsked; },
  /** A guided move to a shot (the one timing table's `guided`: 800 to 1400 ms by its reach, a dive at the dive speed), fitted into the room: a slide's framing that is not a view change, a procedure's
   *  step and its end, a time-lapse reached by Back. Returns the time the camera really has left, so what waits for it (a procedure's next step) waits that long. */
  // (what it returns is the camera's real time left, rig.msLeft: under Reduce Motion the rig flies a shortened move, and a held picture flies none, so a procedure's step waited the unreduced
  //  glide with nothing moving, C-15)
  goToSlide(shot: ShotName | Shot, room: Room): number { this.goTo(shot, room, cel.rig.moveMs('guided', shot)); return cel.rig.msLeft; },
  /**
   * Fly the camera to a named shot, fitted into the room the cards leave free. One straight move from wherever it is,
   * timed by the one timing table (camera/slide-time.ts) when no `ms` is given. `ease`: a curve of its own for a long,
   * even glide (a time-lapse's slow push, hp/lapse-push.ts); the default is the glide's quintic with the speed carried on.
   */
  goTo(shot: ShotName | Shot, room: Room, ms?: number, ease?: (k: number) => number): void {
    gesturesRef.current?.handsOff();   // a new shot ends what the hand started: its zoom and pan come home with the move
    shotsAsked++;
    const ms2 = ms ?? cel.rig.moveMs('hand', shot);
    // (the split orbit: the right half of the room while a twin stands beside it, framed as a half frames its figure, twin/fit.ts)
    const half = splitGoTo(shot, room, ms2);
    cel.goTo(splitShotFor(shot), half, clock.now(), ms2, ease);
    clock.invalidate('shot');
  },
  /** Follow a world point with the camera's aim, smoothly and without restarting any move (the catheter's tip on its way in); null stops. */
  follow(p: readonly [number, number, number] | null): void { cel.rig.follow(p); clock.invalidate('follow'); },
  /** The chase camera (camera/chase.ts): the pose to be at behind the catheter's tip, or null to leave it. Slides only; the rig eases in and out. */
  setChase(p: import('./camera/chase.ts').ChasePose | null): void { cel.rig.setChase(p); clock.invalidate('chase'); },
  /** Put the hand's view back (a state link: the figure turned `orbit` radians, zoom `k`, panned `x` `y` px): what a person's fingers left, set at once, held until the next shot. */
  setCameraView(v: { orbit?: number; k?: number; x?: number; y?: number }): void {
    const h = cel.rig.handView;
    cel.rig.holdHand();
    cel.rig.setHand({ k: v.k ?? h.k, x: v.x ?? h.x, y: v.y ?? h.y });
    if (v.orbit != null) cel.rig.setOrbit(v.orbit);
    clock.invalidate('hand');
  },
  /** The lobule and the sinusoid are about to be wanted (a talk's next slide dives into them): their parts are built now, rushed, so the dive is never held at its start. */
  prepareMicro(): void { cel.buildMicroIdle(true); },
  /** Show the body, the lobule or the sinusoid and fly to it, straight from wherever the camera is (the view left behind stays up until the camera lands). `cam` is a lobule camera ('lobule', 'lobule:triad'…). */
  showView(v: FigureView, room: Room, cam: LobuleCam = 'lobule'): void {
    const from = cel.view;
    if (v === 'circuit') cel.setCircuitUpright(entryUpright());
    cel.setView(v);
    // the body and the map change places on the camera's own length (the circuit's clock says how long is left of it), so they land together; body, lobule and sinusoid
    // are one dive through the liver (camera/rig.ts blends it geometrically) that takes the dive's time
    const shot = v === 'body' ? 'play' : v === 'circuit' ? circuitShot(cel.circuit.upright) : v === 'sinusoid' ? cel.sinusoidShotNow(stagePortrait(), room) : lobuleShot(cam);
    const ms = (v === 'body' || v === 'circuit' ? cel.circuit.changeMs() : 0) || diveMs(from, v, undefined, cel.rig.diveZoomTo(shot, room));
    this.goTo(shot, room, ms);
    clock.invalidate('circuit');
  },
  /** Show the Circuit framed on a part of the map (a slide's region: a box in map units, `kMax` its closest zoom), or the whole map; the resistors and the caudate lane that the slide asks for come with it. */
  showCircuit(room: Room, o: { box?: readonly [number, number, number, number] | null; kMax?: number | null; resistors?: readonly ResKey[]; caudate?: boolean } = {}): void {
    const upright = entryUpright();
    cel.setCircuitUpright(upright);
    cel.setView('circuit');
    setLayer('talk', { resistors: o.resistors ?? [], caudate: !!o.caudate, caudateVeins: false });
    const whole = !o.box || (o.box[0] <= 30 && o.box[1] <= 30 && o.box[2] >= 1360 && o.box[3] >= 730);
    const shot = whole ? circuitShot(upright) : circuitBoxShot(o.box!, upright, o.kMax ?? null);
    this.goTo(shot, room, cel.circuit.changeMs() || cel.rig.slideMs(shot));   // (a slide's move takes the 800 to 1400 ms: rig.slideMs)
    clock.invalidate('circuit');
  },
  /** Show a view and fly to a shot of the caller's own (a ported deck slide's camera), fitted into the room the cards leave free. */
  showShot(v: FigureView, shot: ShotName | Shot, room: Room, slide = true): void {
    const from = cel.view;
    if (v === 'circuit' && from !== v) cel.setCircuitUpright(entryUpright());
    if (from !== v) cel.setView(v);
    if (from === 'circuit' && v !== 'circuit') setLayer('talk', { resistors: [], caudate: false, caudateVeins: false });
    // the body and the map change places on the camera's own length (the circuit's clock says how long is left of it), so they land together
    const to = v === 'sinusoid' && typeof shot !== 'string' ? cel.sinusoidShotNow(stagePortrait(), room) : shot;
    // a slide's move takes the 800 to 1400 ms (planSlide: rig.slideMs); a catheter step's close-up (slide false) keeps the hand's glide. A slide that changes view through the liver takes the
    // dive's own time, as the view buttons do (diveMs): slideMs gave every dive 1.5 s, so a slide's Anatomy -> Sinusoid ran 14 doublings in it, faster than the button (owner, 27 Nov)
    const dive = slide && from !== v ? diveMs(from, v, undefined, cel.rig.diveZoomTo(to, room)) : undefined;
    const glide = dive ?? (slide ? cel.rig.slideMs(to) : undefined);
    this.goTo(to, room, from !== v && (v === 'body' || from === 'circuit') ? cel.circuit.changeMs() || glide : glide);
  },
  /** The Circuit's quarter turn: stand the map upright (flow bottom to top) or lay it wide; the camera follows on the same 480 ms. Remembered across visits. */
  setCircuitUpright(on: boolean, room: Room): void {
    useCircuitTurn.getState().set(on);
    cel.setCircuitUpright(on);
    if (cel.view === 'circuit') this.goTo(circuitShot(on), room, TURN_MS);
    clock.invalidate('circuit');
  },
  /** Where a station stands in the Circuit now (scene point, turned with the map), for labels; null off the map. */
  circuitStation: (id: string, out?: Vector3): Vector3 | null => cel.circuitStation(id, out),
  /** The resistors a slide asks for ('rLiver', 'rColl', 'rGut'): zigzags and "R liver x2.3" readings on the Circuit's map. An empty list clears them. */
  setResistors(keys: readonly ResKey[]): void { cel.setResistors(keys); clock.invalidate('resistors'); },   // (the reconciler's call: a writer says it with setLayer)
  /** A slide is about the caudate lobe: the Circuit draws the caudate's own lane. */
  /** (`veins`: the anatomy's lobe is drawn with its short hepatic veins, the pinOrgans 'caudate' against 'caudate-lobe'; eased in and out) */
  setCaudatePin(on: boolean, veins = false): void { cel.setCaudatePin(on); cel.setCaudate(on, veins); clock.invalidate('caudate'); },
  /** The lobule's Layers menu. */
  setLobuleLayers(l: Partial<LobuleLayers>): void { cel.setLobuleLayers(l); clock.invalidate('lobule-layers'); },
  /** The way the lobule is drawn (geometry.ts units): the outline crosses over to it and the camera, where a caller asks, centres it. */
  setLobuleUnit(u: UnitId): void { cel.setLobuleUnit(u); clock.invalidate('lobule-unit'); },
  /** Which view the figure is in now (body, lobule, sinusoid, circuit). */
  get figureView(): FigureView { return cel.view; },
  /** Whether the lobule is drawn as a unit (Portal, Acinus, Voronoi), whose blurred neighbours are part of the picture. */
  get lobuleUnitDrawn(): boolean { return !!cel.lobule.unitDrawn; },
  /** The wedge's wash on the lobule and the sinusoid (a slide that says `wash`); `landedAtMs` is when the view lands, the wash begins a beat after it. */
  setWash(on: boolean, landedAtMs?: number): void { cel.setWash(on, landedAtMs); clock.invalidate('wash'); },
  /** The veins a slide shows stented (edge ids): a stent comes in over each, and goes out of the ones left off the list. Returns the ids the scene could stent. */
  setStentGhost(on: boolean, instant = false): void { cel.procs.setStentGhost(on, instant); clock.invalidate('stented'); },
  setStented(ids: readonly string[], instant = false): string[] { const r = cel.procs.setStented(ids, instant); clock.invalidate('stented'); return r; },
  /** The ring the HVPG catheter reads in while a deck slide holds it (free, wedge, bad); null for none. */
  setCatheterRing(ring: 'free' | 'wedge' | 'bad' | null): void { cel.procs.keptRing = ring; clock.invalidate('catheter'); },
  /** The cards changed room (a card opened, the phone turned): move the room alone; the viewer's turn stays. `homeTurn`: a slide or catheter step asked for the shot the camera is already on, and still brings the turn home. */
  /** Where the probe now up (the Doppler's gate, the FibroScan's tip) stands on the screen, CSS px; null with none. */
  testFocus(out: { x: number; y: number } = { x: 0, y: 0 }): { x: number; y: number } | null { return cel.testFocus(out); },
  /** Whether the camera is already in (or on its way to) this room: a card that lands where its glide already sent the camera asks for nothing. */
  roomIs(roomIn: Room): boolean {
    const room = cel.rig.glassed(splitMainRoom(roomIn)), t = cel.rig.targetRoom;
    return Math.abs(t.x - room.x) < 0.5 && Math.abs(t.y - room.y) < 0.5 && Math.abs(t.w - room.w) < 0.5 && Math.abs(t.h - room.h) < 0.5;
  },
  /** `refit`: the screen itself changed (a resize, the phone turned): the zoom is fitted again. Otherwise a room change only pans. */
  setRoom(roomIn: Room, ms?: number, homeTurn = false, refit = false, ease?: (k: number) => number): void {
    const room = splitSetRoom(roomIn, ms, ease);   // (the split orbit: the right half while a twin stands beside it)
    // (a guided step brings the turn and the hand's zoom and pan home with its move: whatever the hand still has running stops first)
    if (homeTurn) gesturesRef.current?.handsOff();
    if (homeTurn) gesturesRef.current?.turnOff();
    // the phone turned while the sinusoid is up: its shot is a different one on the other screen shape (top to bottom, the framing), so the move is to that
    if (cel.view === 'sinusoid' && stagePortrait() !== cel.isPortrait) { this.goTo(cel.sinusoidShotNow(stagePortrait(), room), room, ms); return; }
    cel.setRoom(room, clock.now(), ms, homeTurn, refit, ease ?? null);   // (the scene's one gate for the room: a dive waiting for the lobule's parts takes the room and the camera stands still)
    clock.invalidate('room');
  },
  /** Glide the hand's zoom and pan home to the shot's own framing (a second tap on the active view, a Fit button). */
  refit(): void { gesturesRef.current?.refit(); clock.invalidate('refit'); },
  /** The zoom buttons (+ and − keys): the 1.4 about the middle of the room. */
  /** A zoom button's or key's step; false when the camera is held (a dive, a chase) and nothing moved, so the caller can say so. */
  farHand(dx: number, dy: number, k: number): boolean { const ok = gesturesRef.current?.farHand(dx, dy, k) ?? false; clock.invalidate('zoom'); return ok; },
  farPinch(x: number, y: number, dx: number, dy: number, k: number): boolean {
    const ok = gesturesRef.current?.farPinch(x, y, dx, dy, k) ?? false; clock.invalidate('zoom'); return ok;
  },
  /** The keys take the figure in a talk: false where the camera is held. */
  borrowFigure(): boolean {
    const g = gesturesRef.current;
    if (!g || g.held()) return false;
    cel.rig.borrowed = true;
    return true;
  },
  zoomStep(factor: number): boolean { const ok = gesturesRef.current?.zoomStep(factor) ?? false; clock.invalidate('zoom'); return ok; },
  /** Catheter route advance 0..1, balloon 0..1 and the still column's fill 0..1 (default: with the balloon); the caller drives them on the clock (ui/deck/cath-clock.ts). */
  setCatheter(s: CatheterState & { column?: number; read?: boolean; comm?: CommDraw }): void { cel.setCatheter(s); clock.invalidate('catheter'); },
  /** The procedures' devices (B5): the choreography (proc-anim.js `procFrame`) drawn on its routes. Every kind of `PROCS`, the measurements and the plugs. */
  procedure: {
    /** Play a procedure ('tips', 'brto', 'bato', 'tipscoil', 'hvpgcath', …) from `from` to `to` ms of its own time (default the whole), at the pace times `speed`. */
    play(kind: string, o?: PlayOptions): void { cel.procs.play(kind, clock.now(), o); clock.invalidate('procedure'); },
    /** Put a procedure at time t ms at once (a step's end, a jump). */
    seek(kind: string, t: number): void { cel.procs.seek(kind, t); clock.invalidate('procedure'); },
    /** The HVPG catheter in one of the deck's states (route, free, wedge, result, blocked), `advance` how far in (0..1). */
    hvpg(mode: keyof typeof CATH_END, advance = 1): void { cel.procs.showHvpg(mode, advance); clock.invalidate('procedure'); },
    /** Where the tip is now (scene units), for the camera that follows it; null with no catheter out. */
    tip(out: Vector3): Vector3 | null { return cel.procs.tipPosition(out) ?? cel.probes.glueFocus(out) ?? cel.probes.eusFocus(out); },
    /** The scope's glue (Endoscopy › Stomach): the EUS glue's cast in the fundal varix with no coil; it fills, stands and eases away. */
    castGlue(): void { cel.procs.playEgdGlue(); clock.invalidate('procedure'); },
    /** Stop the move; with `keep` the last frame stays up. */
    stop(keep = false): void { cel.procs.stop(keep); clock.invalidate('procedure'); },
    get playing(): { kind: string; t: number } | null { return cel.procs.playing; },
    /** Start a procedure driven a step at a time (a presentation): it stands at `from` until `aim` sends it to a stop. */
    drive(kind: string, o?: DriveOptions): void { cel.procs.drive(kind, clock.now(), o); clock.invalidate('procedure'); },
    /** Run the driven procedure to a stop, ms of its own time (back a little faster than forward; `rush` plays the rest out fast). */
    aim(goal: number, rush = false): boolean { const ok = cel.procs.aimAt(goal, rush); if (ok) clock.invalidate('procedure'); return ok; },
    /** Hold the procedure on the figure (driven or played) still for `ms` (the step's camera is on its way). */
    pause(ms: number): void { cel.procs.pauseUntil(clock.now() + ms); clock.invalidate('procedure'); },
    /** The driven procedure's time, its goal and whether it is moving, or null. */
    get driven(): { kind: string; t: number; goal: number; moving: boolean } | null { return cel.procs.driven; },
  },
  /** Edge IDs the slide talks about; in flow-mark option A these (and the picked vessel) carry chevrons. */
  setNamedVessels(ids: readonly string[]): void { cel.setNamedVessels(ids); clock.invalidate('named-vessels'); },
  /** The shunt waiting for its target (ui/action/shunt.ts): the vessel under a canvas point and the dashed guide from the vessel it starts at.
   *  No hover glow on the target (owner ruling Q13, 3 Dec). */
  shunt: {
    vesselAt(x: number, y: number): string | null { return cel.vesselAtPoint(x, y); },
    guide(src: string | null, x: number, y: number, color: string): void { cel.setShuntGuide(src, x, y, color); clock.invalidate('shunt-guide'); },
  },
  /** Outline organs by the organ layer's ids (a slide's glow, spot or term naming an organ); `normalSpleen` also draws the normal-sized spleen's line. [] clears. */
  /** The lobule's tapped part: a halo on it; null clears it. */
  markLobule(hit: LobuleHit | null): void { cel.markLobule(hit); clock.invalidate('lobule-mark'); },
  /** The tapped organ's heavy outline (organ layer ids); [] clears it. */
  selectOrgans(ids: readonly string[]): void { cel.selectOrgans(ids); clock.invalidate('select-organ'); },
  pinOrgans(ids: readonly string[], normalSpleen = false): void { cel.pinOrgans(ids, normalSpleen); clock.invalidate('pin'); },
  /** Pick a vessel by edge ID, or clear with null. */
  /** Pick a vessel by edge ID, or clear with null: the base layer's pick (intent.ts); the reconciler lights it and updates `usePick`. */
  pick(id: string | null): void { setLayer('base', { picked: id }); },
  /** Option D: marks run for a few seconds after a change (a preset, a slider, a treatment). */
  flowPulse(): void { /* no pulse option: nothing to trigger */ clock.invalidate('flow-pulse'); },
  /** Colour the veins by a lens (the Layers menu's ten, a slide's `system` or `since`, or 'neutral' for the plain anatomy). They crossfade in 420 ms. */
  setLens(lens: LensId, instant = false): void { setLensId(lens); cel.setLens(lens, clock.now(), instant); clock.invalidate('lens'); },
  /** Compare's Change view: Change and Congestion count from a pinned moment's pressures; null goes back to the healthy reference. */
  setLensRef(P: ArrayLike<number> | null): void { cel.setLensRef(P); clock.invalidate('lens'); },
  /** A "change since" slide's baseline: the node pressures (the state of the slide before, a named slide's, a lapse's start) the Since lens counts from; null goes back to the state the figure showed as the lens came in. */
  setSinceRef(P: ArrayLike<number> | null): void { cel.setSinceRef(P); clock.invalidate('lens'); },
  /** The Blood menu: chevrons, key chevrons only, potential collaterals (the other two are the cards' and tags' business). Remembered across visits. */
  setBlood(patch: Partial<BloodChoice>, presenting = false): void {
    useBlood.getState().set(patch);
    const b = useBlood.getState();
    cel.setBlood({ chevrons: b.chevrons, keyChevrons: b.keyChevrons, collaterals: b.collaterals, presenting });
    clock.invalidate('blood');
  },
  /** Once the engine is up: the healthy reference for the lenses (a second or two of the worker's time, once per visit). */
  async loadHealthy(): Promise<void> {
    const h = await engine().request({ type: 'healthyProfile' }) as unknown as { P: number[]; Q: number[]; D: number[] };
    cel.setHealthy(h); clock.invalidate('lens');
  },
  /** Scene point of a named place for tags, valid before and after the camera moves. */
  anchor: (name: Parameters<CelScene['anchor']>[0], out?: Vector3): Vector3 => cel.anchor(name, out),
  /** Where a scene point lands on the canvas now (CSS px), for tags written in the clock's tags phase. */
  project: (p: Vector3, out?: { x: number; y: number }): { x: number; y: number } => cel.rig.project(p, out),
  /** The arteries the figure draws now, as lines on the canvas (CSS px), for a picture's key (artery-shot.ts; the printed notes' figures, ui/deck/figures/in-app.ts). */
  arteryCourses: (): ArteryCourses | null => arteryCourses(cel, () => new Vector3()),
  /** The scope ring on the varices: stands or not (it eases); its dashes close into a line while its lens is open. */
  setScopeRing: (on: boolean, open: boolean): void => cel.setScopeRing(on, open),
  /** The ring's place on the screen now (CSS px: centre and radius, the badge's, the bleed's patch), written into `out`; null while it is not drawn. For the tap and the lens, in the clock's tags phase. */
  scopeRingScreen: (out: ScopeRingScreen): ScopeRingScreen | null => cel.scopeRingScreen(out),
  /** The EUS-PPG's targets in the world (the cards of its readings point at them): the hepatic vein's into `tip`, the portal vein's into `ahead`. */
  eusTargets: (tip: Vector3, ahead: Vector3): boolean => cel.eusTargets(tip, ahead),
  /** The two points a measurement's reading cards point to (the catheter's tip and the point ahead of it; the EUS-PPG's targets), in the world. */
  procPoints: (kind: string, tip: Vector3, ahead: Vector3): boolean => cel.procPoints(kind, tip, ahead),
  /** True while the camera is in flight; tags fade out meanwhile and back in 180 ms after it lands. */
  get cameraMoving(): boolean { return cel.rig.isMoving; },
  /** The ms the camera's move (a glide or a dive) still has to run; 0 when it is still. */
  get cameraMsLeft(): number { return cel.rig.msLeft; },
  /** `fn(true)` the frame a camera flight starts and `fn(false)` the frame it lands: the camera's own start and end. Returns the stopper. */
  onCameraMoving: (fn: (on: boolean) => void): (() => void) => cel.rig.onMoving(fn),
  /** True once the camera has its first real shot (nothing is drawn before). */
  get placed(): boolean { return cel.rig.placed; },
};

/** The figure's intent (intent.ts) is turned into calls on the scene here, and nowhere else (R5). Starting it builds nothing: the scene is built by the first call it makes. */
export const stopReconciler = startReconciler({
  setNamedVessels: (ids) => sceneApi.setNamedVessels(ids),
  pinOrgans: (ids, normalSpleen) => sceneApi.pinOrgans(ids, normalSpleen),
  setSinceRef: (P) => sceneApi.setSinceRef(P),
  markVessels: (ids) => { cel.markVessels(ids); clock.invalidate('mark'); },
  setResistors: (keys) => sceneApi.setResistors(keys),
  setCaudatePin: (on, veins) => sceneApi.setCaudatePin(on, veins),
  setSlideFocus: (ids) => { cel.setSlideFocus(ids); clock.invalidate('focus'); },
  pick: (id) => { cel.pick(id); clock.invalidate('pick'); },   // (usePick follows through highlight.onPicked)
  pointVessels: (ids) => { cel.pointVessels(ids); clock.invalidate('point'); },
});
