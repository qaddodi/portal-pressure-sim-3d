import { CEL_LIGHT_UNIT, tubeLightFor } from '../../cel-glsl.ts';
// THE SKIN'S SHADING NORMAL, EXACT PER PIXEL (Mohammad, 20 Nov: "ragged torn edge" where the hepatic veins meet the cava, a dark polygon with straight sides in the cel shade, the pale pinch at the PV fork). The cel shade is a HARD
// threshold of n.L and the lens lanes and the chevrons read the normal's across: all of them are contours of the normal. The skin handed the fragment stage its vertices' normals, INTERPOLATED over a triangle. A triangle spans
// the fillet where two arms meet, where the true normal turns 30 to 60 degrees in a few pixels, so the interpolated one is wrong by up to 56 degrees (p99 18 to 35 on every skin; tests/skin-exact-normal.test.ts measures it)
// and every contour of it is a polygon with corners at the triangles. ROOT CAUSE: a function with a crease in it (the smooth union's gradient) was sampled at the vertices and lerped. So the pixel takes the gradient of the
// smooth union itself, the very function the vertices' normals were sampled from (sdf.ts sdUnionGrad: the chain rule through the pairwise smooth-min), from the arms' four axis points and radii it already holds: on a seam ring
// one arm is all there is and it is that arm's own tube normal, in a crease it is the crease. Pure arithmetic on uniforms and the pixel's rest position: no derivative, no texture, no branch on a pixel's neighbour.
/** The blend width the SHADE reads the union at, in skin k's. At a crotch the gradient turns 50 to 140 degrees in a few pixels: a hard band is a dark line (once hidden by easing toward
 *  the neighbour): the mesh used to do that by easing a sharp vertex's normal toward its neighbours', which depends on how the triangles happen to lie. The same softening as a property of the SURFACE: the gradient of the union blended 1.5 times wider. Measured
 *  against those eased vertex normals over every skin: 8 degrees at p90, 16 at p99 (tests/skin-exact-normal.test.ts), from 3 degrees p50 at 2x and 7 at 3x. The outline and the weights keep k. */
// 1, the surface's own blend (it was 1.5) (Mohammad, 24 Nov, iPhone: the portal fork read as a blob, dark patches at the crotch, heavy hepatic vein mouths). ROOT CAUSE: the shade read the
// gradient of a union 1.5 times wider than the surface drawn, so across every fillet the normal was a rounder shape's than the pixel stood on: up to 27 degrees off the surface at IVCS and 12 at PVH, tilted into the crotch, and n.L up to 0.2
// darker than the surface itself has at 17 to 60 vertices of every placed skin (tests/skin-weld-shade.test.ts). The shade is now the drawn surface's, and the screen floor below still softens a ridge narrower than two pixels.
export const SKIN_SHADE_K = 1;
/** The SHADE's blend width never drops under this many CSS pixels. A ridge between two arms whose blend (k, a few thousandths of a scene unit) is narrower than a pixel is drawn as a one-pixel line of the crotch's own normal: the dark line the exact
 *  normal was made to end, back at a small scale (a phone's fit of the whole figure, where a scene unit is few pixels). The shade reads the union at this width or its 1.5 times k, whichever is wider: at a laptop's default zoom k is already wider and nothing changes.
 *  The outline and the weights keep k (the surface does not move). */
export const SKIN_SHADE_FLOOR_PX = 2;
/** The width the shade reads the union at: `k` softened SKIN_SHADE_K times, and no narrower than SKIN_SHADE_FLOOR_PX of the screen (`scenePerCssPx`: scene units in one CSS pixel at the pixel's depth, the shader's wpc). The shader does the same sum. */
export const skinShadeK = (k: number, scenePerCssPx: number): number => Math.max(k * SKIN_SHADE_K, SKIN_SHADE_FLOOR_PX * scenePerCssPx);
/** A seam ring's normal is the TUBE's (the cut tube and the skin meet on one shade), which on the side of a crotch differs from the union's gradient by up to 13 degrees. A vertex of the ring belongs wholly to its own arm (weight 1, mesh.ts weightsAt), so the
 *  pixel keeps the lerped vertex normal where its arm's weight is within this of 1 and takes the gradient below it: a ring pixel is the tube's pixel exactly, and the hand-over is a smoothstep over the first triangle. */
