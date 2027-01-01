// The splenic artery, drawn only while it is ligated (params.splenicRx 3): it runs from the celiac trunk over the top of the splenic vein to the spleen's hilum, pinched by a
// surgical tie near its start, whole before the tie, thinner and faint past it. On every other patient the artery stays undrawn, as it always was.
import { Group, Vector3 } from 'three';
import { tokensOfLook } from '../../ui/charts/kit/theme-tokens.js';   // lint-ok scene-imports-ui: the looks' token table
import type { Palette } from '../palette.ts';
import { inVesselPass } from '../compositor.ts';
import type { CelShared } from '../materials/cel.ts';
import { ProbePart, TubeBuf, type PartColour } from '../devices/probes/parts.ts';
import { Eased } from './follow.ts';
import { R0, TIE_U, curve, radiusAt } from './splenic-course.ts';

const N = 96, FAINT = 0.55;
const ARTERY: PartColour = (_t, look) => (tokensOfLook(look) as Record<string, string>).artery!;
/** (the thread is the labels' ink, dark on a light look and light on a dark one: in the stitches' orange it was lost on the red) */
const THREAD: PartColour = (_t, look) => (tokensOfLook(look) as Record<string, string>).text!;

export class SplenicTie {
  readonly group = new Group();
  private readonly artery: ProbePart; private readonly threads: ProbePart[] = [];
  private readonly in = new Eased(0, 0.3);
  private body = 1;
  constructor(shared: CelShared) {
    const tube = new TubeBuf(N + 1, 16);
    tube.rings.forEach((r, i) => { const u = i / N; curve.getPointAt(u, r.c); curve.getTangentAt(u, r.t); r.r = radiusAt(u); });
    tube.commit();
    this.artery = new ProbePart(tube.geometry, 'thread', shared, ARTERY, { order: 0, depthTested: true });
    this.artery.setTailFade(0.1);
    this.artery.setHole(TIE_U + 0.02, 1.2, 1 - FAINT, 0.05);
    // the tie: two turns of thread round the pinch, and its two cut ends
    const at = curve.getPointAt(TIE_U), t = curve.getTangentAt(TIE_U), n = new Vector3(-t.y, t.x, 0).normalize(), b = new Vector3().crossVectors(t, n).normalize();
    const loop = (along: number): Vector3[] => Array.from({ length: 21 }, (_, k) => {
      const a = (2 * Math.PI * k) / 20, r = R0 * 0.95;
      return at.clone().addScaledVector(t, along).addScaledVector(n, r * Math.cos(a)).addScaledVector(b, r * Math.sin(a));
    });
    const end = (side: number): Vector3[] => [0, 0.5, 1].map((k) => at.clone().addScaledVector(n, R0 * (0.9 + 2.6 * k)).addScaledVector(t, side * R0 * (0.2 + 1.9 * k * k)));
    for (const pts of [loop(-0.006), loop(0.006), end(-1), end(1)]) {
      const g = new TubeBuf(pts.length, 12);
      g.rings.forEach((r, i) => { r.c.copy(pts[i]!); r.t.subVectors(pts[Math.min(pts.length - 1, i + 1)]!, pts[Math.max(0, i - 1)]!).normalize(); r.r = 0.0034; });
      g.commit();
      this.threads.push(new ProbePart(g.geometry, 'thread', shared, THREAD, { order: 1, px: 0 }));
    }
    for (const p of this.parts) this.group.add(inVesselPass(p.group));
    this.paint();
  }
  private get parts(): ProbePart[] { return [this.artery, ...this.threads]; }
  /** How much of it shows, 0 to 1. */
  get shown(): number { return this.in.value * this.body; }
  /** Follows whether the artery is ligated; true while it comes or goes. */
  set(tied: boolean, dt: number, instant: boolean): boolean {
    const was = this.in.value, moving = this.in.to(tied ? 1 : 0, dt, instant);
    if (this.in.value !== was) this.paint();
    return moving;
  }
  private paint(): void { const a = this.shown; for (const p of this.parts) { if (a > 0) p.present(); p.setAlpha(a); } }
  applyLook(p: Palette): void { for (const o of this.parts) o.applyPalette(p); }
  setPhone(phone: boolean): void { for (const o of this.parts) o.setPhone(phone); }
  setFade(f: number): void { this.body = f; this.paint(); }
  dispose(): void { for (const o of this.parts) o.dispose(); }
}
