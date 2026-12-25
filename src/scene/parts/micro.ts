// The lobule and sinusoid 3D views: when they are built, primed and uploaded.
// Part of CelScene (scene.ts): these methods are mixed into the class, so `this` is the scene. Moved from scene.ts as they were.
import { span } from '../../boot/spans.ts';
import { whenQuiet } from '../../clock/idle.ts';
import { setWeldWanter } from '../lobule/weld-want.ts';
import { type Object3D } from 'three';
import { Sinusoid3D } from '../micro3d/sinusoid3d.ts';
import { Lobule3D } from '../micro3d/lobule3d.ts';
import type { CelScene } from '../scene.ts';
import { scenePart } from './define.ts';
import { SLICE_MS } from './shared.ts';

export const microPart = scenePart<CelScene>()({
  /** The roots whose never-drawn geometries are uploaded ahead of their first frame. */
  get uploadRoots(): Object3D[] { return [this.scene]; },
  get microBuilt(): boolean { return this.micro !== null; },
  /** A lost graphics context came back: the lobule's collagen atlas keeps no pixels on the page once uploaded (Plan 31c), so it is painted again. */
  contextRestored(): void { this.micro?.lobule.contextRestored(); },
  get sinus3d(): Sinusoid3D { return this.buildMicro().sinus; },
  get lobule3d(): Lobule3D { return this.buildMicro().lobule; },
  /** The two 3D views' constructors, which make every one of their materials (and none of their geometry): done under the splash, before the warm-up, so their 21 programs are compiled with the rest and the
   *  idle slices that follow only fill in meshes (L3, 21 Nov). The constructors are cheap (about 50 ms on a laptop); the meshes are the slow part, and they are L4's steps. */
  constructMicro(): void { this.buildMicro(); },
  buildMicro(): { sinus: Sinusoid3D; lobule: Lobule3D } {
    if (this.micro) return this.micro;
    const sinus = this.makeSinus();
    const lobule = span('build:lobule3d', () => new Lobule3D(this.lobule, this.shared, true));   // (it mounts itself under the Lobule's root: lobule/one-fade.ts)
    this.micro = { sinus, lobule };
    // (the weld plan is read in when the quiet ladder gets to it or a dive asks, not at boot: a dive waits for it behind the cue, which says how far it has come, and the
    // preparation goes on when it is in)
    lobule.onWeldProgress = (k) => { if (lobule.weldsWait) this.holdCue?.progress?.(k); };
    lobule.onWeldsSettled = () => { this.holdCue?.progress?.(null); this.resumeMicro(); };
    lobule.onLines = (mesh) => this.onLateProgram?.(mesh);
    lobule.onCellsIn = () => this.resumeMicro();   // (the cell plate's data came back from its worker: the priming goes on)
    lobule.onPlateIn = () => this.resumeMicro();   // (the worker's first plate came back: the priming that stood down for it goes on)
    lobule.onInkIn = () => this.resumeMicro();   // (the ink worker's colours came back: the priming that stood down for them goes on)
    if (this.weldsWanted) lobule.wantWelds();
    if (this.microDpr) lobule.setDpr(this.microDpr);
    this.moving = true;
    this.onMicroBuilt?.();
    return this.micro;
  },
  makeSinus(): Sinusoid3D {
    if (this.microSinus) return this.microSinus;
    const sinus = span('build:sinusoid3d', () => new Sinusoid3D(this.sinus, this.shared)); this.sinus.group.add(sinus.group);
    return (this.microSinus = sinus);
  },
  /** The 3D parts are built AND their shapes prepared (the sinusoid's passes, micro3d/sinusoid-shape.ts): only then are they updated, drawn or shown. */
  get microReady(): boolean { return this.micro !== null && this.micro.sinus.shapeReady; },
  /** The micro parts may be stepped in a drawn frame: they are built and primed by the idle slices (nothing is built inside a frame),
   *  or a view of them is already shown (then the frame builds what is left, as it always did). */
  get microLive(): boolean { return this.microReady && (this.microPrimedNow || this.dive.visible); },
  /** The Lobule's parts may be stepped in a drawn frame (they are primed); the sinusoid's wait for `microLive`. */
  get lobuleLive(): boolean { return this.microLive || this.lobuleReadyNow; },
  /** The Lobule's own parts are primed (its tiles, colours, first frame and first plate): a dive into the Lobule needs these and nothing of the sinusoid's.
   *  Root cause of the long wait on Anatomy to Lobule (9 Dec): the Lobule's dive waited for the sinusoid's 907 shape steps too,
   *  47% of the priming's steps in node (1,508 of 3,190 ms), which it never draws. */
  get lobuleReadyNow(): boolean { return this.micro !== null && this.microPrimed && this.lobuleInked && this.lobuleFramed && this.micro.lobule.plateIn && this.chipHas('lobule'); },
  chipHas(view: 'lobule' | 'sinusoid'): boolean { return this.drawAhead === null || this.onChip.has(view); },
  /** One of `view`'s meshes drawn off screen (materials/warm.ts DrawAhead); false once the view is all on the chip. */
  drawStep(view: 'lobule' | 'sinusoid'): boolean {
    if (this.chipHas(view)) return false;
    let job = this.aheadJobs.get(view);
    if (!job) this.aheadJobs.set(view, job = this.drawAhead!(view === 'lobule' ? this.lobule.group : this.sinus.group));
    const more = job.step();
    this.microWaits = job.waiting;
    if (!more) { this.onChip.add(view); this.aheadJobs.delete(view); }
    this.microWhat = `${view} on the chip, ${job.what}`;
    return true;
  },
  /** The parts a dive into `view` needs are primed: the Lobule's alone for the Lobule, all of them for the sinusoid. */
  primedFor(view: string): boolean { return view === 'lobule' ? this.lobuleReadyNow || this.microPrimedNow : this.microPrimedNow; },
  /** The dive frame may be shown: the sinusoid's shapes are built, or the Lobule's own parts are primed and the camera is still its (the view, or a held dive on from it). */
  get diveParts(): boolean { return this.microReady || (this.lobuleReadyNow && (this.figureView !== 'sinusoid' || this.heldDive !== null)); },
  /** Ready and primed: the first shown frame builds nothing. */
  get microPrimedNow(): boolean { return this.microReady && this.microPrimed && this.microPrimed2 && this.micro!.lobule.plateIn && this.chipHas('lobule') && this.chipHas('sinusoid'); },
  /** Builds the two 3D parts and prepares the sinusoid's shapes in slices of their own, each a task of its own in an idle slot (a timer where the browser has no idle callback: Safari), so no slice lands inside a
   *  drawn frame: the construction of the lobule, then each pass of the shapes. The view change asks for it too (a dive straight after the load) and never builds anything itself: the dive frame stays off until
   *  `microReady`. Once. */
  buildMicroIdle(urgent = false): void {
    if (this.microPrimedNow || this.disposed) return;
    // (a dive into the Lobule whose own parts are primed waits for nothing: what is left, the sinusoid's shapes, is made at the idle slices' pace)
    if (urgent && this.figureView === 'lobule' && this.lobuleReadyNow) urgent = false;
    if (urgent) this.wantWelds();   // (a person is about to look: the weld plan is wanted now, whatever the quiet ladder was going to do)
    if (urgent && !this.programsIn) this.rushPrograms?.();
    // (a job that ended without priming (a step threw: the slot marks it done) is made again, so one bad slice can never leave every later dive waiting on a job that will not run)
    if (this.microJob?.done) this.microJob = null;
    // (many small steps per slice up to SLICE_MS, one slot with the rest of the page's background work: clock/idle.ts)
    this.microJob ??= whenQuiet(() => this.microStep(), { tag: 'micro', budgetMs: SLICE_MS, label: () => this.microWhat, waiting: () => this.microWaits });
    // (a view change: the user is waiting for it. The slot never runs an unrushed job under a live clock hold, so the job must be rushed whether the dive made it or Stage's boot call did.
    //  Before, only a job that already existed was rushed: a dive that was the first caller made an unrushed one, which waited behind the screen's own holds: the black first dive, 22 Nov)
    if (urgent) this.microJob.rush();
  },
  wantWelds(): void { this.weldsWanted = true; this.micro?.lobule.wantWelds(); },
  /** The quiet ladder's call (boot/warm.ts rung `welds`) comes here while this scene is the page's. */
  takeWeldCalls(): void { setWeldWanter(() => this.wantWelds()); },
  /** The weld plan came (or is known to be missing): the micro views' preparation goes on, rushed when a dive waits for it. */
  resumeMicro(): void {
    if (this.disposed || this.microPrimedNow) return;
    // (rushed while a person waits for it: a held dive, or the Lobule or Sinusoid already the view and not primed for it. A slide that lands there directly holds no dive, and its build,
    //  resumed unrushed when a worker answered, waited behind the snapshot's park of background work: NCPH 3 ran to its settle deadline on dive-ready, its names and the lobule's captions)
    const shown = this.figureView === 'lobule' || this.figureView === 'sinusoid';
    this.buildMicroIdle(this.heldDive !== null || (shown && !this.primedFor(this.figureView)));
  },
  /** One step of what the sinusoid still needs before the micro views are primed: its shapes, then its tail, Kupffer cell, pores and colours (a keyed piece a step),
   *  then its first frame. False when it needs none. */
  sinusStep(): boolean {
    if (!this.micro) return false;
    const sin = this.micro.sinus;
    if (!sin.shapeReady) { this.microWhat = 'sinusoid shapes'; sin.prepareShapeStep(); return true; }
    if (this.microPrimed2) return false;
    // (each piece the sinusoid's catch-up builds is a step of its own (Sinusoid3D.catchUpStep), then its first frame:
    //  "sinusoid piece 1" was the tail and the Kupffer cell together, 9 ms in node)
    if (!sin.catchUpStep()) this.microWhat = `sinusoid ${sin.caughtUp}`;
    else { this.microWhat = 'sinusoid first frame'; sin.update(true, 1, true); this.microPrimed2 = true; }
    return true;
  },
  /** One small step of the micro views' preparation; true when everything is built and primed. */
  microStep(): boolean {
    this.microWaits = false;
    {
      if (this.disposed) return true;
      if (!this.micro) { this.microWhat = this.microSinus ? 'lobule constructor' : 'sinusoid constructor'; if (!this.microSinus) this.makeSinus(); else this.buildMicro(); }   // (one constructor a step)
      else if (!this.plateAsked) {
        // (the first plate, the longest wait of the priming: 20 s or more of the worker's time on a phone, iPhone ?perf at 7c785a55, "micro primed" at 36.6 s for 2.1 s of steps.
        //  Asked now, for the model as it is, so the worker paints beside the weld plan, the vessels, the tiles and the ink, not after them.
        //  The tiles' own snap below still runs: a model that moved meanwhile asks its own plate, as ever)
        if (!this.plateSnapped) { this.plateSnapped = true; this.microWhat = 'first plate snap'; this.snapMicroToModel(); }
        else { this.plateAsked = true; this.microWhat = 'first plate asked'; this.micro.lobule.askFirstPlate(); }
      }
      else if (this.micro.lobule.weldsWait) {
        // (the vessels are built once, welded, so they wait for the plan: ask for it if a person is waiting, and stand down; the job is made again when the plan is in,
        // `resumeMicro`. No slice spins on a download.)
        this.microWhat = 'weld plan'; if (this.weldsWanted) this.micro.lobule.wantWelds();
        this.microJob = null; return true;
      }
      else if ((this.microWhat = 'lobule vessels', this.micro.lobule.prepareVessels())) { /* (the lobule's vessel meshes, a slice of their own) */ }
      else if (!this.microPrimed && this.micro.lobule.cellsWait()) {
        // (the cell plate's data is built in its worker (hepatocytes.ts CellClient): the priming stands down, and is made again when it is in, `onCellsIn`. No slice spins on it)
        this.microWhat = 'lobule cells (worker)'; this.microJob = null; return true;
      }
      else if (!this.microPrimed) {   // (what the lobule's first shown frame would build: built now, hidden; the tiles in steps of their own, then the rest of the frame)
        this.microWhat = 'lobule tiles';
        if (!this.primeSnapped) { this.primeSnapped = true; this.microWhat = 'snap to the model'; this.snapMicroToModel(); this.microWhat = 'lobule tiles'; }
        // (the first frame is a step of its own: with the last tiles it was one 30 to 35 ms step on an iPhone, ?perf 3 Dec)
        if (this.micro.lobule.primeCells()) { this.microPrimed = true; return false; }
      }
      else if (!this.lobuleInked) {
        // (the vessels' colours for the lens, a step of their own: they were 13 of the first frame's 24 ms on an iPhone, ?perf at 2bf4d9eb, "most in ink")
        this.microWhat = 'lobule ink'; if (this.micro.lobule.primeInk()) this.lobuleInked = true;
        // (the colours are worked out in the ink worker (lobule/ink-fill.ts): the priming stands down, and is made again when they are in, `onInkIn`. No slice spins on it)
        else if (this.micro.lobule.inkWaiting) { this.microWhat = 'lobule ink (worker)'; this.microJob = null; return true; }
      }
      else if (!this.lobuleFramed) {
        this.lobuleFramed = true; this.microWhat = 'lobule first frame'; this.micro.lobule.timeParts = true; this.micro.lobule.update(true, 0, 0, 1, true);
        this.micro.lobule.timeParts = false; this.microWhat = `lobule first frame, most in ${this.micro.lobule.costliest()}`;
      }
      else if (!this.micro.lobule.plateIn) {
        // (the Lobule's first plate is painted in the plate worker, never in a slice here (10 s of CPU on a laptop: the freeze after load, 1 Dec): lay it in if it has come,
        // else stand down; onPlateIn takes the priming up again when it comes. A page with no worker paints it here, as before)
        this.microWhat = 'lobule plate';
        this.micro.lobule.timeParts = true; this.micro.lobule.update(true, 0, 0, 1, true);
        // (named by its costliest part: an 88 ms "lobule plate" step on the iPhone, ?perf at 5db72842, said only that)
        this.micro.lobule.timeParts = false; this.microWhat = `lobule plate, most in ${this.micro.lobule.costliest()}`;
        // (the sinusoid's shapes and pieces do not wait for the plate: made now, while the worker paints it. 1.2 s of the 8.8 s opening
        //  in the 13 Dec headless run, with the page idle for the 5.2 s of the plate. The job stands down only when there is nothing else to make)
        if (!this.micro.lobule.plateIn && !this.sinusStep()) { this.microJob = null; return true; }
      }
      else if (!this.programsIn) {   // (a draw now would wait for its shader's link in the frame: the CPU work goes on, the drawing waits)
        this.microWhat = 'shaders'; if (!this.sinusStep()) { this.microJob = null; return true; }
      }
      else if (this.drawStep('lobule')) { /* (the Lobule's graphics to the chip, a mesh a step, while the picture before is still up) */ }
      else if (this.sinusStep()) { /* (the sinusoid's shapes and pieces, a step each) */ }
      else if (this.drawStep('sinusoid')) { /* (and the sinusoid's) */ }
      // (the Lobule is whole: a dive waiting for it goes now, and what is left, the sinusoid's shapes, is made at the idle slices' own pace, never rushed through the flight)
      if (this.lobuleReadyNow && !this.microPrimedNow && this.heldDive && this.figureView === 'lobule') { this.releaseDive(); return !this.microJob; }
      if (this.microPrimedNow) { this.microJob = null; this.moving = true; this.releaseDive(); this.onMicroPrimed?.(); return true; }
      return false;
    }
  },
});
export type MicroPart = typeof microPart;