export const SKIN_RING_W_FROM = 0.97;
/** THE SHADE'S NORMAL IS CONTINUOUS ACROSS AN AXIS JOINT (Mohammad, 2 Dec: a faint lengthwise dotted line on the right portal vein). The cel shade is a hard threshold of
 *  n.L, so the line where it flips runs along the vessel and every jump of the normal
 *  is a step in it: dotted. ROOT CAUSE (measured on every skin, tests/skin-normal-continuity.test.ts): an arm's capsule is three straight segments, and the gradient was the
 *  NEAREST segment's alone, so on the bisector plane at an axis joint the normal
 *  jumped by the bend (16 to 21 degrees on the right portal vein's arms, 93 at CONF, 77 at IVCS), by the slope term that exists only strictly inside a segment (it cut in
 *  and out at each end), and by the axis the light is built from (celTubeLight(axis)
 *  followed the nearest segment too). The two halves of a run through a node had the same step where one overtakes the other. The shade now reads the segments that are
 *  within `SKIN_AXIS_BLEND` radii of the nearest one, weighted 1 to 0 by smoothstep over
 *  that distance (equal at a tie, so nothing steps), what is left along the arm's axis is taken out of the mean, and the run's halves hand over
 *  by the same smoothstep around their tie. Only the SHADE's normal and light:
 *  the outline, the mesh and its normals (sdf.ts) are untouched. The GLSL and the twin below are one rule. */
export const SKIN_AXIS_BLEND = 0.5;

