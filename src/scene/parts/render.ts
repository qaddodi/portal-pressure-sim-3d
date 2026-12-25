// Drawing: the figure's passes, the shared draw for the split orbit, and tearing down.
// Part of CelScene (scene.ts): these methods are mixed into the class, so `this` is the scene. Moved from scene.ts as they were.
import { lapTimer } from '../any-moving.ts';
import { gpuMark } from '../../clock/gpu-meter.ts';
import { clock } from '../../clock/frame.ts';
import { WebGLRenderer, type PerspectiveCamera, type WebGLRenderTarget } from 'three';
import { MICRO_DPR } from '../micro3d/cel3d.ts';
import { splitRegions, confine, type Region } from '../twin/region.ts';
import { PASSES } from '../compositor.ts';
import { ORGAN_VEIL, vesselZoomK, seeZoomK, veilShare } from '../organ-veil/config.ts';
import { ORGAN_VEIL_U } from '../organ-veil/uniforms.ts';
import { mapSide } from '../organ-veil/organ-map.ts';
import { FOCUS_REVEAL_U, resetFocusReveal } from '../focus-reveal/uniforms.ts';
import { gate } from '../gate.ts';
import { drawUnresolved, dropSamples, resolveNow } from '../post-aa.ts';
import { organsOverOf } from '../organ-still.ts';
import { cullView } from '../micro3d/view-cull.ts';
import { bandStrength } from '../post-dof.ts';
import type { CelScene } from '../scene.ts';
import { scenePart } from './define.ts';
import { heldBy, sweepScene } from './sweep.ts';
import { DIVE_IN, _bA, _bB, _bE0, _bE1, _bEnds } from './shared.ts';

