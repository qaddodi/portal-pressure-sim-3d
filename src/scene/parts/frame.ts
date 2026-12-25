// The frame: the list of systems the scene steps each frame, and what it reports as moving.
// Part of CelScene (scene.ts): these methods are mixed into the class, so `this` is the scene. Moved from scene.ts as they were.
import { anyMoving } from '../any-moving.ts';
import { type FrameCtx, runSystems, type FrameSystem, changing, motionOf } from '../frame-systems.ts';
import { SKIN_BUILD_TAG } from '../vessels/skin/skin-set.ts';
import { flowTarget } from '../flow-rate.ts';
import { quietOf } from '../camera/quiet.ts';
import { glowGate } from '../highlight.ts';
import { lookOf } from '../focus-reveal/reveal.ts';
import { VESSEL_LAYER } from '../compositor.ts';
import { clock, MOTION_HITCH_MS, MICRO_AMBIENT_FPS } from '../../clock/frame.ts';
import type { CelScene } from '../scene.ts';
import { scenePart } from './define.ts';
import { smoothstep01, LOBULE_UNDER_FROM } from './shared.ts';

export const framePart = scenePart<CelScene>()({
  /** The foci the slide on show is about (focus-reveal/config.ts): the reveal eases in once they are in the room. */
  setSlideFocus(ids: readonly string[]): void { this.focusReveal.setAbout(ids); this.moving = true; },
  /** The ids of the frame's systems in the order they run (a test pins this list; ?perf and the audit name a lagging system by one of these). */
  get systemIds(): readonly string[] { return (this.systems ??= this.makeSystems()).map((s) => s.id); },
  /** `motionDt`: the clock's frame motion (f.motionDt, the ONE stall rule); a hand-turned or twin update without it is held to the same MOTION_HITCH_MS (4 Dec M-09: it had its own 100 ms clamp). */
  update(now: number, motionDt?: number): boolean {
    const dt = motionDt ?? (this.lastNow < 0 ? 16 : Math.max(0, Math.min(MOTION_HITCH_MS, now - this.lastNow)));
    this.lastNow = now;
    this.shared.time.value = (now / 1000) % 1000;
    for (const e of this.eases) e.step(now);   // (the clock steps them in its tween phase; this is the same step at the same time, which changes nothing, and lets a hand-turned update(now) drive them)
    const ctx: FrameCtx = { now, dt };
    let motion = runSystems(this.systems ??= this.makeSystems(), ctx, this.systemMs, () => clock.now(), this.moverIds);
    // (the scene's own flag, set by every setter that changes something: an ordinary change, never a loop; it is named in ?perf as "change")
    if (this.moving) { motion = 'change'; this.moverIds.push('change'); }
    this.moving = false;
    this.ambientOnly = motion === 'loop' || motion === 'fast-loop';
    // (0 is the clock's own ambient pace, where the flow marks go at 15 on a phone)
    this.ambientFps = motion === 'fast-loop' ? MICRO_AMBIENT_FPS : 0;
    this.moverUpdates++;
    for (const id of this.moverIds) this.moverFrames[id] = (this.moverFrames[id] ?? 0) + 1;
    return motion !== 'rest';
  },
  /** The systems that still moved at the last update (ids from `systemIds`, and "change" for a setter's own flag): ?perf names them, so a figure that never rests is found by name. */
  get movingSystems(): readonly string[] { return this.moverIds; },
  /** ?perf's Reset: the per-system counts start again. */
  resetMovers(): void { for (const k of Object.keys(this.moverFrames)) delete this.moverFrames[k]; this.moverUpdates = 0; },
  /** What moved in the micro system at the last update, by part (diagnosis, and the snapshot's rest test: `sinus3d` alone is traffic). */
  microWhy: '' as string,
  makeSystems(): FrameSystem<FrameCtx>[] {
    const touches = (): boolean => false;   // (what it moves may be in the organ pass)
    return [
      { id: 'camera', sparesOrgans: touches, step: ({ now, dt }) => {
        // (a dive that waited for the chase camera to ease out starts the frame it is out, in this step, so its first frame is drawn with it)
        if (this.heldDive) this.releaseDive();
        this.followWhole(now);
        this.followInlet(now);
        const camMoving = this.rig.update(now);
        this.shared.restEye.value.copy(this.rig.restEye); this.shared.offRest.value = this.rig.offRest;
        this.circuitScale();   // (the map's lines widen as it is zoomed out, as the circBoost)
        // (the focus reveal follows what the camera looks at, eased: a slide's frame and a hand's zoom alike, focus-reveal/config.ts)
        this.focusReveal.setOpened(this.probes.opens);
        const revealMoving = this.focusReveal.step(dt / 1000, (r) => lookOf(this.rig, r));
        return changing(anyMoving(camMoving, revealMoving));
      } },
      { id: 'circuit', sparesOrgans: touches, step: ({ now, dt }) => {
        const quiet = quietOf(this.rig.orbitAngle);
        for (const o of this.back) o.setQuiet(quiet);
        this.disease.organs.setQuiet(quiet);   // (quiet depth on a turn: the organs' wash eases back as the figure turns)
        const circMoving = this.stepCircuit(now, dt);
        this.fadeBody();
        // (the camera's own move, not the gentle tilt still easing or a hand on the figure: the view left behind goes the moment the move lands)
        if (this.hideLeftBehind && !this.rig.isMoving && !this.circuit.moving && !this.heldDive) this.settleViews();   // (a dive waiting for its parts has not landed: the body stays the view until it has flown)
        this.syncRings();
        this.highlight.setGlowShown(glowGate(this.circuit.t));   // (it eases away over the change's first 15 %, never snaps at the switch)
        return changing(circMoving);
      } },
      { id: 'highlight', sparesOrgans: touches, step: ({ dt }) => {
        this.pins.dropGlow('spleen', this.disease.organs.spleenAltered);
        return changing(anyMoving(this.highlight.step(dt), this.pins.step(dt, this.disease.organs.byId)));
      } },
      { id: 'flow', sparesOrgans: () => true, step: ({ now, dt }) => {
        this.blood.shared.projY.value = this.rig.camera.projectionMatrix.elements[5]!;
        this.flowRate.step(dt / 1000, flowTarget(this.src.liveFrame()?.running, this.calmFlow));   // (Pause and Play ease the visible flow, 0.5 s each way; the model's own numbers pause at once)
        // ONE GATE for the flow marks during procedures: while any procedure is on the figure (a catheter's run or its held step, the scope) the chevrons ease out, and back when it ends
        const procQuiet = this.procs.busy || !!this.probes.scope.driven;
        if (procQuiet !== this.procQuietWas) { this.procQuietWas = procQuiet; this.flow.setOptions({ quiet: procQuiet }); }
        const streamsMoving = this.blood.streams.step(now, this.flowRate.value);
        const chainMoving = this.blood.chain.step(now, this.blood.streams, (id) => this.flow.carriesHeads(id), this.circuit.t);
        const flowMoving = this.flow.step(dt);
        // (marks at a steady rate and the chain easing after a speed alone are a loop; Pause or Play, chevrons easing, a link made or broken: a change)
        const chainChange = chainMoving && this.blood.chain.reshaping;
        const loop = (streamsMoving || chainMoving) && !flowMoving && !chainChange && !this.flowRate.easing;
        // (the body's marks go round on their own clock, but a body that is not drawn (the Lobule or the Sinusoid at rest) has nobody watching them: they ask for no frame)
        return motionOf(this.body.visible && anyMoving(flowMoving, streamsMoving, chainMoving), loop, 'loop');
      } },
      { id: 'lens', sparesOrgans: touches, step: ({ now }) => changing(this.lens.step(now)) },
      { id: 'presence', sparesOrgans: touches, step: ({ dt }) => {
        const embolMoving = this.embol.step(dt);
        if (embolMoving) this.pushFades();   // (the faded vessel's opacity follows its thinning)
        this.disease.embolMarks.setReach(this.embol);
        const presMoving = anyMoving(this.presence.step(dt), this.feeders.step(dt, () => this.pushFades()), embolMoving);
        this.syncStumps();
        this.syncTipJoins();
        this.syncMateK();
        this.syncTies();
        this.updateCaps();
        return changing(presMoving);
      } },
      { id: 'shapes', sparesOrgans: touches, step: ({ dt }) => changing(this.shapes.step(dt)) },
      { id: 'skins', sparesOrgans: touches, step: () => {
        // (one junction skin rebuilt at most, here in the render phase and before the handover, so the tubes and the skin change together; while one still waits, the clock is asked for the next frame under the tag `skin-build`)
        const skinPending = this.skins?.step() ?? false;
        if (skinPending) clock.invalidate(SKIN_BUILD_TAG);
        // (only an arm whose own fade, highlight, lens position or colour changed reaches its skin)
        const skin = this.skins?.sync() ?? false, circuit = this.circuitSkins?.sync() ?? false, sutures = this.sutures?.sync(this.skins) ?? false;
        return changing(anyMoving(skin, skinPending, circuit, sutures));
      } },
      { id: 'micro', sparesOrgans: touches, step: ({ now }) => {
        // (each part's own time goes to the frame's breakdown: iPhone ?perf at 7c785a55, frame #3918, said "camera: scene micro 60 ms" and no more.
        //  Seven reads of the clock a frame)
        const laps: [string, number][] = [];
        let t = clock.now();
        const lap = (k: string): void => { const u = clock.now(); laps.push([k, u - t]); t = u; };
        this.stepSinusDive(); this.stepCutaway(); this.stepPortrait(); lap('dive, cutaway, portrait');
        // (the micro parts are stepped in a frame only once the idle slices have built them (microLive): `lobule3d.update` builds the vessels' meshes
        // at once if nobody has, 218 ms in node, 187 ms in the iPhone's ?perf, a dropped frame in Anatomy)
        // (the Lobule's parts are stepped once the Lobule is primed; the sinusoid's wait for theirs, which the idle slices go on with after a dive into the Lobule has gone)
        const live = this.microLive, lobLive = this.lobuleLive;
        if (live) this.micro!.sinus.pinTraffic(this.micro3d);
        this.sinus.flow = this.flowRate.value;
        const lobMoving = this.lobule.update(now), sinMoving = this.sinus.update(now);
        lap('flat lobule and sinusoid');
        // (the 3D lobule dissolves as the camera goes down onto the sinusoid, and stands aside once landed: its solid tiles and tubes rise above the sinusoid's plane and would cross it in the foreground)
        // (the lobule stays whole under the sinusoid until the sinusoid is whole over it, then stands aside: both dissolving at once let the page show through, docs/decisions.md "Lobule to sinusoid handoff")
        const dv = this.sinus.diveShareNow, under = !this.sinus.isVisible ? 0 : dv == null ? 1 : smoothstep01(LOBULE_UNDER_FROM, LOBULE_UNDER_FROM + 0.04, dv);
        const lob3 = lobLive && this.lobule3d.update(this.micro3d, under, now, this.flowRate.value, false, this.fadeNow);
        lap('lobule 3d update');
        if (lobLive) clock.noteParts('camera', 'scene micro lobule 3d update', this.lobule3d.laps);
        // (pictures laid while the Lobule was not drawn go up in bands now, not whole in its first frame: lobule3d.ts stepAway)
        const away = lobLive && this.lobule3d.stepAway();
        lap('lobule pictures sent ahead');
        // (the strands painted again for the zoom, once the camera rests: strand-detail.ts)
        const det3 = lobLive && this.lobule3d.stepDetail(this.rig.camera, this.rig.isMoving, this.rig.viewWidth);
        lap('strand detail');
        if (lobLive) this.lobule3d.stepLines(this.rig.camera, this.rig.viewWidth);
        lap('strand lines');
        if (live) this.sinus3d.setLobuleTop(this.lobule3d.diveTopZ());
        const sin3 = live && this.sinus3d.update(this.micro3d, this.flowRate.value);
        if (live) this.micro!.sinus.holdScale(this.rig.camera.position);
        lap('sinusoid 3d update');
        clock.noteParts('camera', 'scene micro', laps);
        // (which parts moved, for the snapshot: only the sinusoid's and the lobule's own traffic is no change the picture waits for)
        const lobWhy = lob3 && (this.lobule3d.trafficOnly ? 'lobule3d-traffic' : `lobule3d:${this.lobule3d.busyWhy || 'traffic'}`);
        this.microWhy = [lobWhy, det3 && 'detail', sin3 && 'sinus3d', lobMoving && 'lobule', sinMoving && 'sinus', away && 'away'].filter(Boolean).join('+');
        const moving = anyMoving(lob3, det3, sin3, lobMoving, sinMoving, away);
        // (the blood, lymph and bile going round and the cells' sway never end and no picture waits for them: ambient, drawn at the micro pace (MICRO_AMBIENT_FPS), not at the display's rate for ever.
        //  Any change beside them (an ease, a build, a fade, a dive, a strand repaint) is no traffic and keeps the full rate. Review 16 Dec GPU-01)
        const traffic = (!lob3 || this.lobule3d.trafficOnly) && (!sin3 || this.sinus3d.trafficOnly) && !det3 && !away && !lobMoving && (!sinMoving || this.sinus.trafficOnly);
        return motionOf(moving, traffic, 'fast-loop');
      } },
      { id: 'procedures', sparesOrgans: touches, step: ({ now, dt }) => {
        const procMoving = this.procs.update(now, dt);
        this.syncWedge();
        // (a reading's ring pulsing is a loop)
        return motionOf(procMoving, this.procs.loopOnly, 'fast-loop');   // (split from the disease and the probes: the iPhone audit's 100 ms frames sat in one lap that named three systems)
      } },
      { id: 'disease', sparesOrgans: () => this.disease.overOnly, step: ({ now, dt }) => {
        this.procs.paracentesis.setBelly(this.disease.fluidMl);
        this.disease.bleed.seat = this.procs.tamponade.seat;   // (a seated tamponade balloon covers the tear: the jet never runs through it)
        const diseaseMoving = this.disease.update(now, this.flowRate.value, dt);
        if (diseaseMoving) this.tagOverOrgans();
        // (the pool's ripple and the weeping are a loop; a running bleed jet keeps the finer pace)
        return motionOf(diseaseMoving, this.disease.ambientOnly, this.disease.bleed.loopOnly ? 'fast-loop' : 'loop');
      } },
      // (the probes' tracks time their eases on the one stall rule's time line: a stalled frame pauses them, 19 Dec review A-1.
      //  The FibroScan's tap and waves, going round for ever, are ambient: at the micro pace, the organs' picture kept under them)
      { id: 'probes', sparesOrgans: () => this.probes.loopOnly, step: ({ now }) => {
        const probesMoving = this.probes.update(clock.motionAt(now), this.circuit.t > 0.02, this.procs.glueDrive);
        return motionOf(probesMoving, this.probes.loopOnly, 'fast-loop');
      } },
    ];
  },
  /** The snapshot tool's finish for the flow marks' own easing (debug/snapshot): the next frame takes the streams and the chain to where they are going. A paused figure's flow is otherwise
   *  eased over many frames of its own time (a slow screen draws few of them) and keeps the clock awake. Asks for that one frame. */
  finishFlow(): void { this.blood.streams.finishOnce(); this.blood.chain.finishOnce(); this.disease.landAtOnce(); clock.invalidate('snapshot-finish'); },
  /** The figure's eases land in the next frame (no frame asked): the snapshot's commit draw, so a lens set after the settle's finish still shows its colours. */
  landEases(): void { this.disease.landAtOnce(); },
  /** What the disease layer puts on the vessels (clots, plexus strands, the bleed) is drawn with them, over the organs (the layers are made as the states come on, so they are tagged as they move). */
  tagOverOrgans(): void {
    const d = this.disease;
    for (const g of [d.clots.group, d.strands.group, d.bleed.group]) g.traverse((c) => { if (c.layers.mask !== 2) c.layers.set(VESSEL_LAYER); });
  },
});
export type FramePart = typeof framePart;
