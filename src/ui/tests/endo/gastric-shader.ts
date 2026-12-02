// The retroflexed stomach's field shader (Tests › Endoscopy › Stomach): the v4 mocks' renderer (mocks/gastric-endoscopy/v4-retroflex/src/retro.py) per pixel, ray-marched through the
// 3D scene of gastric-scene.ts, whose numbers and noise are written in from there (one source). Lit from the lens with 1/d² fall-off; the mucosa is a wet surface (a sharp specular on a fine
// relief, wrapped diffuse with red light scattered under it); a varix is a knot of veins under the mucosa, smooth-unioned into the wall and blue-violet where it stands tall; the tube is
// black and glossy, matte on the bending section, with its printed rings and white band; a bleed runs off toward the dependent fundus and lies there as a flat pool; glue leaves a grey-white
// cast. Raw GLSL ES 3.00 on the charts' shared drawer; colours are the scope tokens. The jet and the bezel are shapes over it (frame.ts).
//
// The fine relief is read from its noise's own gradient, never from screen derivatives (the march ends at different steps in neighbouring pixels).
// The picture is drawn once into a texture and copied while nothing it depends on changes (uCopy), so a bleed's jet animating over it costs one copy a frame, not a ray march.
// There is no hash anywhere in it: every noise is smooth plane waves, so no pixel can stand alone as a dot (tests/gastric-scene.test.ts).
import { parseColour } from '../../charts/colour.ts';
import { SCOPE_TOKENS } from '../copied/scope-tokens.copied.js';
import { ENDO_VS } from '../copied/endo-shader.copied.js';
import {
  C1, C2, CAV_K, FOV, LIGHT, POOL_DEPTH, POOL_G, R1, R2, RS, VX_K, VX_LUMP, VX_WALL_K,
  W_BIG, W_CAST, W_FINE, W_FOLD, W_LUMP, W_MID, W_RIPPLE, scene,
} from './gastric-scene.ts';
import { FIELD_CUT } from './scope-geometry.ts';

/** How many varix pieces the data texture holds at most (every type's: gastric-under.ts writes them). */
export const MAX_PIECES = 256;
/** How many red spots, and how many lumps make glue's cast. */
export const SPOTS = 8, CASTS = 3;

const lin = (name: string): string => {
  const t = (SCOPE_TOKENS as Record<string, string>)[name];
  if (!t) throw new Error(`gastric shader: no token ${name}`);
  const c = parseColour(t);
  return [c[0], c[1], c[2]].map((v) => Math.pow(v, 2.2).toFixed(5)).join(', ');
};
const f = (x: number) => x.toFixed(5);
const v3 = (a: readonly number[]) => `vec3(${f(a[0]!)}, ${f(a[1]!)}, ${f(a[2]!)})`;

