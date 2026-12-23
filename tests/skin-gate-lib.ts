// The skin GATE's raster (tests/skin-gate.test.ts): the real junction skins, as built for the body at rest, drawn in node by the fragment stage's own outline rule (skin/shaders.ts skinPx, skinArmPx, skinSmin, skinSdPx: the JS twin below) on the
// camera the app really has on a given screen (the rig, at that size). Each pixel of each skin's front faces is the lumen (the outline's distance under -0.5 px), the line (up to the band's edge) or dropped (past it), so "every joint is good" is a number
// per skin and per screen, not an eyeball on a phone. Nothing is drawn by a GPU: no pictures, no headless browser.
import { fineOf } from '../src/scene/vessels/skin/fine-axis.ts';
import { Group, Matrix4, Vector4 } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { CEL_STYLE } from '../src/scene/cel-style.ts';
import { inkTaper } from '../src/scene/vessels/cel-ink.ts';
import { setSmoothJoins } from '../src/scene/vessels/join-mode.ts';
import { SkinSet } from '../src/scene/vessels/skin/skin-set.ts';
import { skinKOf } from '../src/scene/vessels/skin/sdf.ts';
import { SKIN_HOLD_FREE_FROM_K, SKIN_HOLD_FREE_TO_K, SKIN_HOLD_FROM_K, SKIN_HOLD_GROW_TO_K, SKIN_HOLD_TO_K } from '../src/scene/vessels/skin/shaders.ts';
import type { ArmAxis } from '../src/scene/vessels/skin/skin-object.ts';
import { skinArmNearestSeg, skinArmTwinSd, skinNormalTwin, type TwinArm } from '../src/scene/vessels/skin/exact-normal.ts';
import { SKIN_ARM_ABSENT } from '../src/scene/vessels/skin/shaders.ts';
import type { SkinMesh } from '../src/scene/vessels/skin/types.ts';
import { exactSkins } from './skins-exact.ts';

export interface GateSkin { node: string; mesh: SkinMesh; axes: readonly ArmAxis[] }
export interface GateStat { node: string; pixels: number; lumen: number; line: number; dropped: number; /** pixels the depth rule changes between lumen, line and dropped: the ones it changes the colour of */ recoloured: number }

/** The body's skins at rest, as the scene builds them (the baked file under node), and the scene whose camera draws them. */
export function gateSkins(): { scene: CelScene; skins: GateSkin[]; /** the parts of a node's skin (plain.ts partOf: the permanent arms and one set of the growing arms), by key */ partsOf(node: string): { key: string; skin: GateSkin; keep: readonly number[] }[]; set: SkinSet; plain(node: string): GateSkin | undefined; done(): void } {
  setSmoothJoins(true);
  const scene = new CelScene(), draws: GateSkin[] = [], parent = new Group();
  const set = new SkinSet({
    vessel: (id) => scene.vesselObject(id), stateOf: () => undefined,
    make: (mesh, axes) => { const d = { node: mesh.junction.node, mesh, axes, object: new Group(), setArm() {}, setArc() {}, setPres() {}, setArmCopy() {}, setTransparent() {}, dispose() {} }; draws.push(d); return d; },
    add: (o) => parent.add(o), remove: (o) => parent.remove(o), warn: () => {},
    baked: exactSkins,
  });
  set.build(2);
  const live = new Set<unknown>(set.liveDraws());
  const byDraw = new Map<unknown, GateSkin>(draws.map((d) => [d, d]));
  return { scene, set, plain: (node) => { const d = set.plainDrawOf(node); return d ? byDraw.get(d) : undefined; }, skins: draws.filter((d) => live.has(d)), partsOf: (node) => [...set.partsOf(node)].map(([key, p]) => ({ key, skin: byDraw.get(p.draw)!, keep: p.keep })), done: () => (scene as unknown as { dispose?(): void }).dispose?.() };
}

/** An arm's exact 3D distance (skin/exact-normal.ts skinArmSd3): from the point to the arm's capsule over its sampled axis, less the radius at the nearest. */
export function sd3(arm: ArmAxis, p: readonly number[], swell = 1): number {
  const ax = fineOf(arm);
  let best = Infinity, r = 0;
  for (let s = 0; s < ax.pts.length - 1; s++) {
    const a = ax.pts[s]!, b = ax.pts[s + 1]!, ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [p[0]! - a[0], p[1]! - a[1], p[2]! - a[2]];
    const bb = ab[0]! * ab[0]! + ab[1]! * ab[1]! + ab[2]! * ab[2]!, t = bb > 0 ? Math.min(1, Math.max(0, (q[0]! * ab[0]! + q[1]! * ab[1]! + q[2]! * ab[2]!) / bb)) : 0;
    const d = Math.hypot(q[0]! - t * ab[0]!, q[1]! - t * ab[1]!, q[2]! - t * ab[2]!);
    if (d < best) { best = d; r = ax.radii[s]! + (ax.radii[s + 1]! - ax.radii[s]!) * t; }
  }
  return best - r * swell;
}

