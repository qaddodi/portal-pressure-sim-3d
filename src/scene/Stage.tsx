// The R3F canvas around the cel scene. Frames are drawn only by the one clock (ClockBridge calls R3F's advance() in the render phase); this
// file wires the scene into the clock's phases and the settings, and owns taps and drags on the canvas.
//   engine phase  the engine's newest frame goes into the vessel data texture (the scene samples it)
//   camera phase  the scene steps its tweens (shot, highlight, flow marks) and says whether it needs another frame
//   render phase  one gl.render of the cel scene (a useFrame with a render priority, so R3F does not draw its own empty scene)
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import './three-console.ts';   // (before the Canvas makes R3F's store: names the one library warning dropped, three-console.ts)
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Raycaster, Vector2, WebGLRenderTarget } from 'three';
import { CANVAS_COLOUR } from './materials/cel.ts';
import { ClockBridge } from '../clock/r3f.tsx';
import { layoutOnly } from '../boot/layout-only.ts';
import { whenQuiet } from '../clock/idle.ts';
import { prepareAhead, prepareStep, preparedLast } from './prepare.ts';
import { awaitBent } from './procedures/route3d.ts';
import { ROUTE_KINDS } from './procedures/route.ts';
import { clock, type TimerId } from '../clock/frame.ts';
import { VesselData, latest } from '../engine/index.ts';
import { useEngine } from '../engine/store.ts';
import { lookGlide } from '../looks/glide.ts';
import { bootBeat, compileDone, figureDrawn, rendererFailed, setRevealHooks, splashHeld, watchStall } from '../boot/ready.ts';
import { coverPlace } from './camera/cover-place.ts';
import { watchContext } from './context-loss.ts';
import { setGlLoss } from '../clock/gl-loss.ts';
import { firstDraw, spanAsync } from '../boot/spans.ts';
import { splitStart, splitForFirstPicture, warmRest, warmShown, type RestJob, type Split } from './materials/warm-split.ts';
import { whenLinkShown } from '../boot/link-shown.ts';
import { stamp } from '../boot/timeline.ts';
import { lateProgramCheck, rebaseLateWatch } from '../boot/late-programs.ts';
import { talkOn } from '../state/deck.ts';
import { useSettings } from '../state/settings.ts';
import { figureDpr, stagePixels } from './quality.ts';
import { liveDpr, onLiveDpr, setLiveDpr } from './figure-dpr.ts';
import { MAP_MOTION } from './organ-veil/organ-map.ts';
import { FrameProbe, LITE_FRAME_MS } from '../state/lite.ts';
import { aaMode, canvasBuffers } from './post-aa.ts';
import { INSPECT } from './vessels/debug-view.ts';
import { installShaderGuard } from './gl/shader-guard.ts';
import { setRenderer } from '../shared/gl-ref.ts';
import { frameBegin, frameEnd, slowFrameStats, watchUploads } from '../clock/render-stats.ts';
import { sinusoidTap } from './sinusoid/explain-store.ts';
import { lookCapture } from './gl/look-hook.ts';
import { figureShot, copyOfCanvas } from './figure-shot.ts';
import { remeasureViewport } from '../ui/shell/viewport-watch.ts';
import { pictureScale } from '../shared/figure-image.ts';
import { lobulePicked } from './lobule/pick-store.ts';
import { lobuleSel } from './lobule/pick.ts';
import { cel, frames, gesturesRef, sceneApi } from './api.ts';
import { partsSince } from './frame-systems.ts';
import { useLens } from './lenses/store.ts';
import { installTilt } from './camera/tilt-input.ts';
import { reduced } from '../shared/a11y/motion.ts';
import { D_SMALL, EASE_ARRIVE } from '../shared/motion.ts';
import { K_MAX, zoomLimits } from './gesture/view.ts';
import { wholeShot } from './camera/whole.ts';
import type { Shot } from './camera/shots.ts';
import { circuitShot } from './circuit/shots.ts';
import { type GestureTarget, createGestures } from './gesture/controller.ts';
import { type Sel, scenePicksHeld, selectStructure, useSelection } from '../ui/action/selection.ts';
import { openContextMenu } from '../ui/shell/context-menu/store.ts';
import { isPhone as phoneDevice } from '../shared/layout/device.ts';
import { useUi } from '../ui/ui-store.ts';
import { structureShot, tapSelect } from '../ui/action/tap-select.ts';
import { labelHit } from '../ui/action/label-tap.ts';
import { labelAt } from './labels/hit.ts';
import { bindSplit, splitActive, splitLook, splitPhone, splitResize, splitTurnable, splitTurnBegin, splitTurnMove, splitTurnEnd } from './twin/split.ts';
import { SplitLabels } from './twin/SplitLabels.tsx';
import {
  GeometryUploader, PipelineWarmer, organMapWarmers, ProgramPrimer, TextureUploader, bindAheadRenderer, oneOnTheChip, drawAheadFor, passMaterials, passWarmScene, warmPrograms,
  type UploadRenderer, type WarmRenderer } from './materials/warm.ts';
import { GLOW_LAYER, ORGAN_GLOW_LAYER } from './glow.ts';

const vesselData = new VesselData();
/** Wires the scene to the clock and the vessel data: once, after the scene is built (main.tsx start(), or the Stage's first render). Not at import: the first use of `cel` builds the scene, and at import that was ONE task of about a second
 *  on a laptop (the boot builds it a step per task now: scene/api.ts buildSceneSliced). */