/** The polynomial smooth-min's gradient and the arm distances, as GLSL. `kept(arm)` is the GLSL of 1.0 for an arm that is there and 0.0 for one that is not (a collapsed growing arm): it leaves the union as an arm of no width does (the shade must follow the outline's union, shaders.ts skinSdPx, or the pixels of its stub are shaded as a stub). Needs: armAxisP, armData, armCopy and swAt() declared above it; `absent(sw)` is the GLSL of SKIN_ARM_ABSENT's smoothstep (the outline's own rule). Returns the unit gradient of the union at the point `p`. */
export const skinNormalGlsl = (arms: number, SKIN_AXIS_PTS: number, absent: (sw: string) => string, kept: (arm: string) => string = () => '1.0'): string => /* glsl */ `
// the axis (view space, unit) of the arm segment the last skinArmSd3 call stood nearest to, and the light the pixel is shaded by
// (the arms' celTubeLight blended with the union's own weights; skinNormalExact sets it)
vec3 gArmAxis = vec3(0.0);
vec3 gSkinLight = vec3(0.0);
float gArmRadBlend = 0.0;
// one arm's signed distance to its live capsule (the radius at the closest point of its sampled axis, fine-axis.ts, times the arm's live width) and the distance's gradient: sdf.ts
// sdArmGrad. The gradient and the axis (for the light) are the weighted
// mean over the segments within SKIN_AXIS_BLEND radii of the nearest, square to the axis, so neither steps at a joint of the axis (SKIN_AXIS_BLEND)
float skinArmSd3(vec3 p, int arm, float sw, out vec3 g, out float rad) {
  float best = 1.0e20, bt = 0.0, rMin = 1.0e20;
  int bi = 0;
  for (int s = 0; s < ${SKIN_AXIS_PTS - 1}; s++) {
    vec3 a = axFine[arm * ${SKIN_AXIS_PTS} + s].xyz, b = axFine[arm * ${SKIN_AXIS_PTS} + s + 1].xyz - a, q = p - a;
    float bb = dot(b, b), t = bb > 0.0 ? clamp(dot(q, b) / bb, 0.0, 1.0) : 0.0;
    vec3 dv = q - t * b;
    float d2 = dot(dv, dv);
    rMin = min(rMin, mix(axFine[arm * ${SKIN_AXIS_PTS} + s].w, axFine[arm * ${SKIN_AXIS_PTS} + s + 1].w, t));
    if (d2 < best) { best = d2; bt = t; bi = s; }
  }
  float d = sqrt(best);
  float rn = mix(axFine[arm * ${SKIN_AXIS_PTS} + bi].w, axFine[arm * ${SKIN_AXIS_PTS} + bi + 1].w, bt) * sw;
  // (the band is the narrowest radius among the segments' nearest points: a function of the pixel with no step of its own, where the nearest segment's would step with it)
  float band = max(${Fg(SKIN_AXIS_BLEND)} * rMin * sw, 1.0e-6);
  vec3 gAcc = vec3(0.0), xAcc = vec3(0.0);
  float wAcc = 0.0, rAcc = 0.0;
  vec3 aAcc = vec3(0.0);
  for (int s = 0; s < ${SKIN_AXIS_PTS - 1}; s++) {
    vec3 a = axFine[arm * ${SKIN_AXIS_PTS} + s].xyz, b = axFine[arm * ${SKIN_AXIS_PTS} + s + 1].xyz - a, q = p - a;
    float r0 = axFine[arm * ${SKIN_AXIS_PTS} + s].w, r1 = axFine[arm * ${SKIN_AXIS_PTS} + s + 1].w;
    float bb = dot(b, b), tu = bb > 0.0 ? dot(q, b) / bb : 0.0, t = clamp(tu, 0.0, 1.0);
    vec3 dv = q - t * b;
    float ds = length(dv), inv = ds > 1.0e-12 ? 1.0 / ds : 0.0;
    float w = 1.0 - smoothstep(0.0, band, ds - d);
    if (w <= 0.0) continue;
    vec3 gs = dv * inv;
    if (bb > 0.0) gs -= (r1 - r0) * sw / bb * b * step(0.0, tu) * step(tu, 1.0);
    gAcc += w * gs; wAcc += w; rAcc += w * mix(r0, r1, t) * sw;
    if (bb > 0.0) aAcc += w * normalize(b);
    if (bb > 0.0) xAcc += w * normalize(mat3(modelViewMatrix) * b);
  }
  g = gAcc / max(wAcc, 1.0e-6);
  // (the clamped ends of the neighbouring pieces tilt the mean along the vessel and the shade's edge ripples: the along part is taken out, but for the round end at the node)
  { vec3 f0 = axFine[arm * ${SKIN_AXIS_PTS}].xyz, f1 = axFine[arm * ${SKIN_AXIS_PTS} + 1].xyz - f0;
    float before = dot(p - f0, f1) / max(dot(f1, f1), 1.0e-12);
    if (dot(aAcc, aAcc) > 1.0e-12) { vec3 ax = normalize(aAcc); g -= ax * dot(g, ax) * smoothstep(-0.6, 0.0, before); } }
  gArmAxis = length(xAcc) > 1.0e-6 ? normalize(xAcc) : vec3(0.0);
  rad = rn;   // (the distance and radius it hands back are the nearest segment's, as they always were: the outline's hold-out reads them)
  gArmRadBlend = wAcc > 0.0 ? rAcc / wAcc : rn;   // (the SHADE reads the radius blended with the same weights, so the distance the union's blend reads does not step either)
  return d - rad;
}
// the unit gradient of the smooth union of the live arms at p (sdf.ts sdUnionGrad), arm order, the two halves of a run through the node taken as the plain minimum first; fallback if there is none
vec3 skinNormalExact(vec3 p, float k, vec3 fallback) {
  float acc = 0.0;
  vec3 g = vec3(0.0);
  vec3 lt = celLightView();
  bool first = true;
  for (int i = 0; i < ${arms}; i++) {
    if (armData[i].x < 0.0) continue;
    float m = armCopy[i].w;
    if (m > -0.5 && m < float(i) - 0.5) continue;
    vec3 ug;
    float swi = swAt(i), rdi;
    float b = skinArmSd3(p, i, swi, ug, rdi);
    b += (rdi - gArmRadBlend) + 2.0 * k * (1.0 - ${absent('swi')} * ${kept('i')});
    vec3 ux = gArmAxis;
    float rbi = gArmRadBlend;
    if (m > float(i) + 0.5) {
      int mi = int(m + 0.5);
      vec3 mg;
      float swm = swAt(mi), rdm;
      float o = skinArmSd3(p, mi, swm, mg, rdm);
      o += (rdm - gArmRadBlend) + 2.0 * k * (1.0 - ${absent('swm')} * ${kept('mi')});
      vec3 mx = gArmAxis;
      // (the run's two halves hand over by a smoothstep around their tie, never a step: SKIN_AXIS_BLEND)
      float wm = smoothstep(-1.0, 1.0, (b - o) / max(${Fg(SKIN_AXIS_BLEND)} * max(rbi, gArmRadBlend), 1.0e-6));
      ug = mix(ug, mg, wm); ux = mix(ux, mx, wm); b = min(b, o);
    }
    vec3 ul = celTubeLight(ux);   // (this arm's own light: the world light, its part square to the arm's axis never under CEL_STYLE.TUBE_LIGHT_MIN)
    if (first) { acc = b; g = ug; lt = ul; first = false; continue; }
    float a = acc, raw = 0.5 + 0.5 * (b - a) / max(k, 1.0e-6), h = clamp(raw, 0.0, 1.0);
    bool inside = raw > 0.0 && raw < 1.0;
    float dfdh = a - b - k + 2.0 * k * h, dha = inside ? -0.5 / max(k, 1.0e-6) : 0.0, dhb = inside ? 0.5 / max(k, 1.0e-6) : 0.0;
    g = (h + dfdh * dha) * g + (1.0 - h + dfdh * dhb) * ug;
    lt = mix(ul, lt, h);   // (the light follows the union's own blend of the arms, so it turns from one arm's to the next's with no step)
    acc = b + (a - b) * h - k * h * (1.0 - h);
  }
  gSkinLight = lt;
  float gl = length(g);
  return gl > 1.0e-4 ? g / gl : fallback;
}`;