const U = 300;   // the figure's units in a scene unit (shaders.ts SKIN_FIGURE_UNITS)
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const smin = (a: number, b: number, k: number): number => { const h = Math.min(1, Math.max(0, 0.5 + 0.5 * (b - a) / Math.max(k, 1e-4))); return b + (a - b) * h - k * h * (1 - h); };

export interface RasterOpts {
  /** the outline without the depth hold-out (the reference) */
  ignoreDepth?: boolean;
  /** the hold-out as it was until 22 Nov: the pixel's depth against the axis' depth at the arm's nearest SCREEN point (the gate's proof that a turned figure had holes) */
  screenDepth?: boolean;
  /** the figure turned as a hand's orbit turns it (radians) */
  view?: { yaw: number; pitch?: number };
  /** one ramp for every pixel, in shares of the blend width; left out, the shipped one (3 to 6 away from a seam, shaders.ts skinArmHeld). The bite test asks for 0.25 to 1, the rule until 22 Nov */
  ramp?: readonly [number, number];
}
/** The skins on a screen `w` x `h` CSS px drawn at pixel ratio `dpr`: the camera the rig frames at that size (turned by `opts.view`), the line the vertex stage builds, the outline the fragment stage judges. */
export function rasterSkins(scene: CelScene, skins: readonly GateSkin[], w: number, h: number, dpr: number, opts: RasterOpts = {}): GateStat[] {
  const { ignoreDepth = false, screenDepth = false, view, ramp } = opts;
  const rig = scene.rig; rig.resize(w, h); rig.update(1000 + w);
  // (the figure turned, as a hand's orbit turns it: the same camera, swung round the target by `view` radians; the inspector's turn is the rig's public way to it, and a few big steps let its ease settle)
  rig.setInspect(true); rig.inspectTo(view?.yaw ?? 0, view?.pitch ?? 0);
  for (let i = 1; i <= 40; i++) rig.update(1000 + w + i * 1000);
  const cam = rig.camera; cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const PV = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const projY = cam.projectionMatrix.elements[5]!;
  const wpc = (cw: number, scale = 1): number => (cw * 2) / (h * projY) * scale;
  const clip = (p: ArrayLike<number>): Vector4 => new Vector4(p[0], p[1], p[2], 1).applyMatrix4(PV);
  const px = (p: ArrayLike<number>, R: number): number[] => { const q = clip(p); return [(q.x / q.w * 0.5 + 0.5) * w * dpr, (q.y / q.w * 0.5 + 0.5) * h * dpr, R / wpc(q.w) * dpr, q.w]; };
  const W2 = w * dpr, H2 = h * dpr, out: GateStat[] = [];
  for (const { node, mesh, axes } of skins) {
    const n = axes.length, mates = axes.map((a) => a.mate ?? -1), kM = skinKOf(mesh.junction.arms);
    const ap = axes.map(fineOf).map((ax) => ax.pts.map((p, i) => px(p, ax.radii[i]!)));
    // (the shipped ramp eases from the free skin's to the seam's by the pixel's seam weight: set per pixel below, as main sets skinHoldSeam and skinHoldSeamTo)
    let seamAt = 1, seamTo = SKIN_HOLD_TO_K;
    const rampAt = (): readonly [number, number] => ramp ?? [SKIN_HOLD_FREE_FROM_K + (SKIN_HOLD_FROM_K - SKIN_HOLD_FREE_FROM_K) * seamAt, SKIN_HOLD_FREE_TO_K + (seamTo - SKIN_HOLD_FREE_TO_K) * seamAt];
    // skinArmPx
    const armPx = (fx: number, fy: number, a: number, fragW: number, kPx: number, inkPx: number, fragP?: readonly number[], sub = 0): number => {
      const P = ap[a]!;
      const segs = P.slice(1).map((q, i) => [P[i]!, q]).map(([p, q]) => {
        const abx = q![0]! - p![0]!, aby = q![1]! - p![1]!, t = Math.min(1, Math.max(0, ((fx - p![0]!) * abx + (fy - p![1]!) * aby) / Math.max(abx * abx + aby * aby, 1e-6)));
        return { d: Math.hypot(fx - p![0]! - abx * t, fy - p![1]! - aby * t) - (p![2]! + t * (q![2]! - p![2]!)), w: p![3]! + t * (q![3]! - p![3]!), r: p![2]! + t * (q![2]! - p![2]!) };
      });
      const best = segs.reduce((m, x) => (x.d < m.d ? x : m));
      if (fragW < 0) return best.d;
      // (the shader's hold-out, skin/shaders.ts skinArmPx: how far the pixel's own place in the figure lies from the arm's capsule, in 3D, in px at the pixel's depth; `screenDepth` is the rule before 22 Nov)
      const gap = screenDepth ? Math.abs(fragW - best.w) / Math.max(wpc(best.w), 1e-9) * dpr - best.r - inkPx : sd3(axes[a]!, fragP!) / Math.max(wpc(fragW), 1e-9) * dpr;
      return best.d + (smooth(rampAt()[0] * kPx, rampAt()[1] * kPx, gap) - sub) * (2 * kPx + Math.max(-best.d, 0));   // (held out of reach: past the arm's own wall, shaders.ts skinSdPx)
    };
    // (the shader's skinArmHeld: the hold-out's share, 0 to 1; the outline takes it relative to the least-held arm, skin/shaders.ts skinSdPx)
    const armHeld = (a: number, fragW: number, kPx: number, fragP: readonly number[]): number => smooth(rampAt()[0] * kPx, rampAt()[1] * kPx, sd3(axes[a]!, fragP, 1) / Math.max(wpc(fragW), 1e-9) * dpr);
    const sdPx = (fx: number, fy: number, fragW: number, kPx: number, inkPx: number, fragP?: readonly number[], seam?: { pin: number }): number => {
      const sub = fragW >= 0 && !screenDepth ? Math.min(...axes.map((_, i) => armHeld(i, fragW, kPx, fragP!))) : 0;
      const d = axes.map((_, i) => armPx(fx, fy, i, fragW, kPx, inkPx, fragP, sub));
      let o = 0, first = true;
      for (let i = 0; i < n; i++) {
        const m = mates[i]!;
        if (m > -0.5 && m < i - 0.5) continue;
        let di = d[i]!; if (m > i + 0.5) di = Math.min(di, d[m]!);
        o = first ? di : smin(o, di, kPx); first = false;
      }
      // (on a seam ring the outline is the arms' plain minimum, the tubes' own, shaders.ts skinSeamPin)
      if (seam && seam.pin > 0) o += (Math.min(...d) - o) * seam.pin;
      return o;
    };
    // the vertex stage: the surface stands the line (CSS px of it from the lumen's radius at the axis' depth) out of the rest shape
    const nv = mesh.position.length / 3, sx = new Float64Array(nv), sy = new Float64Array(nv), sw = new Float64Array(nv), ink = new Float64Array(nv);
    for (let v = 0; v < nv; v++) {
      const cc = clip([mesh.cen[v * 3]!, mesh.cen[v * 3 + 1]!, mesh.cen[v * 3 + 2]!]), wp = wpc(cc.w, U), rCss = mesh.restR[v]! * U / wp;
      const inkPx = Math.min(CEL_STYLE.LINE_MAX, Math.max(CEL_STYLE.LINE_MIN, CEL_STYLE.LINE_R * rCss)) * inkTaper(rCss), inkW = inkPx * wp / U;
      const q = clip([0, 1, 2].map((k) => mesh.position[v * 3 + k]! + mesh.normal[v * 3 + k]! * inkW));
      sx[v] = (q.x / q.w * 0.5 + 0.5) * W2; sy[v] = (q.y / q.w * 0.5 + 0.5) * H2; sw[v] = q.w; ink[v] = inkPx * dpr;
    }
    const st: GateStat = { node, pixels: 0, lumen: 0, line: 0, dropped: 0, recoloured: 0 };
    const idx = mesh.index;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t]!, b = idx[t + 1]!, c = idx[t + 2]!;
      const den = (sy[b]! - sy[c]!) * (sx[a]! - sx[c]!) + (sx[c]! - sx[b]!) * (sy[a]! - sy[c]!);
      if (Math.abs(den) < 1e-9 || den < 0) continue;   // (front faces only, as the shader drops the rest)
      const x0 = Math.max(0, Math.floor(Math.min(sx[a]!, sx[b]!, sx[c]!))), x1 = Math.min(W2 - 1, Math.ceil(Math.max(sx[a]!, sx[b]!, sx[c]!)));
      const y0 = Math.max(0, Math.floor(Math.min(sy[a]!, sy[b]!, sy[c]!))), y1 = Math.min(H2 - 1, Math.ceil(Math.max(sy[a]!, sy[b]!, sy[c]!)));
      const q = clip([mesh.cen[a * 3]!, mesh.cen[a * 3 + 1]!, mesh.cen[a * 3 + 2]!]), kPx = kM / wpc(q.w) * dpr;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const fx = x + 0.5, fy = y + 0.5;
        const l0 = ((sy[b]! - sy[c]!) * (fx - sx[c]!) + (sx[c]! - sx[b]!) * (fy - sy[c]!)) / den, l1 = ((sy[c]! - sy[a]!) * (fx - sx[c]!) + (sx[a]! - sx[c]!) * (fy - sy[c]!)) / den, l2 = 1 - l0 - l1;
        if (l0 < 0 || l1 < 0 || l2 < 0) continue;
        const fragW = 1 / (l0 / sw[a]! + l1 / sw[b]! + l2 / sw[c]!), inkDev = (l0 * ink[a]! / sw[a]! + l1 * ink[b]! / sw[b]! + l2 * ink[c]! / sw[c]!) * fragW;
        // (the pixel's place in the figure: the vertices' lumen positions, interpolated perspective-correct, as the varying vPos is)
        const fragP = [0, 1, 2].map((k) => (l0 * mesh.position[a * 3 + k]! / sw[a]! + l1 * mesh.position[b * 3 + k]! / sw[b]! + l2 * mesh.position[c * 3 + k]! / sw[c]!) * fragW);
        const wOf = (v: number, i: number): number => (i < 4 ? mesh.weight[4 * v + i]! : mesh.weight2[2 * v + i - 4]!);
        let seamW = 0, top = 0; for (let i = 0; i < n; i++) { const wi = (l0 * wOf(a, i) / sw[a]! + l1 * wOf(b, i) / sw[b]! + l2 * wOf(c, i) / sw[c]!) * fragW; if (wi > seamW) { seamW = wi; top = i; } }
        seamAt = smooth(0.75, 0.97, seamW); seamTo = mesh.junction.arms[top]!.grow ? SKIN_HOLD_GROW_TO_K : SKIN_HOLD_TO_K;
        const seam = { pin: smooth(0.97, 1, seamW) };
        const sd = sdPx(fx, fy, ignoreDepth ? -1 : fragW, kPx, inkDev, fragP, seam);
        st.pixels++;
        const colour = (d: number): 'dropped' | 'line' | 'lumen' => (d > inkDev + 0.5 ? 'dropped' : d > -0.5 ? 'line' : 'lumen'), drawn = colour(sd);
        if (!ignoreDepth && drawn !== colour(sdPx(fx, fy, -1, kPx, inkDev, undefined, seam))) st.recoloured++;
        st[drawn]++;
      }
    }
    out.push(st);
  }
  return out;
}