let wired = false;
const unwire: (() => void)[] = [];   // (the page lives as long as the scene: kept for a test that wires twice)
/** The scene's per-system totals as last read: each frame's share is the difference (frame-systems.ts partsSince). */
const sceneLaps = new Map<string, number>();
export function wireScene(): void {
  if (wired) return;
  wired = true;
  cel.bindData(vesselData.texture);
  unwire.push(clock.on('engine', (f) => {
    if (vesselData.update(latest.frame, latest.version, clock.motionAt(f.time))) { if (vesselData.fresh) cel.dataChanged(); clock.invalidate('vessel-data'); }
    if (vesselData.easing) clock.invalidate('patient-glide');
  }, 0, { name: 'vessel data' }));
  // (the glides run on the one stall rule's time line, so a stalled frame pauses them where they stood: 19 Dec review A-1)
  unwire.push(clock.on('tween', (f) => frames.run(clock.motionAt(f.time)), 0, { name: 'gestures' }));
  unwire.push(clock.on('camera', (f) => {
    const moved = cel.update(f.time, f.motionDt);
    // (what the scene's update went to, by system: a slow frame in ?perf names it, "camera: scene lens")
    clock.noteParts('camera', 'scene', partsSince(cel.systemMs, sceneLaps));
    if (moved) clock.invalidate(cel.ambientOnly ? 'scene-ambient' : 'scene', { ambient: cel.ambientOnly, fps: cel.ambientFps || undefined });
  }, 0, { name: 'scene' }));
}
let gestureTimerN = 0;
const gestureTimers = new Map<number, TimerId>();
export { vesselData };

/** A phone is the small side under 500 CSS px (portrait or landscape): its ink is 0.2 px lighter on organs (spec section 3). */
/**
 * The hand view that frames the whole figure here (the body's play shot, the Circuit's whole map) seen from the shot now up: what the zoom limits and a zoomed-out view's
 * resting place are measured on. Null when the shot is that, or the view has none.
 */
const wholeHome = () => (cel.view === 'body' ? cel.rig.wholeView(wholeShot(cel.disease.fluidGoalMl)) : cel.view === 'circuit' ? cel.rig.wholeView(circuitShot(cel.circuit.upright)) : null);

const isPhone = () => Math.min(innerWidth, innerHeight) < 500;