// ---- the JS twin (tests/skin-exact-normal.test.ts reads it against sdf.ts) ---------------------------------------------------------------------------------------------------------------------------------------
export interface TwinArm { pts: ArrayLike<number>; r: ArrayLike<number>; mate?: number; /** the arm's live width (1 at rest) */ sw?: number; /** absent from the skin */ off?: boolean }
const absentOf = (sw: number, from: number): number => { const t = Math.min(1, Math.max(0, sw / from)); return t * t * (3 - 2 * t); };
const ssTwin = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The twin of skinArmSd3: the distance and its gradient (into g), and the axis the light is built from (into axis, unit or zero). `blend` false is the nearest segment alone
 *  (sdf.ts sdArmGrad), the rule before 2 Dec, which the tests hold against the CPU's gradient. */
function armSd3(a: TwinArm, x: number, y: number, z: number, sw: number, g: number[], axis: number[] = [0, 0, 0], blend = true, radOut?: number[]): number {
  const P = a.pts, R = a.r, n = R.length;
  let best = Infinity, bt = 0, bi = 0, rMin = Infinity;
  for (let s = 0; s < n - 1; s++) {
    const ax = P[3 * s]!, ay = P[3 * s + 1]!, az = P[3 * s + 2]!, bx = P[3 * s + 3]! - ax, by = P[3 * s + 4]! - ay, bz = P[3 * s + 5]! - az;
    const qx = x - ax, qy = y - ay, qz = z - az, bb = bx * bx + by * by + bz * bz;
    const t = bb > 0 ? Math.min(1, Math.max(0, (qx * bx + qy * by + qz * bz) / bb)) : 0;
    const dx = qx - t * bx, dy = qy - t * by, dz = qz - t * bz, d2 = dx * dx + dy * dy + dz * dz;
    rMin = Math.min(rMin, R[s]! + (R[s + 1]! - R[s]!) * t);
    if (d2 < best) { best = d2; bt = t; bi = s; }
  }
  const d = Math.sqrt(best), rn = (R[bi]! + (R[bi + 1]! - R[bi]!) * bt) * sw;
  const band = Math.max(SKIN_AXIS_BLEND * rMin * sw, 1e-6);
  let gx = 0, gy = 0, gz = 0, xx = 0, xy = 0, xz = 0, wAcc = 0, rAcc = 0;
  for (let s = 0; s < n - 1; s++) {
    if (!blend && s !== bi) continue;
    const ax = P[3 * s]!, ay = P[3 * s + 1]!, az = P[3 * s + 2]!, bx = P[3 * s + 3]! - ax, by = P[3 * s + 4]! - ay, bz = P[3 * s + 5]! - az;
    const qx = x - ax, qy = y - ay, qz = z - az, bb = bx * bx + by * by + bz * bz;
    const tu = bb > 0 ? (qx * bx + qy * by + qz * bz) / bb : 0, t = Math.min(1, Math.max(0, tu));
    const dx = qx - t * bx, dy = qy - t * by, dz = qz - t * bz, ds = Math.hypot(dx, dy, dz), inv = ds > 1e-12 ? 1 / ds : 0;
    const w = blend ? 1 - ssTwin(0, band, ds - d) : 1;
    if (w <= 0) continue;
    let sx = dx * inv, sy = dy * inv, sz = dz * inv;
    if (blend ? bb > 0 : t > 0 && t < 1 && bb > 0) {
      const slope = ((R[s + 1]! - R[s]!) * sw) / bb * (tu >= 0 && tu <= 1 ? 1 : 0);
      sx -= slope * bx; sy -= slope * by; sz -= slope * bz;
    }
    gx += w * sx; gy += w * sy; gz += w * sz; wAcc += w; rAcc += w * (R[s]! + (R[s + 1]! - R[s]!) * t) * sw;
    const bl = Math.sqrt(bb);
    if (bl > 0) { xx += w * bx / bl; xy += w * by / bl; xz += w * bz / bl; }
  }
  const wd = Math.max(wAcc, 1e-6);
  g[0] = gx / wd; g[1] = gy / wd; g[2] = gz / wd;
  const xl = Math.hypot(xx, xy, xz);
  if (blend && xl > 1e-6) {   // (the along part out, but for the round end at the node: as the shader's)
    const fx = P[3]! - P[0]!, fy = P[4]! - P[1]!, fz = P[5]! - P[2]!, ff = fx * fx + fy * fy + fz * fz || 1e-12;
    const k = ssTwin(-0.6, 0, ((x - P[0]!) * fx + (y - P[1]!) * fy + (z - P[2]!) * fz) / ff) * (g[0]! * xx + g[1]! * xy + g[2]! * xz) / (xl * xl);
    g[0]! -= k * xx; g[1]! -= k * xy; g[2]! -= k * xz;
  }
  if (xl > 1e-6) { axis[0] = xx / xl; axis[1] = xy / xl; axis[2] = xz / xl; } else { axis[0] = 0; axis[1] = 0; axis[2] = 0; }
  const rb = wAcc > 0 ? rAcc / wAcc : rn;
  if (radOut) { radOut[0] = rb; radOut[1] = rn; }
  return d - rn;
}
/** One arm's signed distance at a point as the shade's twin reads it (the nearest segment's, the radius at its nearest point): for the tests that look for where two arms, or
 *  two of one arm's segments, tie. */