export interface JumpStat { node: string; /** the worst jump of the shade normal, degrees, across the surface where one segment of an arm's axis hands over to the next */ nDeg: number; /** the worst jump of n.L (the light the shade is built from: the world light, shaped by the arms' axes) across the same */ ndl: number; seg: number; /** the same across the tie of the two halves of a run through the node */ mateDeg: number; mateNdl: number; mates: number }
const dot3 = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const unit3 = (v: number[]): number[] => { const l = Math.hypot(v[0]!, v[1]!, v[2]!) || 1; return [v[0]! / l, v[1]! / l, v[2]! / l]; };
const cross3 = (a: readonly number[], b: readonly number[]): number[] => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
/** THE SHADE'S CONTINUITY (Mohammad, 2 Dec: the faint lengthwise dotted line on the right portal vein; the cel shade is a hard threshold of n.L, so every step of the normal or of the light steps its terminator). Every skin, the shade's own normal
 *  (skinNormalTwin: the union of ALL its arms, the shipped smoothing or, with `blend` false, the nearest segment alone as it was) is compared across the two surfaces where it could step without the geometry doing so: (1) the plane where one segment of an
 *  arm's axis becomes the nearest, at each of the arm's two inner joints, round the wall (32 angles, two radii); (2) the surface where the two halves of a run through the node tie. Each is found by bisection to machine precision, so the jump is the
 *  function's own, not a sample's slope. `nDeg` and `ndl` are the worst over (1), `mateDeg` and `mateNdl` over (2). */