function SceneBridge() {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const raycaster = useRef(new Raycaster());
  const warmed = useRef(false);
  // The lite figure's first-frames check (state/lite.ts FrameProbe): until the device or the person has decided, the first five drawn frames of the figure
  // are timed; a machine that averages over 250 ms picks lite for itself.
  const probe = useRef<FrameProbe | null>(useSettings.getState().liteBy === null ? new FrameProbe() : null);
  // The renderer lost its context. Before the first picture the splash cannot wait for a figure that never comes (boot/ready.ts: Reload, the old link). After it, the figure is kept and brought back
  // (scene/context-loss.ts): the render phase pauses, a note fades in, and on restore the warm-up runs again (three re-sends its own textures, targets and geometry; it does not know which programs were warm).
  const rewarm = useRef<() => void>(() => undefined);
  useEffect(() => watchContext(gl.domElement, {
    early: splashHeld, onEarly: () => rendererFailed('The graphics context was lost before the first picture.'),
    lost: () => { setGlLoss('lost'); clock.invalidate('context-lost'); },
    stuck: () => setGlLoss('stuck'),
    rebuild: () => { vesselData.texture.needsUpdate = true; rewarm.current(); },
    restored: () => { setGlLoss('ok'); clock.invalidate('context-restored'); },
  }), [gl]);

  // Under the splash, before the first frame (L3, 21 Nov): the 3D lobule and sinusoid are constructed (their materials, no geometry) and every program of the scene graph, those two views, the hidden devices and the
  // stand-ins for what is made later (materials/prototypes.ts) is compiled, into the post pass's target when the figure is drawn into one: programs are keyed on the output colour space, materials/warm.ts. three builds
  // them in parallel where the driver can.
  // The first frame waits for this (let go when no stage of the start has been stamped for BOOT_STALL_MS: boot/ready.ts watchStall; the clock does not decide),
  // and so does the cover's lift (boot/ready.ts compileDone), so nothing compiles in front of the viewer.
  const compiled = useRef(false);
  const split = useRef<Split | null>(null);
  const restJob = useRef<RestJob | null>(null);
  const rushedForTalk = useRef(false);
  useEffect(() => {
    let alive = true;
    cel.drawAhead = drawAheadFor(gl as unknown as UploadRenderer, cel.rig.camera, cel.post.target(gl),   // lint-ok unsafe-cast: as the uploader below takes it
      gl.getContext?.() as WebGL2RenderingContext);
    cel.constructMicro();
    cel.takeWeldCalls();   // (the quiet ladder's weld rung, boot/warm.ts, reaches the Lobule through this scene)
    // (the passes' quads and the uploader's material compile in the same breath, into the post target; the anti-aliasing quad into the canvas's colour space)
    const pm = passMaterials(cel.post, cel.glowFx, cel.organStill), warmPass = passWarmScene(pm.target), warmAa = passWarmScene(pm.canvas);
    const wgl = gl as unknown as WarmRenderer;
    const whole = (): Promise<unknown> => warmPrograms(wgl, cel.scene, cel.rig.camera, cel.post.target(gl), bootBeat);
    // (only what the first picture draws is waited for, the rest follows the lift: materials/warm-split.ts)
    const shownOnly = async (): Promise<unknown> => {
      if (!splitStart(location.search)) return whole();
      await spanAsync('link:shown', () => whenLinkShown(bootBeat));
      // (the organs came after the stall guard let the first frame go: nothing would start the rest, so all is built here; a link into the Lobule or Sinusoid builds all, as their priming needs)
      if (compiled.current || (cel.figureView !== 'body' && cel.figureView !== 'circuit')) return whole();
      split.current = splitForFirstPicture(cel.scene, [cel.lobule.group, cel.sinus.group]);
      cel.programsIn = false;
      return warmShown(wgl, split.current, cel.scene, cel.rig.camera, cel.post.target(gl), bootBeat);
    };
    const warmP = (figure = whole): Promise<unknown> => spanAsync('compile:warm', () => Promise.all([
      figure(),
      warmPrograms(wgl, warmPass, cel.rig.camera, cel.post.target(gl), bootBeat),
      warmPrograms(wgl, warmAa, cel.rig.camera, null, bootBeat),
    ])).catch(() => undefined).finally(() => stamp('compile'));
    // (a program built after the lift is a frame that waits for the link: 212 ms for the Lobule's strand lines on an iPhone; the parallel compile builds it off the frame)
    cel.onLateProgram = (o) => { void warmPrograms(wgl, o, cel.rig.camera, cel.post.target(gl)).catch(() => undefined); };
    rewarm.current = () => {
      cel.contextRestored();
      rebaseLateWatch(); void warmP().then(() => { rebaseLateWatch(); cel.programsIn = true; cel.resumeMicro(); }); cel.onMicroPrimed?.();
    };   // (after a lost context: the programs and the geometry again, off the frame; what a restore rebuilds is not late)
    // (the organs arrive after their geometry and art files do, and are the largest set of programs: the compile waits for them, within the cap; one that comes in after the cap is compiled when it does)
    const all = cel.organsBuilt.then(() => warmP(shownOnly));
    void Promise.race([all, new Promise<void>((r) => { watchStall(() => r(), undefined, () => alive && !compiled.current); })]).then(() => {
      if (!alive || compiled.current) return;
      compiled.current = true; compileDone(); clock.invalidate('compiled');
    });
    return () => { alive = false; };
  }, [gl]);

  // The hand-over from the loading cover (boot/ready.ts): where the figure stands, for the cover's picture to glide onto.
  useEffect(() => {
    // lint-ok layout-read: once, at the lift, on a canvas that has drawn
    setRevealHooks({ place: () => (cel.figureView === 'body' && cel.rig.placed ? coverPlace(cel.rig, gl.domElement.getBoundingClientRect()) : null) });
    return () => setRevealHooks(null);
  }, [gl]);

  // Copy / Save figure (ui/shell/figure-image-dom.ts): the stage drawn once at `want` times its CSS size, in this task (the canvas is read before anything else can clear it), then put back at the pixel
  // ratio it rests at and drawn again in the same task, so the screen never shows the other size. The size is kept inside what the device can draw (figure-image.ts pictureScale).
  useEffect(() => {
    let heldRest: number | null = null;
    figureShot.bind((want, o) => {
      const el = gl.domElement, r = el.getBoundingClientRect();
      if (r.width <= 0 || !cel.rig.placed) return null;
      // (a batch that keeps its size: the resting ratio is read once, at its first shot, and the ratio is set only when the picture's differs)
      const rest = heldRest ?? gl.getPixelRatio(), s = o?.asIs ? rest : pictureScale({ w: r.width, h: r.height }, want, gl.capabilities.maxTextureSize);
      let out: HTMLCanvasElement, ms: { draw: number; readback: number } | undefined;
      try {
        if (o?.keepSize) heldRest = rest;
        if (gl.getPixelRatio() !== s) gl.setPixelRatio(s);
        const t0 = clock.nowReal();
        cel.render(gl);
        if (o?.timed && o.finish) gl.getContext().finish();
        const t1 = clock.nowReal();
        out = copyOfCanvas(el);
        if (o?.timed) ms = { draw: t1 - t0, readback: clock.nowReal() - t1 };
      } finally {
        if (!o?.keepSize && !o?.asIs) { gl.setPixelRatio(rest); heldRest = null; if (o?.restore !== false) cel.render(gl); }
        if (!o?.asIs) clock.invalidate('figure-shot');
      }
      return { canvas: out, css: { x: r.left, y: r.top, w: r.width, h: r.height }, ...(ms ? { ms } : {}) };
    });
    // (the end of a batch that kept its size: the renderer back at the ratio it rests at)
    figureShot.bindRelease(() => { if (heldRest !== null) { gl.setPixelRatio(heldRest); heldRest = null; } clock.invalidate('figure-shot'); });
    figureShot.bindBorrow((draw) => {
      const ratio = gl.getPixelRatio(), size = gl.getSize(new Vector2());
      try { return draw(gl); } finally {
        gl.setPixelRatio(ratio); gl.setSize(size.x, size.y, false);
        if (cel.rig.placed) cel.render(gl);
        clock.invalidate('figure-shot');
      }
    });
    return () => { figureShot.bind(null); figureShot.bindRelease(null); figureShot.bindBorrow(null); };
  }, [gl]);

  // the one draw of the frame: the cel scene on the R3F renderer (a positive priority stops R3F drawing its own)
  useFrame(() => {
    if (!compiled.current) return;   // (the first frame waits for the compile above)
    // (a slide that moved on before the rest was built: its shaders are asked for together; a talk takes the rest without waiting for quiet where the driver links beside the page)
    restJob.current?.buildShown();
    if (restJob.current && !rushedForTalk.current && talkOn() && gl.extensions.has('KHR_parallel_shader_compile')) { rushedForTalk.current = true; restJob.current.rush(); }
    frameBegin(gl.info);
    const drawAt = clock.now();
    firstDraw(cel.view, () => cel.render(gl));   // (the first drawn frame of each view is timed: boot/spans.ts, ?perf)
    clock.noteParts('render', 'scene', partsSince(cel.systemMs, sceneLaps));
    frameEnd(gl.info);
    lateProgramCheck(gl.info.programs, cel.view, clock.now() - drawAt, drawAt);   // (a program built after the splash lifted is named here: boot/late-programs.ts)
    lookCapture.run(gl.domElement);   // (the look board reads the canvas in this task, when it asked)
    // the canvas comes in once, with its first drawn frame (until then the page's own ground shows, never the context's black); a reduced-motion viewer gets the same fade (a fade is not motion)
    const el = gl.domElement;
    if (el.style.opacity !== '1') { el.style.transition = `opacity ${D_SMALL}ms ${EASE_ARRIVE}`; el.style.opacity = '1'; }
    if (cel.rig.placed && probe.current) {
      const st = useSettings.getState();
      if (st.liteBy !== null) probe.current = null;   // (someone has decided: the device's check is over)
      else {
        const slow = probe.current.note(clock.now());
        if (slow !== null) { probe.current = null; if (slow) st.setLite(true, 'device'); }
      }
    }
    if (cel.rig.placed) figureDrawn();   // (the splash waits for this: the first frame WITH the figure, then the labels it places; boot/ready.ts. A frame that only cleared (the camera has no room yet) is not the figure)
    if (!warmed.current) {
      warmed.current = true;
      // (the micro views' meshes are built in the idle slices after the first picture, one small step at a time, L4; once built and primed, every geometry no frame has drawn is sent to the GPU,
      // one per idle slice, so a view's first frame uploads nothing: materials/warm.ts GeometryUploader)
      // (a picture made for a view on screen, a new Lobule plate, is sent a band a frame before it is shown: materials/warm.ts sendAhead)
      bindAheadRenderer(gl);
      // (the programs the first frame did not draw with are finished one a quiet slice: three's first-use reads, each a wait on the GPU,
      // materials/warm.ts primeFirstUse; the dive's and a pick's first frame waited for them)
      const primer = new ProgramPrimer(() => gl.info.programs);
      const prime = (): void => {
        whenQuiet(() => { let more = false; try { more = primer.step(); } catch { /* left to its own first draw */ } return !more; }, { tag: 'prime-programs', budgetMs: 0 });
      };
      // (what the devices and procedures make at their first use, made ahead one a quiet slice: scene/prepare.ts; tests/first-open-spikes.test.ts holds every first open to a frame's budget)
      for (const [tag, run] of [...cel.procs.prepareJobs(), ...cel.probes.prepareJobs(), ...cel.disease.prepareJobs()]) prepareAhead(tag, run);
      whenQuiet(() => !prepareStep(), { tag: 'prepare', budgetMs: 0, label: () => preparedLast });
      // (the organ map's draw pipelines, from the first quiet slice: the organs' buffers went with the first draw,
      // and the first view that wanted the map built them in its own frame, iPhone ?perf at 229357a9 #598)
      const mapWarm = organMapWarmers(gl, cel.rig.camera, cel.uploadRoots);
      const chip = gl.getContext?.() as WebGL2RenderingContext | undefined;
      const warmMap = (): void => { whenQuiet(oneOnTheChip(chip, () => {
        try { mapWarm.find((w) => w.pending > 0)?.step(); } catch { /* a draw the driver refuses is left to its own first frame */ }
        const more = mapWarm.some((w) => w.pending > 0);
        if (!more) for (const w of mapWarm) w.dispose();
        return !more;
      }), { tag: 'warm-organ-map', budgetMs: 0, maxWaitMs: 2000, label: () => mapWarm.find((w) => w.pending > 0)?.what ?? '' }); };
      // (both finish or draw with shaders, so on a plain start they wait for the rest to be built; asked late, a link would be waited for in a frame)
      const rest = split.current;
      split.current = null;
      if (!rest) { prime(); warmMap(); }
      else {
        void spanAsync('compile:rest', () => new Promise<void>((over) => {   // (named in ?perf's startup spans)
          const wgl = gl as unknown as WarmRenderer;   // lint-ok unsafe-cast: as the warm-up above takes it
          const job = warmRest(wgl, rest, cel.scene, cel.rig.camera, () => cel.post.target(gl), rebaseLateWatch,
            () => { rebaseLateWatch(); cel.programsIn = true; cel.rushPrograms = null; restJob.current = null; prime(); warmMap(); cel.resumeMicro(); over(); });
          restJob.current = job;
          cel.rushPrograms = () => job.rush();
        }));
      }
      cel.onMicroPrimed = () => {
        stamp('micro');
        const ugl = gl as unknown as UploadRenderer;
        const up = new GeometryUploader(ugl, cel.rig.camera, new WebGLRenderTarget(1, 1));
        for (const r of cel.uploadRoots) up.add(r);
        spanAsync('upload:geometries', () => Promise.resolve()).catch(() => undefined);
        // (one geometry per step in the background slot, as many as fit its budget: never while anything moves)
        // (the draw states after the geometries: a warm draw of a mesh whose buffers were not sent yet would send them in the same step)
        const warmPipes = (): void => {
          // (and each hidden mesh's draw state, drawn once into a 1 x 1 target made like the figure's: the GPU's pipeline for it is built here, not in the frame that first shows it.
          // iPhone ?perf at 5db72842: the Doppler, EUS-PPG and the endoscope coming in held the vessel pass 154 ms with no program, geometry or picture made, materials/warm.ts)
          const post = cel.post.target(gl);
          if (post) {
            const pipe = new PipelineWarmer(ugl, cel.rig.camera,
              new WebGLRenderTarget(1, 1, { depthBuffer: true, stencilBuffer: true, generateMipmaps: false, samples: post.samples }));
            for (const r of cel.uploadRoots) pipe.add(r);
            // (the glow's mask pass draws its meshes into a byte target with no depth or samples, and its blur and lay into targets of their own kinds: other draw states than the figure's,
            // so the first picked vessel or organ built them in its own frame, 415 ms in the 'glow, blur, resolve' lap, iPhone ?perf at a9c3f4bb frame #2844. The same warm draw, in the mask's kind)
            const glows = [[cel.glowFx, GLOW_LAYER], [cel.organGlowFx, ORGAN_GLOW_LAYER]] as const;
            const maskPipes = glows.map(([fx, layer]) => {
              const w = new PipelineWarmer(ugl, cel.rig.camera, fx.maskTarget(), layer);
              for (const r of cel.uploadRoots) w.add(r);
              return w;
            });
            const quadsTarget = new WebGLRenderTarget(1, 1, { depthBuffer: true, stencilBuffer: true, generateMipmaps: false, samples: post.samples });
            let quadsAt = 0;
            const pipes = [pipe, ...maskPipes];
            whenQuiet(oneOnTheChip(chip, () => {
              let more = false;
              const cur = pipes.find((w) => w.pending > 0);
              try {
                if (cur) { cur.step(); more = true; }
                else if (quadsAt < glows.length) { glows[quadsAt++]![0].warmQuads(gl, quadsTarget); more = quadsAt < glows.length; }
              } catch { /* a draw the driver refuses is left to its own first frame */ }
              more = more || pipes.some((w) => w.pending > 0);
              if (!more) { for (const w of pipes) w.dispose(); quadsTarget.dispose(); }
              return !more;
            }), { tag: 'warm-pipelines', budgetMs: 0, label: () => (pipes.find((w) => w.pending > 0) ?? pipe).what });
          }
        };
        whenQuiet(() => {
          let more = false;
          try { more = up.step(); } catch { /* a geometry the driver refuses is left to its own first frame */ }
          if (!more) { up.dispose(); warmPipes(); }
          return !more;
        }, { tag: 'upload', label: () => up.what });
        // then the hidden views' pictures, ONE texture (or one band of rows of a large bitmap, warm.ts) a slice (budget 0: the slot takes one step and rests), largest first:
        // the Lobule's 2048 px plates were uploaded by its first frame (153 ms on an iPhone, 3 Dec).
        // The slot times each step itself: a step over 16 ms is named in ?perf's "slow background steps".
        const tex = new TextureUploader(gl);
        for (const r of cel.uploadRoots) tex.add(r);
        whenQuiet(() => {
          let more = false;
          try { more = tex.step(); } catch { /* a texture the driver refuses is left to its own first draw */ }
          if (!more) tex.dispose();
          return !more;
        }, { tag: 'upload-textures', budgetMs: 0, label: () => tex.what });
      };
      cel.startCircuitSkins();   // (the Circuit's baked skins are fetched in the background slot, after the first picture: they are not on the boot path)
      // (catheter corners are laid in a worker, read in after the first picture: procedures/route-client.ts. Said
      // now, not when the chunk lands, so the catheter jobs above do not lay on the page what the worker is about to)
      awaitBent(ROUTE_KINDS);
      void import('./procedures/route-client.ts').then((m) => m.layRoutesAside()).catch(() => awaitBent(null));
      clock.after(() => cel.buildMicroIdle(), 400);   // (the programs are all compiled already: nothing to wait for but the reveal's first moments)
    }
  }, 1);

  useEffect(() => {
    cel.resize(size.width, size.height);
    cel.setPhone(isPhone());
    splitResize(size.width, size.height); splitPhone(isPhone());   // (the split orbit's twin, when one stands)
    remeasureViewport();   // (the canvas is its real size now: the shell's copy of the screen is looked at again, so the room the figure is fitted in is this size)
  }, [size.width, size.height]);

  // the split orbit (twin/split.ts): the slides ask for it; nothing is built until they do
  useEffect(() => { bindSplit({ scene: cel, stage: () => ({ w: cel.rig.stageSize.w, h: cel.rig.stageSize.h }), look: () => cel.currentLook, phone: isPhone }); return () => bindSplit(null); }, []);

  // fail loud, not invisible (WP10): a program the device's driver refuses is drawn plain, and the ?perf bar says so; ?gl borrows this renderer to compile every program once
  useEffect(() => {
    if (gl.domElement.style.opacity !== '1') gl.domElement.style.opacity = '0';   // (comes in with the first drawn frame, below)
    setRenderer(gl);
    clock.setProbe(slowFrameStats);
    watchUploads(gl.getContext());   // (a slow frame names the large pictures it sent: render-stats.ts)
    const off = installShaderGuard(gl, cel.scene, () => clock.invalidate('shader-failed'),
      () => [...cel.post.materials, ...cel.post.dof.materials, ...cel.glowFx.materials, ...cel.organGlowFx.materials]);
    return () => { off(); clock.setProbe(null); setRenderer(null); };
  }, [gl]);

  // the colour lens's healthy reference loads once the engine is up; the Blood menu's choices apply from the first frame
  useEffect(() => {
    sceneApi.setBlood({});
    sceneApi.setLens(useLens.getState().lens, true);
    let loaded = false;
    const load = () => { if (!loaded && useEngine.getState().status === 'ready') { loaded = true; void sceneApi.loadHealthy(); } };
    load();
    return useEngine.subscribe(load);
  }, []);

  // the figure's look follows the page's: one change runs the page's colours and the figure's together, eased (looks/glide.ts); the first paint is at once
  useEffect(() => lookGlide.onLook((look) => {
    cel.applyLook(look); splitLook(look);
    gl.setClearColor(cel.background);
    clock.invalidate('look');
  }), [gl]);

  // Settings > Figure detail caps the pixel ratio; with Sharp while moving off, the figure drops to 1x while a gesture or a camera move runs and comes back sharp when it settles
  const setDpr = useThree((s) => s.setDpr);
  useEffect(() => {
    let was = -1, settle: TimerId | null = null;
    // (the figure's detail never steps down by itself: he asked for full detail always, 19 Dec, docs/decisions.md)
    const apply = () => {
      const st = useSettings.getState();
      const moving = !!(cel.rig.isMoving || gesturesRef.current?.active);
      if (MAP_MOTION.moving !== moving) { MAP_MOTION.moving = moving; clock.invalidate('figure-detail'); }
      const d = figureDpr(st.figureDetail, st.sharpMoving, moving, window.devicePixelRatio || 1, st.lite, stagePixels());
      if (d !== was) { was = d; setDpr(d); setLiveDpr(d); clock.invalidate('figure-detail'); }
      // (no frame runs once everything has stopped, so a motion that ended between frames is looked at again shortly)
      clock.cancel(settle);
      // (always: the organ map is a quarter while the camera moves and comes back to half when it settles)
      if (moving) settle = clock.after(apply, 200);
    };
    apply();
    const off = clock.on('camera', apply, 1, { name: 'figure detail' });
    const un = useSettings.subscribe(apply);
    // (a window that grows past the pixel budget, or shrinks back under it, changes the ratio at once)
    window.addEventListener('resize', apply);
    // (a window dragged to a screen of another ratio, or a page zoom, changes the ladder with no resize: the media query for the ratio it has now says so)
    let ratioQuery: MediaQueryList | null = null;
    const onRatio = () => { watchRatio(); apply(); };
    const watchRatio = () => {
      ratioQuery?.removeEventListener('change', onRatio);
      ratioQuery = typeof matchMedia === 'function' ? matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`) : null;
      ratioQuery?.addEventListener('change', onRatio);
    };
    watchRatio();
    return () => { off(); un(); window.removeEventListener('resize', apply); ratioQuery?.removeEventListener('change', onRatio); clock.cancel(settle); };
  }, [setDpr]);

  // The lite figure paces its frames (clock.setFrameFloor): about 20 a second, the same frames further apart. Its pixel ratio is the Figure detail
  // effect's, above; its quiet switches are read off by the settings store (state/lite.ts).
  useEffect(() => {
    let was = useSettings.getState().lite;
    const pace = () => { clock.setFrameFloor(was ? LITE_FRAME_MS : 0); clock.invalidate('lite'); };
    pace();
    const un = useSettings.subscribe((s) => { if (s.lite !== was) { was = s.lite; pace(); } });
    return () => { un(); clock.setFrameFloor(0); };
  }, []);

  // the figure's gestures (src/scene/gesture/): turn, pinch, pan, wheel and trackpad, pan and zoom
  useEffect(() => {
    const el = gl.domElement;
    // what a tap or a double tap at (x, y) is on: a station's label above the figure first, the structure it stands for (a label is a button over the stage: src/ui/action/label-tap.ts),
    // else the vessel or organ under the point
    const hitAt = (x: number, y: number, touch: boolean) => {
      const node = cel.view === 'body' ? labelAt(x, y) : null;
      return (node ? labelHit(node) : null) ?? cel.pickTargetAt(x, y, raycaster.current, touch);
    };
    // a double tap's frame is a hand's move (07-interactions I-11): it remembers the shot it left, and Fit, 0 or a second tap of the view pill go back there (the whole figure), not to the vessel.
    // A shot asked for since (a slide, a view, a catheter step) is the new home and the memory is dropped.
    let framed: { from: Shot; seq: number; view: string } | null = null;
    const g = createGestures(el as unknown as GestureTarget, {
      hand: () => cel.rig.handView,
      setHand: (v) => { cel.rig.setHand(v); clock.invalidate('hand'); },
      holdHand: () => cel.rig.holdHand(),
      centre: () => cel.rig.roomCentre(),
      fitRect: () => cel.rig.fitRect(),
      // (the sinusoid and the lobule keep their subject framed, and Anatomy never rests zoomed out past its fit (owner, 20 Nov: "spring back zoom to fit when i try to zoom out"): a pinch out stretches a little and springs back on release)
      // Zoom limits are measured on the WHOLE figure (body or Circuit map), not on the shot now up: from a close shot (a pick, a Tests shot, a Circuit box) a pinch or − reaches the whole figure and
      // no further (the least rests at its fit), and the most is 6 x its fit, never 6 x the close-up. The lobule and the sinusoid keep their own subject framed (limits on their own fit).
      kMin: () => (cel.view === 'sinusoid' || cel.view === 'lobule' ? 1 : zoomLimits(wholeHome(), 1).kMin),
      kMax: () => (cel.view === 'sinusoid' || cel.view === 'lobule' ? K_MAX : zoomLimits(wholeHome(), 1).kMax),
      home: () => wholeHome(),
      // (in a talk, Fit and the 0 key bring the hand home to the slide's own frame, never on to the whole map)
      fitToggles: () => cel.view === 'circuit' && !talkOn(),
      recentre: () => cel.view === 'sinusoid',
      orbit: () => cel.rig.orbitAngle,
      setOrbit: (rad) => { const changed = cel.rig.setOrbit(rad); if (changed) clock.invalidate('orbit'); return changed; },
      free: () => cel.rig.free,
      wide: () => cel.rig.wide,
      holdTurn: () => cel.rig.inspectOn,
      turns: () => cel.rig.inspectOn || cel.view === 'body' || cel.view === 'lobule',
      orbitPitch: () => cel.rig.pitchAngle,
      setOrbitPitch: (rad) => { const changed = cel.rig.setOrbitPitch(rad); if (changed) clock.invalidate('orbit'); return changed; },
      // a tap picks (src/ui/action/tap-select.ts): a vessel, an organ (liver with its lobe, heart, spleen) or the belly's fluid; a tap on nothing puts the selection away
      tap: (x, y, touch) => {
        if (cel.view === 'sinusoid' && sinusoidTap(x, y, talkOn())) return;   // (the explain rule: a tap on a sinusoid name, in a talk: sinusoid/explain-store.ts)
        if (talkOn()) return;
        if (cel.view === 'lobule') { const h = cel.pickLobule(x, y, raycaster.current); lobulePicked(h ? lobuleSel(h) : null, h); return; }   // (the lobule's parts, by its own rule: lobule/pick.ts)
        tapSelect(hitAt(x, y, !!touch), { picked: cel.highlight.picked, pick: (id) => sceneApi.pick(id), body: cel.view === 'body' });
      },
      // a finger's tap on a vessel or organ the tap would pick (Anatomy and Circuit, free play) picks at once; on empty space, the lobule and the sinusoid it waits out a double tap (INT-04)
      named: (x, y, touch) => !talkOn() && (cel.view === 'body' || cel.view === 'circuit') && !scenePicksHeld() && hitAt(x, y, touch) !== null,
      // a double tap or double click on a named vessel or organ frames it as a slide would (camera audit F4, free play only), as a hand's move; on nothing it is the ×2 zoom
      frame: (x, y, touch) => {
        if (talkOn() || cel.view !== 'body' || scenePicksHeld()) return false;
        const shot = structureShot(hitAt(x, y, touch));
        if (!shot) return false;
        // (framing a second vessel from a frame still goes back to the shot before the first)
        const from = framed && framed.seq === sceneApi.shotCount() && framed.view === cel.view ? framed.from : { ...cel.rig.pose.shot };
        sceneApi.goTo(shot, cel.rig.targetRoom);
        framed = { from, seq: sceneApi.shotCount(), view: cel.view };
        return true;
      },
      unframe: () => {
        const f = framed;
        framed = null;
        if (!f || f.seq !== sceneApi.shotCount() || f.view !== cel.view || talkOn()) return false;
        sceneApi.goTo(f.from, cel.rig.targetRoom);
        return true;
      },
      picked: () => useSelection.getState().sel,
      setPicked: (sel) => selectStructure(sel as Sel | null),
      // right click, and a long press that lifts without moving, open the figure's menu for what is under the pointer (ui/shell/context-menu): Open card is its first row, a click still opens the card
      context: (x, y, touch) => {
        if (scenePicksHeld()) return;   // (the shunt waiting for its target takes the pointer)
        const none = { sel: null, open: () => undefined };
        // a phone has no menu (owner, 1 Dec: "Skip menu on phone"): a long press that lifts opens the card of what is under the finger, as before the menu existed
        if (phoneDevice(useUi.getState().device)) {
          if (talkOn() || cel.view === 'sinusoid') return;
          if (cel.view === 'lobule') { const h = cel.pickLobule(x, y, raycaster.current); if (h) lobulePicked(lobuleSel(h), h); return; }
          const hit = hitAt(x, y, !!touch);
          if (hit) tapSelect(hit, { picked: cel.highlight.picked, pick: (id) => sceneApi.pick(id), body: true }, false);
          return;
        }
        if (talkOn()) return;   // (a talk's figure has no menu: nothing is picked)
        // the sinusoid view is one sinusoid: anywhere on it is the lobule's Sinusoid (its card, its fibrosis, and Back to the lobule; owner, 1 Dec "all yes")
        if (cel.view === 'sinusoid') {
          const sel: Sel = { type: 'lobule', part: 'sin' };
          openContextMenu(x, y, !!touch, { sel, open: () => { const cur = useSelection.getState().sel; if (!(cur?.type === 'lobule' && cur.part === 'sin')) selectStructure(sel); } });
          return;
        }
        if (cel.view === 'lobule') {
          const h = cel.pickLobule(x, y, raycaster.current), sel = h ? lobuleSel(h) : null;
          openContextMenu(x, y, !!touch, sel ? { sel, open: () => { const cur = useSelection.getState().sel; if (!(cur?.type === 'lobule' && cur.part === sel.part && cur.zone === sel.zone)) lobulePicked(sel, h); } } : none);
          return;
        }
        const hit = hitAt(x, y, !!touch);
        if (!hit) { openContextMenu(x, y, !!touch, none); return; }
        const sel: Sel = hit.type === 'edge' ? { type: 'edge', id: hit.id } : { type: 'organ', id: hit.id, ...(hit.lobe ? { lobe: hit.lobe } : {}) };
        openContextMenu(x, y, !!touch, { sel, open: () => tapSelect(hit, { picked: cel.highlight.picked, pick: (id) => sceneApi.pick(id), body: true }, false) });
      },
    }, {
      now: () => clock.now(), motionNow: () => clock.motionAt(),
      ask: frames.ask, cancel: frames.cancel,
      // (the controller keeps numeric handles, as its tests do; the clock's own handles are opaque, so they are kept here by number)
      timer: (fn, ms) => { const n = ++gestureTimerN; gestureTimers.set(n, clock.after(() => { gestureTimers.delete(n); fn(); }, ms)); return n; },
      clearTimer: (id) => { clock.cancel(gestureTimers.get(id)); gestureTimers.delete(id); },
      reduceMotion: () => reduced(),
      // (nothing moves the figure by hand while a dive waits for its parts (the view is already the lobule's, with its limits, on a body still standing), nor in a talk while the chase
      //  flies behind the catheter's tip (its pose follows the tip every frame) or the split orbit stands a healthy twin beside the patient (the twin does not take the hand's view))
      locked: () => cel.diveHeld || (talkOn() && (cel.rig.chasing || splitActive())),
      // (a talk holds the figure: the screen is the slide's, until V hands it to the mouse, trackpad and touch as in free play; Mohammad, 30 Dec)
      guided: () => talkOn() && !useUi.getState().figure,
      // (the split orbit's pair, in a talk: a drag turns both figures by hand, mock D, 7 Dec; twin/split.ts)
      turnPair: () => (splitTurnable() ? { begin: splitTurnBegin, move: splitTurnMove, end: splitTurnEnd } : null),
      viewport: () => cel.rig.stageSize,
    }, window as unknown as GestureTarget);
    gesturesRef.current = g;
    let lastHover = 0;
    const onHoverMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons !== 0 || talkOn() || scenePicksHeld()) { if (el.style.cursor) el.style.cursor = ''; return; }
      const now = clock.now();
      if (now - lastHover < 65) return;
      lastHover = now;
      const hit = cel.view === 'lobule' ? cel.pickLobule(e.clientX, e.clientY, raycaster.current) : cel.view === 'sinusoid' ? true : hitAt(e.clientX, e.clientY, false);
      el.style.cursor = hit ? 'pointer' : '';
    };
    el.addEventListener('pointermove', onHoverMove);
    return () => { el.removeEventListener('pointermove', onHoverMove); el.style.cursor = ''; g.dispose(); gesturesRef.current = null; };
  }, [gl]);

  // Gentle tilt (camera/tilt.ts): the pointer or the device's orientation turns the figure a few degrees, as an offset added when the camera is written (the hand's state and Fit never see it).
  // Locked (it eases to square) while a gesture runs or the view is not the body; a camera move locks it in the rig itself.
  useEffect(() => {
    const rig = cel.rig;
    // (owner, 20 Nov: no 'Tilt all around'. Every device turns and tilts within the limits in shots.ts (TURN_LIMIT, TILT_LIMIT), mouse or one-finger drag.
    //  Body and lobule turn; the Circuit's map and the flat sinusoid do not, and a talk's camera is the slide's.)
    rig.freeGate = () => (cel.view === 'body' || cel.view === 'lobule') && (!talkOn() || rig.borrowed || !!useUi.getState().figure);
    rig.wideGate = () => cel.view === 'body';
    const offFree = () => {};
    rig.tiltGate = { on: () => useSettings.getState().tilt, locked: () => !!gesturesRef.current?.active || cel.view !== 'body' || cel.circuit.t > 0, pointerLocked: () => talkOn() };
    const off = installTilt({
      rig, wake: (tag) => clock.invalidate(tag), on: () => useSettings.getState().tilt, reduced,
      onSwitch: (fn) => { let was = useSettings.getState().tilt; return useSettings.subscribe((s) => { if (s.tilt !== was) { was = s.tilt; fn(was); } }); },
      motion: () => useSettings.getState().tiltMotion,
      onMotion: (fn) => { let was = useSettings.getState().tiltMotion; return useSettings.subscribe((s) => { if (s.tiltMotion !== was) { was = s.tiltMotion; fn(was); } }); },
      refused: () => useSettings.getState().set('tiltMotion', false),
    });
    return () => { off(); offFree(); rig.tiltGate = null; rig.freeGate = null; rig.wideGate = null; };
  }, []);

  return null;
}

/**
 * `?layout` (boot/layout-only.ts): the Stage's work that needs no renderer. The scene is sized, the look and the blood and lens choices are applied, the split twin is bound, and the
 * splash is told the figure is "drawn" once the camera has its room, so the labels are placed and the cover lifts. Nothing is drawn: no canvas, no programs, no frames of the render phase.
 */
function LayoutBridge() {
  useEffect(() => {
    const fit = () => {
      const w = innerWidth, h = innerHeight;
      cel.resize(w, h); cel.setPhone(isPhone()); splitResize(w, h); splitPhone(isPhone());
      clock.invalidate('resize');
    };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, []);
  useEffect(() => { bindSplit({ scene: cel, stage: () => ({ w: cel.rig.stageSize.w, h: cel.rig.stageSize.h }), look: () => cel.currentLook, phone: isPhone }); return () => bindSplit(null); }, []);
  useEffect(() => {
    sceneApi.setBlood({});
    sceneApi.setLens(useLens.getState().lens, true);
    void sceneApi.loadHealthy();
    return lookGlide.onLook((look) => { cel.applyLook(look); splitLook(look); clock.invalidate('look'); });
  }, []);
  useEffect(() => {
    compileDone(); clock.invalidate('layout-bridge');
    return clock.on('render', () => { if (cel.rig.placed) figureDrawn(); }, 0, { name: 'figure drawn', gated: true });
  }, []);
  return null;
}

// (the stage's stacking, a CSS variable the style type calls a number)
const STAGE_Z = 'var(--z-stage)' as unknown as number;
/** The stage with no renderer (`?layout`): the same root, the split labels, and the bridge above. */
function LayoutStage() {
  wireScene();
  return <div className="stage-root" style={{ position: 'fixed', inset: 0, zIndex: STAGE_Z }}><LayoutBridge /><SplitLabels /></div>;
}

export function Stage() { return layoutOnly() ? <LayoutStage /> : <GlStage />; }

function GlStage() {
  wireScene();   // (a page that did not wire it at start: a test, a tool; once)
  useEffect(() => { clock.invalidate('stage-mounted'); }, []);
  // the pixel ratio the figure rests at (a rung of the screen's own ladder, quality.ts); the canvas is made again only when the page falls back to drawing straight to it
  const detail = useSettings((s) => s.figureDetail);
  const lite = useSettings((s) => s.lite);
  const rest = figureDpr(detail, true, false, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, lite, stagePixels());
  // (the Canvas takes the live ratio once the effect has set one: R3F sets its `dpr` again on every resize, and a ratio read at mount would undo the pixel budget of a window that grew)
  const live = useSyncExternalStore(onLiveDpr, liveDpr);
  // (the figure is drawn into the anti-aliasing pass's own multisampled target, which has its depth and stencil, and the canvas only receives the resolved picture:
  // no multisampling, depth or stencil on the canvas then, about 12 MB less on a 3x phone. `?aa=off`, the inspector page, and a page whose driver refused even the
  // pass's plain copy (`direct`, told by PostAA.onDirect: the canvas is made again) draw (or may draw) straight to the canvas and keep both buffers: post-aa.ts)
  const [direct, setDirect] = useState(false);
  useEffect(() => { cel.post.onDirect = () => setDirect(true); return () => { cel.post.onDirect = null; }; }, []);
  const mode = aaMode();
  const post = mode !== 'off' && !direct;
  const buffers = canvasBuffers(mode, INSPECT, direct);
  return (
    <div className="stage-root" style={{ position: 'fixed', inset: 0, zIndex: STAGE_Z, touchAction: 'none' }}>
      <Canvas
        key={post ? 'post' : 'direct'}
        {...CANVAS_COLOUR}
        frameloop="never"
        dpr={live > 0 ? live : rest}
        gl={{ antialias: false, alpha: false, depth: buffers.depth, stencil: buffers.stencil }}
      >
        <ClockBridge />
        <SceneBridge />
      </Canvas>
      <SplitLabels />
    </div>
  );
}
