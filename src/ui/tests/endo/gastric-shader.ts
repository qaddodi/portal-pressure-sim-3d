// The retroflexed stomach's field shader (Tests › Endoscopy, "Stomach · retroflexed"): the approved mock's renderer (mocks/gastric-endoscopy/src/gastric3.py) per pixel. One wet surface lit
// from the lens: thick folds converging on the cardia, its puckered cuff gripping the scope, the varices as the model has them (columns that look like swollen folds, polypoid grape clusters
// soft-unioned so the lobes meet in crevices), mucosa-coloured as on the reference photographs, with red speckle, an areae-gastricae mosaic, wet sparkles and crest glints; then the black
// insertion tube coming down through the cardia with its white band. The bleed's jet and the bezel are shapes over it (frame.ts). The height is evaluated five times a pixel (the normal and the
// curvature, from one stencil). Raw GLSL ES 3.00 on the charts' shared drawer, as the esophagus's field is (endo-under.ts); the colours are the scope tokens (scope-tokens.copied.js), written
// in.
import { parseColour } from '../../charts/colour.ts';
import { SCOPE_TOKENS } from '../copied/scope-tokens.copied.js';
import { ENDO_VS } from '../copied/endo-shader.copied.js';
import { CAPS, CARDIA, LOBES, catmull } from './gastric-layout.ts';
import { FIELD_CUT } from './scope-geometry.ts';

/** The scope's insertion tube as the view sees it: from above the picture down into the cardia (the mock's own path, Catmull-Rom sampled). */
const SHAFT_PTS: [number, number][] = [[-0.14, -1.30], [-0.08, -0.95], [0.0, -0.62], [0.035, -0.36], [CARDIA.x, CARDIA.y + 0.02]];
export const SHAFT_N = 16;
/** The tube's centre line, SHAFT_N + 1 points from the top (t = 0) to the cardia (t = 1). */
export function shaftLine(): [number, number][] {
  const P = [SHAFT_PTS[0]!, ...SHAFT_PTS, SHAFT_PTS[SHAFT_PTS.length - 1]!], segs = SHAFT_PTS.length - 1, out: [number, number][] = [];
  for (let i = 0; i <= SHAFT_N; i++) {
    const g = (i / SHAFT_N) * segs, s = Math.min(segs - 1, Math.floor(g));
    out.push(catmull(P[s]!, P[s + 1]!, P[s + 2]!, P[s + 3]!, g - s));
  }
  return out;
}

const rgb01 = (name: string): string => {
  const t = (SCOPE_TOKENS as Record<string, string>)[name];
  if (!t) throw new Error(`gastric shader: no token ${name}`);
  const c = parseColour(t);
  return [c[0], c[1], c[2]].map((v) => v.toFixed(4)).join(', ');
};
const f = (x: number) => x.toFixed(4);