/** The fragment shader's text, with the scene, its noise and its colours written in. */
export function gastricShaderSource(): string {
  const sc = scene(), card = sc.card, T = sc.tube, N = T.length;
  return `#version 300 es
precision highp float;
precision highp sampler2D;
precision highp int;
out vec4 o;
uniform float uSize, uRed, uGlue, uBleed, uCopy;
uniform vec2 uOrigin;
uniform sampler2D uVx;
uniform sampler2D uPrev;
uniform ivec4 uRange;
uniform vec4 uVB[2];
uniform vec4 uCast[${CASTS}];
uniform vec4 uSpot[${SPOTS}];
uniform vec4 uTrail;

const float FOV = ${f(FOV)}, RS = ${f(RS)}, R1 = ${f(R1)}, R2 = ${f(R2)}, CAVK = ${f(CAV_K)};
const vec3 C1 = ${v3(C1)}, C2 = ${v3(C2)}, LIGHT = ${v3(LIGHT)}, G = ${v3(POOL_G)};
const vec3 CE = ${v3(card.E)}, CAX = ${v3(card.ax)}, CBU = ${v3(card.bu)}, CBV = ${v3(card.bv)};
const float POOL_DEEP = ${f(sc.poolDeep)}, POOL_DEPTH = ${f(POOL_DEPTH)};
const vec3 TB[${N}] = vec3[](${T.map((p) => v3(p)).join(', ')});
const float TL[${N}] = float[](${sc.tubeLen.map(f).join(', ')});
const vec3 MUC = vec3(${lin('gastric-mucosa')}), CREST = vec3(${lin('gastric-crest')});
const vec3 VPALE = vec3(${lin('gastric-varix-pale')}), VBLUE = vec3(${lin('gastric-varix')});
const vec3 RED = vec3(${lin('gastric-red')}), STAIN = vec3(${lin('gastric-stain')});
const vec3 BLOOD = vec3(${lin('gastric-blood')}), THIN = vec3(${lin('gastric-blood-thin')}), SWIRL = vec3(${lin('gastric-blood-swirl')});
const vec3 GLUE = vec3(${lin('gastric-glue')}), GLINT = vec3(${lin('gastric-glint')}), SHEEN = vec3(${lin('gastric-pool-sheen')});
const vec3 TUBE = vec3(${lin('gastric-tube')}), BEND = vec3(${lin('gastric-tube-bend')}), BAND = vec3(${lin('gastric-scope-band')});

${[W_BIG, W_MID, W_FOLD, W_LUMP, W_RIPPLE, W_CAST].map((w) => w.glsl()).join('\n')}
${W_FINE.glslGrad()}

float sst(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }

// the mucosa: how far it stands into the cavity (the swell, the rugae on the greater curve, the cardia's cuff)
float disp(vec3 p) {
  float d = 0.10 * wBig(p);
  float q = p.x + 0.35 * sin(0.7 * p.y + 0.4 * p.z) + 0.22 * wFold(p) + 0.03 * wMid(p);
  float c = 0.5 + 0.5 * cos(6.2831853 * q / 1.55), ridge = c * c * (3.0 - 2.0 * c);
  float m = sst(1.4, -1.2, p.x) * (1.0 - 0.7 * sst(-0.6, -2.4, p.y));
  vec3 rel = p - CE;
  float along = dot(rel, CAX);
  vec3 rad = rel - CAX * along;
  float rho = length(rad), th = atan(dot(rad, CBV), dot(rad, CBU));
  m *= sst(0.9, 2.0, length(rel));
  d += 0.26 * exp(-pow((rho - RS - 0.38) / 0.40, 2.0)) * (1.0 + 0.18 * cos(6.0 * th + 0.8 * wMid(p))) * exp(-pow(along / 1.2, 2.0));
  d += 0.045 * cos(8.0 * th + 0.5 * wFold(p)) * exp(-(rho - RS) / 0.7) * sst(RS + 0.1, RS + 0.6, rho);
  d -= 0.10 * exp(-pow((rho - RS - 0.02) / 0.06, 2.0));
  return d + 0.40 * m * ridge;
}
float wallD(vec3 p) { return smax(R1 - length(p - C1), R2 - length(p - C2), CAVK) - disp(p); }

float capsule(vec3 p, vec4 a, vec4 b) {
  vec3 ab = b.xyz - a.xyz, ap = p - a.xyz;
  float l2 = dot(ab, ab), t = l2 > 1e-10 ? clamp(dot(ap, ab) / l2, 0.0, 1.0) : 0.0;
  return length(ap - ab * t) - mix(a.w, b.w, t);
}
// the varices: every piece of every shown type (the far ones by their bound only)
float vxD(vec3 p) {
  float d = 9.0;
  for (int k = 0; k < 2; k++) {
    vec4 B = uVB[k];
    if (B.w <= 0.0) continue;
    float db = length(p - B.xyz) - B.w;
    if (db > 0.4) { d = min(d, db); continue; }
    int s = k == 0 ? uRange.x : uRange.z, n = k == 0 ? uRange.y : uRange.w;
    float dk = 9.0;
    for (int i = 0; i < ${MAX_PIECES}; i++) {
      if (i >= n) break;
      vec4 a = texelFetch(uVx, ivec2(0, s + i), 0), b = texelFetch(uVx, ivec2(1, s + i), 0);
      if (a.w + b.w < 1e-4) continue;
      dk = smin(dk, capsule(p, a, b), ${f(VX_K)});
    }
    d = min(d, max(dk, db));
  }
  return d + ${f(VX_LUMP)} * wLump(p);
}
float castD(vec3 p) {
  if (uGlue <= 0.001) return 9.0;
  float d = 9.0;
  for (int i = 0; i < ${CASTS}; i++) { vec4 c = uCast[i]; if (c.w > 0.0) d = smin(d, length(p - c.xyz) - c.w - 0.03 * wCast(p), 0.04); }
  return d;
}
float poolLevel() { return POOL_DEEP + 0.05 - (POOL_DEPTH + 0.05) * uBleed; }
float liqD(vec3 p) { return uBleed <= 0.001 ? 9.0 : poolLevel() - dot(p, G) + 0.0025 * wRipple(p); }
// the tube: its distance and how far along it (cm from the cardia)
float tubeD(vec3 p, out float along) {
  float best = 9.0; along = 0.0;
  for (int i = 0; i < ${N - 1}; i++) {
    vec3 a = TB[i], ab = TB[i + 1] - a, ap = p - a;
    float t = clamp(dot(ap, ab) / dot(ab, ab), 0.0, 1.0), d = length(ap - ab * t);
    if (d < best) { best = d; along = mix(TL[i], TL[i + 1], t); }
  }
  return best - RS;
}
float sdf(vec3 p) {
  float al;
  float vw = smin(wallD(p), vxD(p), ${f(VX_WALL_K)});
  vw = smin(vw, liqD(p), 0.06);
  return min(min(vw, castD(p)), tubeD(p, al));
}

vec3 rayOf(vec2 xy) {
  float r = length(xy), th = r * FOV, ph = atan(xy.y, xy.x);
  return vec3(sin(th) * cos(ph), sin(th) * sin(ph), cos(th));
}

void main() {
  vec2 px = gl_FragCoord.xy - uOrigin;
  if (uCopy > 0.5) { o = texelFetch(uPrev, ivec2(px), 0); return; }
  vec2 xy = (px - 0.5 * uSize) / (0.5 * uSize);
  xy.y = -xy.y;
  float r0 = length(xy);
  if (r0 > ${FIELD_CUT.toFixed(3)}) { o = vec4(0.0); return; }
  vec3 dir = rayOf(xy);
  // march: to where the dome (shrunk by more than anything stands off the wall) is left behind, only the tube can be hit; then everything
  float t = 0.05, al = 0.0;
  vec3 oc = -C1;
  float bq = dot(oc, dir), cq = dot(oc, oc) - (R1 - 1.6) * (R1 - 1.6), t0 = -bq + sqrt(max(bq * bq - cq, 0.0));
  bool hit = false;
  for (int i = 0; i < 48; i++) {
    float d = tubeD(dir * t, al);
    if (d < 0.0008 * t) { hit = true; break; }
    t += d;
    if (t > t0) break;
  }
  if (!hit) {
    // (the tube's own step may have carried past the dome's edge: the full march starts no farther than it)
    t = min(t, t0);
    for (int i = 0; i < 200; i++) {
      float d = sdf(dir * t);
      if (d < 0.0006 * t || t > 14.0) break;
      t += d * 0.6;
    }
  }
  vec3 p = dir * t;
  vec2 e = vec2(1.0, -1.0) * 0.004;
  vec3 n = normalize(e.xyy * sdf(p + e.xyy) + e.yyx * sdf(p + e.yyx) + e.yxy * sdf(p + e.yxy) + e.xxx * sdf(p + e.xxx));

  // what was hit
  float wd = wallD(p), vd = vxD(p), cd = castD(p), ld = liqD(p), td = tubeD(p, al);
  float rest = min(min(wd, vd), min(cd, ld));
  bool isTube = td <= rest + 0.002, isCast = !isTube && cd < 0.02, isLiq = !isTube && ld < 0.01;
  float vx = isTube ? 0.0 : 1.0 - sst(0.0, 0.12, vd);
  float blue = isTube ? 0.0 : pow(sst(0.03, 0.6, max(wd, 0.0)), 0.8) * vx * (1.0 + 0.3 * uGlue);

  // a fine relief, read as a bump (detail fades with distance)
  float nearF = sst(5.0, 2.5, t) * sst(0.25, 0.6, dot(n, -dir));
  float bump = (isTube || isCast) ? 0.0 : 0.0035 * nearF * (1.0 - 0.8 * vx);
  vec3 gb = wFineGrad(p) * bump;
  vec3 N = normalize(n - (gb - n * dot(gb, n)));

  // ---- albedo
  vec3 A = MUC * (1.0 + 0.10 * wBig(vec3(xy * 4.0, 2.0)));
  A.g *= 1.0 + 0.06 * wMid(vec3(xy * 2.0, 5.0));
  A = mix(A, CREST, 0.18 * sst(0.08, 0.26, isTube ? 0.0 : disp(p)));
  A = mix(A, VPALE, 0.10 * vx);
  A = mix(A, VBLUE, 0.62 * min(blue, 1.0));
  A *= 1.0 - 0.25 * uGlue * vx;
  // red spots on the summits
  float sp = 0.0;
  for (int i = 0; i < ${SPOTS}; i++) { vec4 s = uSpot[i]; if (s.w > 0.0) sp = max(sp, s.w * (1.0 - sst(0.55, 1.0, length(xy - s.xy) / s.z))); }
  A = mix(A, RED, 0.9 * clamp(sp * uRed, 0.0, 1.0) * vx);
  // the bleed: staining round the tear, blood running off toward the pool, the wall wet above it, the pool itself
  float bl = 0.0, film = 0.0, lq = isLiq ? 1.0 : 0.0;
  if (uBleed > 0.001) {
    vec2 s = uTrail.xy, ed = uTrail.zw, ab = ed - s, ap = xy - s;
    float u = clamp(dot(ap, ab) / dot(ab, ab), 0.0, 1.0);
    vec2 perp = normalize(vec2(-ab.y, ab.x));
    float off = dot(ap - ab * u, perp) - 0.03 * sin(u * 7.0 + 1.0);
    float w = 0.04 * (0.5 + 0.9 * u) * clamp(1.0 + 0.3 * wMid(vec3(xy * 30.0, 3.0)), 0.7, 1.3);
    float along = length(ap - ab * u);
    bl = isTube ? 0.0 : (1.0 - sst(0.8, 1.05, abs(off) / w)) * step(along, 0.25) * uBleed;
    float st = (1.0 - sst(0.0, 0.32, length(vec2(ap.x, ap.y * 0.7)))) * sst(0.0, 1.3, wMid(vec3(xy * 12.0, 7.0)));
    A = mix(A, STAIN, 0.55 * clamp(st, 0.0, 0.6) * uBleed);
    if (!isTube && !isLiq) film = sst(-0.45, -0.05, dot(p, G) - poolLevel()) * 0.6;
  }
  bl = max(bl, max(lq, film));
  A = mix(A, BLOOD, bl);
  A = mix(A, THIN, 0.6 * clamp(4.0 * bl * (1.0 - bl), 0.0, 1.0));
  A = mix(A, SWIRL, 0.5 * lq * sst(0.2, 1.2, wMid(vec3(xy * 6.0, 9.0))));
  if (isCast) A = GLUE;
  N = normalize(mix(N, n, bl));

  // ---- light
  vec3 L = LIGHT - p;
  float dist = length(L);
  L /= dist;
  vec3 V = -dir, H = normalize(L + V);
  float ndl = clamp(dot(N, L), 0.0, 1.0), ndh = clamp(dot(N, H), 0.0, 1.0);
  float fall = pow(3.9 / dist, 2.0);
  vec3 col;
  if (isTube) {
    float bend = sst(4.2, 4.6, al), rib = 0.5 + 0.5 * cos(al * 6.2831853 / 0.35);
    float marks = max(1.0 - sst(0.012, 0.03, abs(al - 0.75)), 1.0 - sst(0.012, 0.03, abs(al - 2.6)));
    marks = max(marks, 1.0 - sst(0.07, 0.10, abs(al - 0.12)));
    vec3 tb = mix(mix(TUBE, BEND, bend), BAND, marks);
    float gloss = (1.0 - bend) * (0.9 * pow(ndh, 120.0) + 0.25 * pow(ndh, 12.0)) + bend * 0.10 * pow(ndh, 18.0) * (0.7 + 0.3 * rib);
    col = (tb * pow(ndl, 1.3) + gloss * 0.9) * fall;
  } else {
    float wrap = clamp((dot(N, L) + 0.35) / 1.35, 0.0, 1.0), sss = clamp(wrap - ndl, 0.0, 1.0);
    vec3 tint = mix(vec3(1.0, 0.28, 0.22), vec3(0.55, 0.45, 0.8), clamp(blue, 0.0, 1.0));
    col = A * pow(ndl, 1.1) + A * tint * 0.55 * sss + A * 0.012;
    float wet = 0.55 + 0.45 * sst(-0.6, 0.6, wMid(vec3(xy * 22.0, 4.0)));
    float spec = (1.4 * pow(ndh, 900.0) * wet + 0.10 * pow(ndh, 60.0)) * (1.0 + 1.5 * bl + 0.6 * vx);
    spec *= isCast ? 0.4 : 1.0;
    spec += lq * (2.5 * pow(ndh, 2000.0) + 0.06 * pow(ndh, 25.0));
    col = (col + spec * GLINT) * fall;
    float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
    col += lq * fres * 0.9 * SHEEN * (0.4 + 0.6 * fall);
    // the tube's contact shadow on the cardia
    col *= 1.0 - 0.45 * exp(-max(td, 0.0) / 0.18);
  }
  // ---- exposure, the display's curve, the lens's vignette
  col = col * 1.9 / (1.0 + col * 1.9) * 1.12;
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  col *= 1.0 - 0.18 * sst(0.7, 1.0, r0);
  o = vec4(col, 1.0);
}
`;
}

/** The vertex stage: the esophagus's own full-screen triangle. */
export const GASTRIC_VS = ENDO_VS;
/** The program as the ?gl list and the compile test take it (gl-auto.ts: a raw program, given to WebGL as it stands). */
export const GL_PROGRAMS = [{ name: 'gastric field', vs: GASTRIC_VS, fs: gastricShaderSource(), raw: true }];
