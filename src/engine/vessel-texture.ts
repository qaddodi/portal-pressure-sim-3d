// The display's copy of the vessel numbers as a GPU texture (the one use of three in vessel-data.ts, kept apart so the workers' graph carries none).
import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three';
import type { EngineFrame } from './hales/host/protocol.d.ts';
import { easeInOutCubic } from '../clock/tween.ts';
import { clock } from '../clock/frame.ts';
import { EDGE_COUNT, TEXTURE_WIDTH, VesselFillState, embolWidthVersion, fillVesselData } from './vessel-data.ts';
import { drawnDiameterVersion, hasDrawnDiameters } from './tract-override.ts';

/** How long what is drawn takes to travel from the old patient's numbers to the new one's (the 2D app's surface time). */
export const PATIENT_EASE_MS = 420;
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The texture the scene's materials sample; `update` is called from the clock's engine phase. It holds the display's copy, which glides from the old patient's numbers to the new one's
 *  over PATIENT_EASE_MS (a new patient's first frame is a `jump`; the model's own numbers are never blended). */
export class VesselData {
  readonly data = new Float32Array(EDGE_COUNT * 4);
  readonly texture = new DataTexture(this.data, TEXTURE_WIDTH, 1, RGBAFormat, FloatType);
  private readonly target = new Float32Array(EDGE_COUNT * 4);
  private readonly from = new Float32Array(EDGE_COUNT * 4);
  // (this renderer's own fill history: never shared with another VesselData, and cleared at a new patient)
  private readonly fill = new VesselFillState();
  private seen = -1;
  private ovSeen = 0;
  private ovOn = false;
  private last: EngineFrame | null = null;
  private had = false;
  private t0 = 0;
  private gliding = false;
  private wasMorphing = false;
  /** Whether the last `update` took a newer frame (the scene's other layers then read it too), as opposed to only stepping the glide. */
  fresh = false;
  constructor() {
    this.texture.minFilter = NearestFilter; this.texture.magFilter = NearestFilter;
    this.texture.generateMipmaps = false; this.texture.needsUpdate = true;
  }
  /** True while the drawn numbers are still travelling to the new patient's (the clock goes on asking for frames). */
  get easing(): boolean { return this.gliding; }
  /** Adopt a frame if it is newer than the one already in the texture, and step the glide. Returns whether the texture changed. */
  update(frame: EngineFrame | null, version: number, now: number = clock.motionAt()): boolean {
    this.fresh = false;
    let changed = false;
    // (a drawn diameter moved: the width is refilled from the same frame; the scene is told only when a vessel comes or goes, since its presence is the one thing that needs more than the texture)
    const ov = drawnDiameterVersion() + embolWidthVersion() * 4096, ovMoved = ov !== this.ovSeen && !!frame;
    if (frame) this.last = frame;
    if (frame && (version !== this.seen || ovMoved)) {
      const newer = version !== this.seen, on = hasDrawnDiameters();
      this.seen = version; this.ovSeen = ov; changed = true;
      if (newer || on !== this.ovOn) this.fresh = true;
      this.ovOn = on;
      if (newer && frame.jump) this.fill.reset();
      fillVesselData(frame, this.target, this.fill);
      // (a slide's change of patient lands as it ends: the vessels the blend could not carry on the way, a collateral's width among them, take their landed width in that one frame, so it is
      // glided like the change itself, never a snap: measured in node, a collateral 1.37 to 1.97 mm in one frame, tests/vessel-data-landing.test.ts)
      const landing = this.wasMorphing && !frame.morphing;
      if (newer) this.wasMorphing = !!frame.morphing;
      if (newer && (frame.jump || landing) && this.had && !reduced()) { this.from.set(this.data); this.t0 = now; this.gliding = true; }
      else if (!this.gliding) this.data.set(this.target);
      this.had = true;
    }
    if (this.gliding) {
      const k = Math.min(1, Math.max(0, (now - this.t0) / PATIENT_EASE_MS)), e = easeInOutCubic(k);
      for (let i = 0; i < this.data.length; i++) this.data[i] = this.from[i]! + (this.target[i]! - this.from[i]!) * e;
      if (k >= 1) this.gliding = false;
      changed = true;
    }
    if (changed) this.texture.needsUpdate = true;
    return changed;
  }
  dispose() { this.texture.dispose(); }
}