/** The fragment shader's text, with the colours, the layout's sizes and the tube's line written in. */
export function gastricShaderSource(): string {
  const sh = shaftLine();
  return `#version 300 es
precision highp float;
out vec4 o;
uniform float uSize, uRed, uGlue, uBleed;
uniform vec2 uOrigin, uTear;
uniform vec3 uCast;
uniform vec4 uLobe[${LOBES}];
uniform vec4 uCapA[${CAPS}];
uniform vec4 uCapR[${CAPS}];
const vec2 CARD = vec2(${f(CARDIA.x)}, ${f(CARDIA.y)});
const vec2 SH[${SHAFT_N + 1}] = vec2[](${sh.map(([x, y]) => `vec2(${f(x)}, ${f(y)})`).join(', ')});
const vec3 MUC = vec3(${rgb01('gastric-mucosa')}), VAR = vec3(${rgb01('gastric-varix')}), VBASE = vec3(${rgb01('gastric-varix-base')});
const vec3 SPECK = vec3(${rgb01('gastric-speck')}), RED = vec3(${rgb01('gastric-red')}), BLOOD = vec3(${rgb01('scope-blood-pool-top')});
const vec3 GLUE = vec3(${rgb01('gastric-glue')}), GLINT = vec3(${rgb01('gastric-glint')}), BAND = vec3(${rgb01('gastric-scope-band')});

float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// value noise, centred on 0 and scaled to about a unit spread (the mock's Gaussian fields)
float gn(vec2 p) {
  vec2 i = floor(p), u = fract(p);
  u = u * u * (3.0 - 2.0 * u);
  float a = hsh(i), b = hsh(i + vec2(1.0, 0.0)), c = hsh(i + vec2(0.0, 1.0)), d = hsh(i + vec2(1.0, 1.0));
  return (mix(mix(a, b, u.x), mix(c, d, u.x), u.y) - 0.5) * 3.4;
}
float sst(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
// The surface's height at p (y down, units of the lumen's radius); vx: how much of it is varix. The fold noise is read at every tap: its own slope is most of the folds' relief.
float hgt(vec2 p, out float vx) {
  vec3 n = vec3(gn(p * 3.3 + vec2(1.7, 3.1)), gn(p * 8.0 + vec2(5.2, 1.3)), gn(p * 15.0 + vec2(9.1, 7.7)));
  vec2 q = p - CARD;
  float rc = length(q), th = atan(q.y, q.x);
  // thick rounded folds converging on the cardia, wandering
  float env = sst(0.20, 0.50, rc);
  float ridge = pow(0.5 + 0.5 * cos(5.0 * th + 1.1 * n.x + 0.6 * n.y + 2.0 * rc), 1.6);
  float soft = max(n.y * 0.7 + 0.3 * n.z, 0.0);
  float H = env * (0.050 * ridge + 0.008 * soft * sst(0.35, 0.8, rc));
  // the cardia: a puckered cuff gripping the tube
  H += 0.065 * exp(-pow((rc - 0.17) / 0.075, 2.0)) * (0.8 + 0.2 * cos(8.0 * th + 0.7 * n.y));
  vx = 0.0;
  // the columns: tortuous swollen folds
  for (int i = 0; i < ${CAPS}; i++) {
    vec4 R = uCapR[i];
    if (R.z < 0.001) continue;
    vec4 A = uCapA[i];
    vec2 ab = A.zw - A.xy, ap = p - A.xy;
    float t = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    float r = mix(R.x, R.y, t), u = length(ap - ab * t) / (r * 1.3);
    if (u >= 1.0) continue;
    float prof = (1.0 - u * u) * R.z;
    H = max(H, H * (1.0 - prof) + 0.375 * r * prof * prof);
    vx = max(vx, sqrt(prof));
  }
  // the polypoid clusters: the lobes joined by a 6-norm, which is smooth everywhere and adds nothing where they are not, so they meet in soft crevices; each lobe stands on a wider, low
  // foot, so the mucosa rises into the mass (a crease anywhere, a max or a kink, is drawn by the curvature's shading as a dark line)
  float acc = 0.0, own = 0.0;
  for (int i = 0; i < ${LOBES}; i++) {
    vec4 L = uLobe[i];
    if (L.w < 0.001) continue;
    float dd = length(p - L.xy);
    if (dd > L.z * 1.6 + 0.08) continue;
    float e = dd / L.z, c = clamp(1.0 - e * e, 0.0, 1.0), hi = 0.95 * L.z * L.w * c * sqrt(c) * sst(0.0, 0.35, c);
    float foot = 0.3 * L.z * L.w * exp(-pow(dd / (L.z * 0.85 + 0.04), 4.0));
    float h6 = pow(hi, 6.0);
    acc += h6 + pow(foot, 6.0); own += h6;
  }
  float mass = pow(acc, 1.0 / 6.0);
  H = max(H, H + mass * 0.95);
  // (the varix is the lobes; the mucosa rising into them is mucosa)
  vx = max(vx, sst(0.0, 0.012, pow(own, 1.0 / 6.0)));
  // a glued varix: the hard cast stands a little proud
  if (uGlue > 0.0) { float c = length(p - uCast.xy) / uCast.z; H += 0.02 * uGlue * uCast.z * 4.0 * pow(clamp(1.0 - c * c, 0.0, 1.0), 0.7); }
  return H;
}

// blood running down from the tear and pooling below it (0..1), and the thin red staining round it
vec2 blood(vec2 p) {
  vec2 s = uTear;
  float drift = 0.03 * sin(p.y * 7.0 + 1.3);
  float along = clamp((p.y - s.y) / 0.46, 0.0, 1.0);
  float w = 0.02 + 0.05 * pow(along, 0.8);
  float edge = clamp(1.0 + 0.3 * gn(p * 40.0 + 11.0), 0.7, 1.3);
  float trail = (p.y >= s.y - 0.01 && p.y <= s.y + 0.48) ? 1.0 - sst(0.8, 1.05, abs(p.x - s.x - 0.05 * along - drift * along) / w / edge) : 0.0;
  vec2 e = s + vec2(0.06, 0.48);
  float d = length(vec2((p.x - e.x) / 0.22, (p.y - e.y - 0.04) / 0.08)) / clamp(1.0 + 0.3 * gn(p * 16.0 + 4.0), 0.7, 1.3);
  float pool = 1.0 - sst(0.75, 1.0, d);
  float st = (1.0 - sst(0.0, 0.30, length(vec2(p.x - s.x, (p.y - s.y) * 0.6)))) * sst(0.5, 1.5, gn(p * 16.0 + 7.0));
  return vec2(max(trail, pool), clamp(st * 0.7, 0.0, 0.5));
}

void main() {
  vec2 xy = (gl_FragCoord.xy - uOrigin - 0.5 * uSize) / (0.5 * uSize);
  xy.y = -xy.y;
  float r0 = length(xy);
  if (r0 > ${FIELD_CUT.toFixed(3)}) { o = vec4(0.0); return; }
  vec2 q = xy - CARD;
  float rc = length(q);
  float e = max(0.006, 3.0 / uSize), v, t;
  float H = hgt(xy, v);
  float hx1 = hgt(xy + vec2(e, 0.0), t), hx0 = hgt(xy - vec2(e, 0.0), t), hy1 = hgt(xy + vec2(0.0, e), t), hy0 = hgt(xy - vec2(0.0, e), t);
  float gx = (hx1 - hx0) / (2.0 * e), gy = (hy1 - hy0) / (2.0 * e);
  float nz = inversesqrt(gx * gx + gy * gy + 1.0);
  float lap = -(hx1 + hx0 + hy1 + hy0 - 4.0 * H) / (e * e);

  // albedo: warm orange-pink mucosa, a yellow drift, the areae-gastricae mosaic
  vec3 alb = MUC * (1.0 + 0.05 * gn(xy * 5.0 + vec2(3.3, 8.1)));
  alb.g *= 1.0 + 0.04 * gn(xy * 4.0 + vec2(6.6, 2.2));
  alb *= 1.0 - 0.025 * (1.0 - sst(0.0, 0.18, abs(gn(xy * 35.0 + vec2(1.1, 4.4)))));
  // fine red speckle (congestive gastropathy): a few cells of a fine grid hold a dot
  vec2 sg = xy * 120.0, sc = floor(sg);
  float speck = 0.0;
  if (hsh(sc + 31.0) > 0.99) {
    vec2 ctr = sc + 0.5 + (vec2(hsh(sc + 3.1), hsh(sc + 5.7)) - 0.5) * 0.2;
    speck = (1.0 - sst(0.12, 0.36, length(sg - ctr))) * (0.6 + 0.4 * hsh(sc + 8.8));
  }
  speck *= sst(0.25, 0.6, rc);
  alb = mix(alb, SPECK, 0.65 * speck);
  // varices: mucosa-coloured, paler and pinker, a faint violet at the deep base
  alb = mix(alb, VAR, 0.45 * v);
  alb = mix(alb, VBASE, 0.10 * v * (1.0 - v) * 4.0);
  // red spots on the varix (the model's red signs)
  if (uRed > 0.0 && v > 0.3) {
    vec2 rg = xy * 30.0, rcell = floor(rg);
    if (hsh(rcell + 71.0) > 0.93) {
      vec2 ctr = rcell + 0.5 + (vec2(hsh(rcell + 1.9), hsh(rcell + 4.2)) - 0.5) * 0.3;
      float sp = (1.0 - sst(0.08, 0.2, length(rg - ctr))) * sst(0.5, 0.9, v) * uRed;
      alb = mix(alb, RED, 0.75 * sp);
    }
  }
  // the bleed: staining round the tear, the blood run down and pooled
  float bl = 0.0;
  if (uBleed > 0.0) { vec2 b = blood(xy) * uBleed; bl = b.x; alb = mix(alb, RED, 0.7 * b.y); alb = mix(alb, BLOOD, bl); }
  // glue: the white-grey cast where the needle went in
  if (uGlue > 0.0) {
    float c = length(xy - uCast.xy) / (uCast.z * clamp(1.0 + 0.25 * gn(xy * 22.0 + 5.0), 0.7, 1.3));
    alb = mix(alb, GLUE, 0.85 * uGlue * (1.0 - sst(0.7, 1.0, c)));
  }

  // the lens's light: lit from the tip, falling off into the distance
  float diff = pow(nz, 1.4);
  float depth = (0.42 + 0.58 * sst(0.02, 0.62, rc)) * (1.0 - 0.30 * sst(0.65, 1.0, r0));
  vec3 col = alb * (0.08 + 0.92 * diff * depth * (1.0 + 0.22 * v));
  // light scattered under a varix's thin mucosa: its shadows stay warm pink, not grey
  col += alb * (1.0 - diff) * v * 0.55 * depth * vec3(0.75, 0.30, 0.25);
  // crevices between the lobes and at their base are occluded
  col *= 1.0 - 0.25 * sst(14.0, 60.0, -lap) * (0.25 + 0.75 * sst(0.0, 0.3, v));
  // the wet surface: tiny sparkles everywhere it faces the lens, larger glints on convex crests
  vec2 kg = xy * 120.0, kc = floor(kg);
  float spark = 0.0;
  if (hsh(kc + 17.0) > 0.992) {
    vec2 ctr = kc + 0.5 + (vec2(hsh(kc + 3.1), hsh(kc + 5.7)) - 0.5) * 0.4;
    spark = (1.0 - sst(0.06, 0.3, length(kg - ctr))) * pow(nz, 6.0) * (0.8 + 0.6 * hsh(kc + 9.3));
  }
  float wet = sst(-0.2, 0.9, gn(xy * 35.0 + vec2(7.7, 0.3)));
  float crest = sst(2.0, 9.0, lap) * pow(nz, 90.0) * (0.05 + 0.45 * v + 0.6 * bl) * wet;
  col += clamp((spark + crest * 0.9) * (0.55 + 0.45 * depth), 0.0, 1.4) * GLINT;
  col *= 1.0 - exp(-pow(rc / 0.14, 2.0)) * 0.25;

  // the insertion tube, coming down through the cardia
  float ub = 9.0, Rb = 1.0, tb = 0.0;
  vec2 ob = vec2(0.0);
  for (int i = 0; i < ${SHAFT_N}; i++) {
    vec2 a = SH[i], b = SH[i + 1], ab = b - a, ap = xy - a;
    float s = clamp(dot(ap, ab) / dot(ab, ab), 0.0, 1.0), tt = (float(i) + s) / ${SHAFT_N}.0;
    float r = 0.085 + 0.20 * pow(1.0 - tt, 1.6);
    vec2 off = ap - ab * s;
    float u = length(off) / r;
    if (u < ub) { ub = u; Rb = r; ob = off; tb = tt; }
  }
  if (ub < 1.0) {
    float a = 1.0 - sst(0.965, 1.0, ub), nzz = sqrt(clamp(1.0 - ub * ub, 0.0, 1.0));
    float lat = (ob.x * 0.9 - ob.y * 0.4) / Rb, far = sst(-1.0, CARD.y, xy.y);
    float lum = (8.0 + 14.0 * nzz * nzz + (110.0 * exp(-pow((lat + 0.25) / 0.14, 2.0)) * nzz + 30.0 * exp(-pow((lat + 0.25) / 0.45, 2.0))) * (1.0 - 0.5 * far)) / 255.0;
    vec3 tube = lum * vec3(0.97, 0.98, 1.05);
    // the white band near the bending section, and two thin printed marks higher up
    vec2 b0 = SH[13], b1 = SH[14], tg = normalize(b1 - b0);
    tube = mix(tube, BAND * (150.0 + 90.0 * nzz) / 240.0, 1.0 - sst(0.010, 0.016, abs(dot(xy - b0, tg))));
    vec2 m0 = SH[4], m1 = SH[5], m2 = SH[7], m3 = SH[8];
    tube += (exp(-pow(dot(xy - m0, normalize(m1 - m0)) / 0.004, 2.0)) + exp(-pow(dot(xy - m2, normalize(m3 - m2)) / 0.004, 2.0))) * step(ub, 0.92) * 60.0 / 255.0;
    // the cardia's lower lip wraps over the end of the tube
    float lip = CARD.y - 0.03 + 0.05 * pow((xy.x - CARD.x) / 0.1, 2.0);
    a *= 1.0 - sst(lip - 0.012, lip + 0.012, xy.y) * step(rc, 0.26);
    col = mix(col, tube, a);
  }
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
}

/** The vertex stage: the esophagus's own full-screen triangle. */
export const GASTRIC_VS = ENDO_VS;
/** The program as the ?gl list and the compile test take it (gl-auto.ts: a raw program, given to WebGL as it stands). */
export const GL_PROGRAMS = [{ name: 'gastric field', vs: GASTRIC_VS, fs: gastricShaderSource(), raw: true }];