export const skinArmTwinSd = (a: TwinArm, x: number, y: number, z: number, sw = 1): number => armSd3(a, x, y, z, sw, [0, 0, 0], [0, 0, 0], false);
/** The segment of the arm's axis a point is nearest, and where on it (0 at its start, 1 at its end; clamped). */
export function skinArmNearestSeg(a: TwinArm, x: number, y: number, z: number): number {
  const P = a.pts;
  let best = Infinity, bi = 0;
  for (let s = 0; s < a.r.length - 1; s++) {
    const ax = P[3 * s]!, ay = P[3 * s + 1]!, az = P[3 * s + 2]!, bx = P[3 * s + 3]! - ax, by = P[3 * s + 4]! - ay, bz = P[3 * s + 5]! - az, qx = x - ax, qy = y - ay, qz = z - az, bb = bx * bx + by * by + bz * bz;
    const t = bb > 0 ? Math.min(1, Math.max(0, (qx * bx + qy * by + qz * bz) / bb)) : 0, d2 = (qx - t * bx) ** 2 + (qy - t * by) ** 2 + (qz - t * bz) ** 2;
    if (d2 < best) { best = d2; bi = s; }
  }
  return bi;
}
/** The twin of skinNormalExact: the UNIT gradient of the live union at (x, y, z), or `fallback` when there is none. `absentFrom` is SKIN_ARM_ABSENT. */
export function skinNormalTwin(
  arms: readonly TwinArm[], k: number, x: number, y: number, z: number, absentFrom: number,
  fallback: [number, number, number] = [0, 0, 1], distOut?: number[], blend = true, lightOut?: number[],
): [number, number, number] {
  let acc = 0, first = true;
  const g = [0, 0, 0], ug = [0, 0, 0], mg = [0, 0, 0], ux = [0, 0, 0], mx = [0, 0, 0], ri = [0, 0], rm = [0, 0];
  let lt: number[] = [...CEL_LIGHT_UNIT];
  for (let i = 0; i < arms.length; i++) {
    const A = arms[i]!;
    if (A.off) continue;
    const m = A.mate ?? -1;
    if (m >= 0 && m < i) continue;
    const swi = A.sw ?? 1;
    let b = armSd3(A, x, y, z, swi, ug, ux, blend, ri) + (blend ? ri[1]! - ri[0]! : 0) + 2 * k * (1 - absentOf(swi, absentFrom));
    if (m > i) {
      const M = arms[m]!, swm = M.sw ?? 1, o = armSd3(M, x, y, z, swm, mg, mx, blend, rm) + (blend ? rm[1]! - rm[0]! : 0) + 2 * k * (1 - absentOf(swm, absentFrom));
      if (blend) {
        // (the run's halves hand over by a smoothstep around their tie, as the shader's wm)
        const wm = ssTwin(-1, 1, (b - o) / Math.max(SKIN_AXIS_BLEND * Math.max(ri[0]!, rm[0]!), 1e-6));
        for (let q = 0; q < 3; q++) { ug[q] = ug[q]! + (mg[q]! - ug[q]!) * wm; ux[q] = ux[q]! + (mx[q]! - ux[q]!) * wm; }
        b = Math.min(b, o);
      } else if (o < b) { b = o; ug[0] = mg[0]!; ug[1] = mg[1]!; ug[2] = mg[2]!; }
    }
    const ul = tubeLightFor(ux as [number, number, number]);
    if (first) { acc = b; g[0] = ug[0]!; g[1] = ug[1]!; g[2] = ug[2]!; lt = ul; first = false; continue; }
    const a = acc, raw = 0.5 + (0.5 * (b - a)) / Math.max(k, 1e-6), h = Math.min(1, Math.max(0, raw)), inside = raw > 0 && raw < 1;
    const dfdh = a - b - k + 2 * k * h, dha = inside ? -0.5 / Math.max(k, 1e-6) : 0, dhb = inside ? 0.5 / Math.max(k, 1e-6) : 0;
    const fa = h + dfdh * dha, fb = 1 - h + dfdh * dhb;
    g[0] = fa * g[0]! + fb * ug[0]!; g[1] = fa * g[1]! + fb * ug[1]!; g[2] = fa * g[2]! + fb * ug[2]!;
    lt = [0, 1, 2].map((q) => ul[q]! + (lt[q]! - ul[q]!) * h);
    acc = b + (a - b) * h - k * h * (1 - h);
  }
  if (distOut) distOut[0] = acc;
  if (lightOut) { lightOut[0] = lt[0]!; lightOut[1] = lt[1]!; lightOut[2] = lt[2]!; }
  const gl = Math.hypot(g[0]!, g[1]!, g[2]!);
  return gl > 1e-4 ? [g[0]! / gl, g[1]! / gl, g[2]! / gl] : fallback;
}