export const renderPart = scenePart<CelScene>()({
  /** How often the organ map was drawn and how often it was kept (?perf). */
  get organMapStats(): { drawn: number; kept: number; unkeyed: number } { return this.organMap.stats; },
  /** Until the camera has its first real shot and room only the background is drawn, so the figure's first picture is already in its place. */
  render(gl: WebGLRenderer): void {
    if (!this.rig.placed) { gl.clear(); return; }
    const lap = lapTimer(this.systemMs);   // (the render phase's laps share update()'s record, named 'render: ...': the audit's per-step table names the system that costs a frame)
    gl.setClearColor(this.clearColor());
    const dpr = gl.getPixelRatio?.() ?? 1;
    this.shared.dpr.value = dpr;
    this.blood.shared.dpr.value = dpr;   // (the vessels' line is set in CSS px and converted with it)
    this.microDpr = dpr; this.micro?.lobule.setDpr(dpr);
    this.disease.organs.setDpr(dpr);
    MICRO_DPR.value = dpr;   // (the micro parts' lines drawn in the fill are CSS px wide on every screen)
    // Two passes, as the figure paints: the organs first, then the vessels (and what is in them) over the cleared depth, so no organ's relief ever hides a vessel and a joined
    // vessel never looks cut. (The vessels keep their own depth among themselves: their tiers.)
    const cam = this.rig.camera, mask = cam.layers.mask, ac = gl.autoClear;
    // the scene's matrices once, here: the mask passes draw from the layer lists (compositor.ts), which never update them, and the bounds below read them
    this.scene.updateMatrixWorld();
    // (the Sinusoid draws only what is on screen: micro3d/view-cull.ts; whole while a dive moves it)
    if (this.micro) cullView(this.micro.sinus.group, this.sinus.diveShareNow == null ? cam : null);
    this.disease.organs.setDetail(cam, this.shared.res.value.y * dpr);   // (which level of each organ that has two this frame draws: organs/lod.ts)
    // every displaced mesh's bounding sphere for this frame, and culling off where the Circuit has the vertices on the map (bounds.ts)
    this.shared.bounds.update(cam, this.shared.res.value.y, this.circuit.t);
    const inspectEnd = this.inspectBegin();   // (the inspector's hidden layers and wireframes: null, and nothing done, on every page without the panel)
    // the figure is drawn into a texture of the canvas's size and filtered onto the canvas once (post-aa.ts), unless the pass is off or the device refused it
    // depth of field in the dive (desktop only, post-dof.ts): zero cost unless its strength is above 0; the vessels' pass then keeps the depth the first pass drew (it draws nothing once the body is gone)
    const dofShare = this.post.dof.frame(this.figureView, cam, this.rig.pose.shot.target, cam.position.distanceTo(this.livePoint), this.restNow(), DIVE_IN);
    const into = this.post.target(gl);
    const dof = dofShare > 0 && !!into?.depthTexture;
    // the sinusoid's focus band (every device): its own lumen and plates sharp, the neighbours and whatever drifts off them blurring by distance (post-dof.ts bandFrame)
    // the Anatomy <-> Lobule move: the same one blur over the whole screen, from the camera's distance alone (post-dof.ts diveBlur), in and out, held over a lobule the move only passes through;
    // the sinusoid's own focus pull has the pass when it is drawn, at the stronger of the two (parts/dive.ts focusNow)
    const fk = this.focusNow(), bandK = into ? fk.band : 0;
    this.post.dof.bandOpen = this.microReady ? this.micro!.sinus.focusOpen : 1;
    let band = bandK > 0 && this.post.dof.bandFrame(cam, _bA, _bB, _bE0, _bE1, into!.width, into!.height, bandStrength(bandK, fk.whole), _bEnds) > 0;
    if (!band && into && fk.whole > 0) band = this.post.dof.uniformFrame(into.height, fk.whole) > 0;
    if (!band) this.post.dof.bandShare = 0;
    // an organ's glow: its mask and blur are made BEFORE the figure's first pass, because its lay is a quad inside that pass (behind the vessels, at the organ's own place in the organs' order),
    // gated by the sharp mask so the organ itself is never tinted
    const og = this.pins.glowing, ogQuad = this.organGlowFx.figure;
    if (og) { this.organGlowFx.prepare(gl, cam, this.scene, dpr); ogQuad.renderOrder = this.pins.glowOrder; }
    gate(ogQuad, this.pins.glowAmount);   // (the lay quad follows the eased weight of the lit masks, as they do)
    // THE ORGAN VEIL (organ-veil/config.ts): the vessels' veil is whole at the whole-figure framing and gone at twice as close; the organs' show-through starts at 1.5 times and is
    // whole at 3. It is the organs' effect, so it goes WITH the organs, by their own fade (the dive's dissolve, the Circuit's leaving: veilShare), never by a switch on the view.
    // (Before, the view's name turned it off in the dive's first frame, on in the way out's landing frame and off at the Circuit's start: every vessel in the liver changed colour
    // at once, part of the Anatomy to Lobule flicker, Mohammad 26 Nov.) Never in the split orbit or the depth-of-field pass. Nothing is drawn while both are 0; the map is half size.
    {
      const u = ORGAN_VEIL_U, [vk, sk] = this.veilNow(dof);
      const tw = into ? into.width : gl.getDrawingBufferSize(this.veilSize).x, th = into ? into.height : this.veilSize.y;
      u.ovlP.value.set(0, ORGAN_VEIL.gapFrom, ORGAN_VEIL.gapTo, 0); u.seeP.value.set(0, ORGAN_VEIL.seeMax, 1 / tw, 1 / th);   // (off while the map itself is drawn)
      // THE FOCUS REVEAL (focus-reveal/config.ts): set before the map, so the map's liver fades where the figure's does and the vessels' veil eases off over the focus with it. It goes with the organs
      // (their own fade) and, as the veil, never in the split orbit or the depth-of-field pass.
      const fr = this.focusReveal;
      fr.write(cam, tw, th, !this.split && !dof ? veilShare(this.fadeNow, this.lastFade) : 0);
      this.disease.organs.writeStreamWindow(cam, tw, th, !this.split && !dof ? 1 : 0);   // (the stream inside the stomach is seen through its wall: organs/layer.ts)
      this.disease.organs.setFocusReveal(FOCUS_REVEAL_U.frvP.value.x > 0 && fr.active ? fr.active.id : null);
      if (vk > 0 || sk > 0) {
        fr.drawingInto(mapSide(tw), mapSide(th));   // (the map's size: organ-map.ts ensure)
        this.organMap.render(gl, cam, this.scene, tw, th, { veil: vk > 0, see: sk > 0 });
        fr.drawingInto(tw, th);
        u.ovlP.value.x = vk * ORGAN_VEIL.vesselMax; u.seeP.value.x = sk;
        u.ovlC.value.set(cam.near, cam.far, 1 / tw, 1 / th);
      }
    }
    lap('render: organ veil map');
    gpuMark('organ veil map');   // (?perf only: a fence after each pass says which one the chip spends its time in, clock/gpu-meter.ts)
    if (into) gl.setRenderTarget(into);
    const sp = into ? this.split : null;   // (the split orbit: the twin is drawn into its region of this target first, then this scene's passes are confined to theirs)
    if (sp && into) {
      const r = splitRegions(into.width, into.height, sp.at);
      sp.drawTwin(gl, into, r.twin, dpr); gl.setClearColor(this.clearColor());
      confine(into, r.main); gl.setRenderTarget(into);   // (a target's scissor is taken when it is set)
    }
    cam.layers.set(PASSES.organs.layer);
    lap('render: setup (dof, band, blur frame)');
    // (pass 1 is never read before pass 2 draws over it: no resolve after it, post-aa.ts drawUnresolved; with only the flow marks moving it is not drawn again, organ-still.ts)
    const plain = !sp && !dof && !band && !og && !inspectEnd;
    if (plain && this.figureView === 'body') this.organStill.see(this.scene, cam, [this.clearColor().getHex(), this.organMap.stats.drawn], this.disease.overMeshes());
    const rest = plain && this.organsStill();
    const over = rest ? organsOverOf(gl, into, cam, this.scene, this.disease.overMeshes()) : null;   // (the weeping and the pool's front: drawn over the kept organs)
    this.organStill.draw(gl, into, rest && over !== false, (out) => this.organKey(cam, out), () => gl.render(this.scene, cam), over || null);
    lap('render: pass 1, layer 0 (organs; the lobule and the sinusoid are drawn here too)');
    gpuMark('organs pass');
    gl.autoClear = false;
    if (!dof) { gl.clearDepth(); gl.clearStencil(); }   // (the stencil goes with the depth; every bit has one owner whichever way, scene/compositor.ts)
    cam.layers.set(PASSES.vessels.layer);
    // THE GLOW AND THE BLUR GO OVER THE RESOLVED PICTURE (Mohammad's pick 1A, 10 Dec 2026, re-audit B8): the canvas's copy lays them (post-aa.ts COMPOSITE_FS), so neither blends into the
    // 4x samples and the iPhone's tile GPU never loads them back for it. The same picture within 8-bit rounding (a blend is a straight mix, the resolve an average). Where the copy cannot take
    // them (FXAA, which must see them, or a refused composite) they are drawn into the target as before. With both on the glow is laid into the target first, because the blur is made from
    // the picture with the glow in it (its order before); the blur still goes over in the copy.
    const glowNext = this.highlight.glowing, blurNext = !!into && (dof || band), fold = !!into && this.post.folds;
    const glowInto = glowNext && (!fold || blurNext);
    // (nor pass 2 when the glow lays into it next: the lay reads its own textures, never this target's)
    // (the split orbit: every pass of both figures is drawn without a resolve, and ONE resolve of the whole target follows once the scissor is lifted. A blit takes the scissor with it, so the
    //  resolve each pass made covered only its own half; the twin's two and this scene's two are now one, over both halves. The glow's lay resolves the whole target itself, when it is on.)
    const lateResolve = !!sp && !glowInto;
    if (glowInto || lateResolve) drawUnresolved(into, () => gl.render(this.scene, cam));
    else { gl.render(this.scene, cam); if (!(blurNext && !fold)) dropSamples(gl, into); }   // (that was the frame's last draw into the samples, unless the blur is laid into them next)
    lap('render: pass 2, vessel layer');
    gpuMark('vessels pass');
    if (sp && into) { confine(into, null); gl.setRenderTarget(into); if (lateResolve) resolveNow(gl, into, cam); }
    // (the picked vessel's glow: its mask, blurred, over the figure outside it)
    if (glowInto) this.glowFx.run(gl, into, cam, this.scene, dpr);
    else if (glowNext) this.glowFx.prepare(gl, cam, this.scene, dpr);
    if (into) {
      const blurred = blurNext ? (fold ? this.post.dof.blur(gl, into) : (this.post.dof.run(gl, into), null)) : null;
      gl.setRenderTarget(null);
      this.post.resolve(gl, fold ? { glow: glowNext && !glowInto ? this.glowFx.folded : null, dof: blurred } : undefined);
    }
    lap('render: glow, blur, resolve');
    gl.autoClear = ac;
    cam.layers.mask = mask;
    inspectEnd?.();
  },
  /** Whether the kept organs stand: the body, with the organ pass reading the same as a frame ago whoever asked (organ-still.ts see), */
  /** or asked by the scene's own motion alone with only what is drawn over them moving. */
  organsStill(): boolean {
    return this.figureView === 'body' && !this.inDive()
      && (this.organStill.unchanged || clock.figureSceneOnly && this.movingSystems.every((id) => (this.systems ??= this.makeSystems()).find((s) => s.id === id)?.sparesOrgans()));
  },
  /** What the organ pass's picture depends on beside the scene's own state, into `out` (KEY_LEN numbers): the camera, the ground, the organ map it samples. */
  organKey(cam: PerspectiveCamera, out: Float64Array): void {
    out.set(cam.matrixWorld.elements, 0); out.set(cam.projectionMatrix.elements, 16);
    out[32] = this.clearColor().getHex(); out[33] = this.organMap.stats.drawn;
  },
  /** The organ veil's two strengths now, each 0..1 of its maximum: the vessels' veil and the organs' show-through (render reads them; tests/dive-nothing-switches.test.ts steps them). */
  veilNow(dof = false): [number, number] {
    const share = ORGAN_VEIL.on && !this.split && !dof ? veilShare(this.fadeNow, this.lastFade) : 0, z = this.rig.zoomOverWhole;
    return share > 0 ? [vesselZoomK(z) * share, seeZoomK(z) * share] : [0, 0];
  },
  /** A twin's picture drawn into the render target the page's scene shares, confined to `region` (docs/approved/split-orbit.md): the organs,
   *  then the vessels over cleared depth; no glow, no blur, no resolve (the page's scene does those once). */
  drawShared(gl: WebGLRenderer, into: WebGLRenderTarget, region: Region, dpr: number): void {
    if (!this.rig.placed) return;
    this.shared.dpr.value = dpr; this.blood.shared.dpr.value = dpr; this.disease.organs.setDpr(dpr); MICRO_DPR.value = dpr;
    const cam = this.rig.camera, mask = cam.layers.mask, ac = gl.autoClear;
    this.scene.updateMatrixWorld();
    this.disease.organs.setDetail(cam, this.shared.res.value.y * dpr);
    this.shared.bounds.update(cam, this.shared.res.value.y, this.circuit.t);
    gl.setClearColor(this.clearColor());
    confine(into, region); gl.setRenderTarget(into);
    // (neither pass resolves: the page's scene draws into this target next and resolves the whole of it once, render() above; a resolve here would cover only this region, under its scissor)
    gl.autoClear = true; cam.layers.set(PASSES.organs.layer);
    drawUnresolved(into, () => gl.render(this.scene, cam));
    gl.autoClear = false; gl.clearDepth(); gl.clearStencil();
    cam.layers.set(PASSES.vessels.layer);
    drawUnresolved(into, () => gl.render(this.scene, cam));
    gl.autoClear = ac; cam.layers.mask = mask;
    confine(into, null); gl.setRenderTarget(into);
  },
  dispose(): void {
    // (what the graph holds is read first: a part's own dispose may take its meshes off it, parts/sweep.ts)
    const held = heldBy(this.uploadRoots);
    this.disposed = true; for (const e of this.eases) e.dispose();
    // (a scene let go part-built, the split orbit's twin when its slide is left while it is still being made in slices, 9 Dec: the parts the build had not reached are not there to let go;
    //  nothing of it has been drawn, so there is nothing on the GPU to free)
    this.building = null;
    this.unJoins();
    for (const k of [...this.inspectMarks.keys()]) this.putInspectMarks(k, null);
    this.sutures?.dispose();
    this.skins?.dispose();
    this.circuitSkins?.dispose();
    this.micro?.sinus.dispose(); this.micro?.lobule.dispose();
    this.lens.dispose();
    (this.disease as typeof this.disease | undefined)?.dispose();
    this.blood.streams.texture.dispose();
    this.blood.chain.texture.dispose();
    for (const o of this.objects) o.dispose();
    (this.procs as typeof this.procs | undefined)?.dispose(); (this.probes as typeof this.probes | undefined)?.dispose();
    this.organStill.dispose(); this.organMap.dispose(); resetFocusReveal();   // (the veil's uniforms: only the scene whose map they read resets them, organ-map.ts dispose)
    (this.tubes as typeof this.tubes | undefined)?.dispose(); (this.resistors as typeof this.resistors | undefined)?.dispose(); this.post.dispose(); this.glowFx.dispose(); this.organGlowFx.dispose();
    // (what no part's own list named: parts/sweep.ts)
    sweepScene(this, held);
  },
});
export type RenderPart = typeof renderPart;