export function shadeJumps(skins: readonly GateSkin[], blend: boolean): JumpStat[] {
  const out: JumpStat[] = [];
  for (const { node, mesh, axes } of skins) {
    const k = skinKOf(mesh.junction.arms), T: TwinArm[] = axes.map((a) => ({ pts: fineOf(a).pts.flat(), r: fineOf(a).radii, mate: a.mate }));
    const at = (P: number[]): { n: number[]; L: number[] } => { const L = [0, 0, 0], n = skinNormalTwin(T, k, P[0]!, P[1]!, P[2]!, SKIN_ARM_ABSENT, [0, 0, 1], undefined, blend, L); return { n, L }; };
    const jump = (A: number[], B: number[]): { deg: number; ndl: number } => {
      const a = at(A), b = at(B);
      return { deg: Math.acos(Math.max(-1, Math.min(1, dot3(a.n, b.n)))) * 180 / Math.PI, ndl: Math.abs(dot3(a.n, a.L) - dot3(b.n, b.L)) };
    };
    const st: JumpStat = { node, nDeg: 0, ndl: 0, seg: 0, mateDeg: 0, mateNdl: 0, mates: 0 };
    axes.forEach((ax, ai) => {
      const { pts: fp, radii } = fineOf(ax), pts = fp.flat(), arm = T[ai]!;
      for (let j = 1; j < fp.length - 1; j++) {
        const J = [pts[3 * j]!, pts[3 * j + 1]!, pts[3 * j + 2]!];
        const ta = unit3([J[0]! - pts[3 * j - 3]!, J[1]! - pts[3 * j - 2]!, J[2]! - pts[3 * j - 1]!]), tb = unit3([pts[3 * j + 3]! - J[0]!, pts[3 * j + 4]! - J[1]!, pts[3 * j + 5]! - J[2]!]);
        const m = unit3([ta[0]! + tb[0]!, ta[1]! + tb[1]!, ta[2]! + tb[2]!]), u = unit3(cross3(m, Math.abs(m[0]!) < 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross3(m, u), r = radii[j]!;
        for (const rr of [0.9, 1]) for (let q = 0; q < 32; q++) {
          const ph = (q / 32) * 2 * Math.PI, dir = [0, 1, 2].map((d) => Math.cos(ph) * u[d]! + Math.sin(ph) * v[d]!);
          const P = (s: number): number[] => [0, 1, 2].map((d) => J[d]! + dir[d]! * r * rr + m[d]! * s);
          let lo = -0.5 * r, hi = 0.5 * r;
          const seg = (s: number): number => { const p = P(s); return skinArmNearestSeg(arm, p[0]!, p[1]!, p[2]!); };
          if (seg(lo) === seg(hi)) continue;
          const sLo = seg(lo);
          for (let it = 0; it < 60; it++) { const mid = (lo + hi) / 2; if (seg(mid) === sLo) lo = mid; else hi = mid; }
          const jp = jump(P(lo), P(hi));
          st.seg++; st.nDeg = Math.max(st.nDeg, jp.deg); st.ndl = Math.max(st.ndl, jp.ndl);
        }
      }
      const mt = ax.mate ?? -1;
      if (mt > ai) {
        // the run's halves: along lines from one arm's axis points to the other's (and a little off them), where the signed distances cross
        const B = T[mt]!, pb = B.pts as ArrayLike<number>;
        for (let j = 0; j < fp.length; j++) for (const off of [0, 0.5, 1]) {
          const A0 = [pts[3 * j]!, pts[3 * j + 1]!, pts[3 * j + 2]!], B0 = [pb[3 * j]!, pb[3 * j + 1]!, pb[3 * j + 2]!];
          const P = (s: number): number[] => [0, 1, 2].map((d) => A0[d]! + (B0[d]! - A0[d]!) * s + off * radii[j]! * (d === 1 ? 1 : 0));
          const f = (s: number): number => { const p = P(s); return skinArmTwinSd(arm, p[0]!, p[1]!, p[2]!) - skinArmTwinSd(B, p[0]!, p[1]!, p[2]!); };
          let prev = f(0), ps = 0;
          for (let i = 1; i <= 64; i++) {
            const s = i / 64, cur = f(s);
            if (prev !== 0 && cur !== 0 && (prev < 0) !== (cur < 0)) {
              let lo = ps, hi = s; const sl = prev < 0;
              for (let it = 0; it < 60; it++) { const mid = (lo + hi) / 2; if ((f(mid) < 0) === sl) lo = mid; else hi = mid; }
              const jp = jump(P(lo), P(hi));
              st.mates++; st.mateDeg = Math.max(st.mateDeg, jp.deg); st.mateNdl = Math.max(st.mateNdl, jp.ndl);
            }
            prev = cur; ps = s;
          }
        }
      }
    });
    out.push(st);
  }
  return out;
}