/** How many rows of vertices from a seam ring (graph steps over the mesh's edges) the shade keeps the mesh's own normal for, easing from it to the union's gradient: the rows over which the mesh blends from the tube's normal to the gradient
 *  (mesh.ts NORMAL_BLEND_ROWS, tests/skin-weld-shade.test.ts holds them equal). */
export const SKIN_TUBE_ROWS = 3;
/** THE WELD'S SHADE (Mohammad, 24 Nov, iPhone: the portal fork read as a blob, darker patches coming in from both sides of the crotch). The shade took the tube's normal only where an arm's weight was within 3 % of 1, a sliver of the first triangle,
 *  and the union's gradient after it: but at the seam that gradient is not the tube's (the shade's union is blended 1.5 times wider than the surface's and still reaches the seam ring, and the arm's capsule is a cone where the tube flares: 9 to 21
 *  degrees at the placed PVH, RPV_T, SV, SMV), so the tone stepped in one triangle on every arm. ROOT CAUSE: the hand-over from the tube's normal to the gradient was a step at the seam, not a blend over the rows the mesh itself blends over. Each vertex's
 *  share of the mesh normal: 1 on a seam ring, falling by 1 / SKIN_TUBE_ROWS a row, 0 from SKIN_TUBE_ROWS rows in; the fragment stage mixes the gradient toward the lerped mesh normal by it. */
export function tubeShareOf(index: ArrayLike<number>, seamVerts: readonly ArrayLike<number>[], vertexCount: number): Float32Array {
  const row = new Int32Array(vertexCount).fill(-1), nbr: number[][] = Array.from({ length: vertexCount }, () => []);
  for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) { const a = index[t + e]!, b = index[t + ((e + 1) % 3)]!; nbr[a]!.push(b); nbr[b]!.push(a); }
  const queue: number[] = [];
  for (const ids of seamVerts) for (let i = 0; i < ids.length; i++) { const v = ids[i]!; if (row[v] !== 0) { row[v] = 0; queue.push(v); } }
  for (let h = 0; h < queue.length; h++) { const v = queue[h]!; if (row[v]! >= SKIN_TUBE_ROWS) continue; for (const u of nbr[v]!) if (row[u]! < 0) { row[u] = row[v]! + 1; queue.push(u); } }
  const out = new Float32Array(vertexCount);
  for (let v = 0; v < vertexCount; v++) out[v] = row[v]! < 0 ? 0 : Math.max(0, 1 - row[v]! / SKIN_TUBE_ROWS);
  return out;
}

/** How much of the mesh's own (lerped) normal the shade keeps at a pixel, from its `tubeShare` (interpolated) and the top weight of the arms that are there. Today: the tube's normal where an arm's weight is within SKIN_RING_W_FROM of 1. Placed: all of
 *  the mesh's normal over the rows where the mesh itself blends the tube's into the union's (tubeShare from 1 down to a half: the seam ring and the row after it), handed to the gradient over the next row, where the mesh's normal IS the gradient
 *  (so the hand-over has nothing to step over); gated off on an absent arm's stub, whose kept weight is low. The same sum in JS (skinTubeKeep) and GLSL. */
export const SKIN_TUBE_KEEP_W: readonly [number, number] = [0.2, 0.6];
const ss01 = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const skinTubeKeep = (tube: number, wTop: number): number => ss01(0, 1, tube) * ss01(SKIN_TUBE_KEEP_W[0], SKIN_TUBE_KEEP_W[1], wTop);
const Fg = (x: number): string => (Number.isInteger(x) ? `${x}.0` : `${x}`);
export const skinTubeKeepGlsl = (tube: string, wTop: string): string => `(smoothstep(0.0, 1.0, ${tube}) * smoothstep(${Fg(SKIN_TUBE_KEEP_W[0])}, ${Fg(SKIN_TUBE_KEEP_W[1])}, ${wTop}))`;
