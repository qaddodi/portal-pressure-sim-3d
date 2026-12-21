// The GLSL both vessel programs read, written once: the tube's (vessels/shaders.ts VESSEL_VS and VESSEL_FS) and the junction skin's (vessels/skin/shaders.ts SKIN_VS and SKIN_FS). A skin blends its arms' live widths,
// colours, fades and highlight, so the rules it blends must be the tube's own: a copy would drift, and the seam between an arm's tube and its skin would show it (rebuild-3d/junction-skin-spec.md sections 4.6 to 4.8).
//
// A chunk is a piece of GLSL spliced exactly where it stood, so the assembled VESSEL_VS and VESSEL_FS are byte for byte what they were before the move (tests/glsl-shared.test.ts holds them to a snapshot).
// A chunk names the uniforms it reads; the program that includes it declares them. The JS functions return an EXPRESSION (a string) for a rule that is one line at its call sites, in the caller's own variable names.
import { CHEV, CHEV_INK_ROW, CHEV_LEVEL_MIN } from '../blood/chevron-glsl.ts';
import { CEL_STYLE } from '../cel-style.ts';
import { glslNum as F } from '../cel-glsl.ts';
import { CIRC_INK_K, TAPER_FROM, TAPER_TO } from './cel-ink.ts';
import { GLOW_GATE_T, GLOW_LIFT } from '../glow.ts';
import { STREAM_FLOOR, STREAM_SOFT_EDGE } from '../lenses/stream-melt.ts';
import { LENS_PROFILE_GLSL } from '../lenses/profile-rows.ts';

/** swellOf(idx, bD, kind): a vessel's live width against the one its tube was built at (the engine's diameter by the figure's rule). Reads: useData, vdata, vdataSize. */
export const SWELL_OF_GLSL = /* glsl */ `// a vessel's live width against the one its tube was built at (the engine's diameter by the figure's rule), as the body of main() reads it for this vessel
float swellOf(float idx, float bD, float kind) {
  if (useData < 0.5 || kind > 1.5) return 1.0;
  ivec2 tm = ivec2(int(mod(idx, vdataSize.x)), int(floor(idx / vdataSize.x)));
  float dm = texelFetch(vdata, tm, 0).b;
  float m1 = 1.3 * max(2.6, 2.0 * pow(max(dm, 0.1), 0.72)), m0 = 1.3 * max(2.6, 2.0 * pow(max(bD, 0.1), 0.72));
  if (kind > 0.5) { m1 = max(1.8, m1 * 0.5); m0 = max(1.8, m0 * 0.5); }
  return clamp(m1 / m0, 0.2, 8.0);
}`;

/** lensOfAt(lensIx, u, grad, lanes, mode, pal, across): the colour of one lens set at the place u along a vessel's ramp; .a says whether the lens colours it. Reads: lensUse, lensSmooth. The tail (the colour held to 55 % along, then eased into the end) is each texture's own: its ends' alpha is 2 (lenses/model.ts TAIL_ON). */
export const LENS_OF_AT_GLSL = /* glsl */ `// the colour of one lens set at this pixel; .a says whether the lens colours this vessel (0: it keeps its tone)
float lensAcrossFw = 0.0;   // fwidth of the lane position (across * 0.5 + 0.5): set by main BEFORE its first discard, because a derivative after a discard is garbage on a device that drops the lane
${LENS_PROFILE_GLSL}
// The streams of a lane lens melt into each other across the vessel (stream-melt.ts, the same rule as lobule/ink.ts pickStream).
// c: the lanes' cumulative edges. f: the place across (0 one wall .. 1 the other). lab: the five streams' colours in OKLab
// (lenses/field.ts writes the palette so: laneColA/B). Each stream's coverage under a gaussian of STREAM_SOFT_EDGE; the streams
// that are there never narrower than STREAM_FLOOR; each next stream blended into what stands so far in a STRAIGHT LINE in OKLab, never round the
// hue circle: round the circle, orange to violet passed through yellow, green, cyan and blue, a rainbow on every border (Mohammad's capture, 14 Dec;
// the design lead's ruling). A border between two streams shows only those two colours.
// (tanh's argument is clamped: past about 10 it is 1 to float precision, and an unclamped tanh of a big number is NaN on SwiftShader and some drivers, which turned every mixed vein black)
float streamPhi(float x) { return 0.5 * (1.0 + tanh(clamp(0.7978846 * (x + 0.044715 * x * x * x), -15.0, 15.0))); }
vec3 streamSrgb(vec3 o) {
  vec3 q = vec3(o.x + 0.3963377774 * o.y + 0.2158037573 * o.z,
    o.x - 0.1055613458 * o.y - 0.0638541728 * o.z,
    o.x - 0.0894841775 * o.y - 1.2914855480 * o.z);
  q = q * q * q;
  vec3 l = vec3(4.0767416621 * q.x - 3.3077115913 * q.y + 0.2309699292 * q.z,
    -1.2684380046 * q.x + 2.6097574011 * q.y - 0.3413193965 * q.z,
    -0.0041960863 * q.x - 0.7034186147 * q.y + 1.7076147010 * q.z);
  l = clamp(l, 0.0, 1.0);
  return clamp(mix(12.92 * l, 1.055 * pow(max(l, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), l)), 0.0, 1.0);
}
vec3 streamMelt(vec4 c, float f, vec3 lab[5]) {
  float sh[5];
  sh[0] = c.x; sh[1] = c.y - c.x; sh[2] = c.z - c.y; sh[3] = c.w - c.z; sh[4] = 1.0 - c.w;
  float sum = 0.0;
  for (int i = 0; i < 5; i++) { sh[i] = max(sh[i], 0.0); sum += sh[i]; }
  if (sum < 1e-6) return streamSrgb(lab[4]);
  for (int i = 0; i < 5; i++) sh[i] /= sum;
  for (int i = 0; i < 5; i++) {
    float v = sh[i];
    if (v <= 0.004 || v >= ${STREAM_FLOOR.toFixed(2)}) continue;
    int big = 0;
    for (int j = 1; j < 5; j++) if (sh[j] > sh[big]) big = j;
    float need = ${STREAM_FLOOR.toFixed(2)} - v;
    if (sh[big] - need >= ${STREAM_FLOOR.toFixed(2)}) { sh[big] -= need; sh[i] = ${STREAM_FLOOR.toFixed(2)}; }
  }
  int first = 0, last = 4;
  for (int i = 0; i < 4; i++) if (first == i && !(sh[i] > 1e-9)) first = i + 1;
  for (int i = 4; i > 0; i--) if (last == i && i > first && !(sh[i] > 1e-9)) last = i - 1;
  float lo = -1000.0, edge = 0.0, tot = 0.0;
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    edge += sh[i];
    if (i < first || i > last) continue;
    if (i == first) lo = -1000.0;
    float hi = i == last ? 1000.0 : edge;
    float cov = streamPhi((hi - f) / ${STREAM_SOFT_EDGE.toFixed(2)}) - streamPhi((lo - f) / ${STREAM_SOFT_EDGE.toFixed(2)});
    lo = hi;
    if (cov <= 1e-6) continue;
    vec3 o = lab[i];
    if (tot == 0.0) { acc = o; tot = cov; continue; }
    float t = cov / (tot + cov);
    tot += cov;
    acc = mix(acc, o, t);
  }
  return streamSrgb(acc);
}
vec4 lensOfAt(float lensIx, float u, sampler2D grad, sampler2D lanes, float mode, vec3 pal[5], float across) {
  if (mode < 0.5 || lensUse < 0.5) return vec4(0.0);
  ivec2 i0 = ivec2(int(lensIx), 0), i1 = ivec2(int(lensIx), 1);
  vec4 g0 = texelFetch(grad, i0, 0), g1 = texelFetch(grad, i1, 0);
  if (g0.a + g1.a < 0.5) return vec4(0.0);
  float t = g1.a > 1.5 ? smoothstep(0.55, 1.0, u) : u;
  if (mode < 1.5) {
    // a stent's colour runs along it as its own profile (the card's graph: the fast section at the waist), not as a blend of its ends
    vec4 pr = lensProfileAt(grad, int(lensIx), u);
    if (pr.a > 0.5) return pr;
    if (lensSmooth > 0.5) {
      // the ramp's own colours along the vessel (model.ts: the pressure a third and two thirds of the way along), so a vessel that crosses a threshold passes through amber and not through a blend of its ends
      vec3 g2 = texelFetch(grad, ivec2(int(lensIx), 2), 0).rgb, g3 = texelFetch(grad, ivec2(int(lensIx), 3), 0).rgb;
      float x = t * 3.0;
      return vec4(x < 1.0 ? mix(g0.rgb, g2, x) : (x < 2.0 ? mix(g2, g3, x - 1.0) : mix(g3, g1.rgb, x - 2.0)), 1.0);
    }
    return vec4(mix(g0.rgb, g1.rgb, t), 1.0);
  }
  vec4 c = mix(texelFetch(lanes, i0, 0), texelFetch(lanes, i1, 0), t);
  return vec4(streamMelt(c, across * 0.5 + 0.5, pal), 1.0);
}
// the lens colour a flow HEAD is judged by (its tone, one per head): a lane lens runs its lanes across the vessel and a head spans several, so the pixel's own lane would turn one head cream on one lane and dark on the next,
// a head cut in two, its tip black on a teal lane (Mohammad, 24 Nov: chevrons hiding behind joints). The head is judged by the lane at the vessel's middle, where it stands. A ramp lens has no lanes: the pixel's own colour, as ever.
vec4 lensHeadAt(float lensIx, float u, sampler2D grad, sampler2D lanes, float mode, vec3 pal[5], vec4 pixelLens) {
  if (mode < 1.5) return pixelLens;
  float keep = lensAcrossFw; lensAcrossFw = 0.0;
  float middle = 0.0;   // (the lane under the head's axis)
  vec4 c = lensOfAt(lensIx, u, grad, lanes, mode, pal, middle);
  lensAcrossFw = keep;
  return vec4(c.rgb, max(c.a, 0.0) * step(0.5, pixelLens.a));
}`;

/** chevCreamOf(la, grad, mode, idx, col, raw): the flow heads' tone on a vessel (its lens index `idx`, its own colour `col`, `raw` the set's lensRaw) under one lens set. Used by flowHeads below, so the tube and the skin's arms read one rule. Reads: chevCreamSoft (blood/chevron-glsl.ts), celTubeBase. */
export const CHEV_CREAM_GLSL = /* glsl */ `// the flow heads' tone on a vessel under one lens set (1 cream .. 0 dark ink): the vessel's latched, eased ink from the fifth row of the colour texture (lenses/chevron-ink.ts) where the lens runs a colour along it (la.a, a set of
// colours and not lanes), else the short eased step on the colour it is drawn in
float chevCreamOf(vec4 la, sampler2D grad, float mode, float idx, vec3 col, float raw) {
  if (la.a > 0.5 && mode < 1.5) return smoothstep(0.0, 1.0, texelFetch(grad, ivec2(int(idx), ${CHEV_INK_ROW}), 0).r);
  float rawKeep = tubeRawK;
  tubeRawK = la.a * raw;   // (this set's colour is the pressure ramp: drawn as authored, cel-glsl.ts tubeRawK)
  float cr = chevCreamSoft(celTubeBase(mix(col, la.rgb, la.a)));
  tubeRawK = rawKeep;
  return cr;
}`;

/** The ink's own colour on a body colour `base` (a GLSL expression): the look's casing ink taken INK_OWN of the way to a deep tone of the vessel's own colour (never black, never white). Reads: inkColor, tubeDark, celTubeBase. */
export const inkColourGlsl = (base: string): string =>
  `mix(inkColor, celTubeBase(${base}) * mix(${F(CEL_STYLE.TUBE.INK_TONE)}, ${F(CEL_STYLE.TUBE.INK_TONE_DARK)}, tubeDark), ${F(CEL_STYLE.TUBE.INK_OWN)})`;

/** The glow mask's weight (a GLSL expression) for a pick weight `hi`: eased, and taken away by the Circuit's change: glow.ts glowWeight. Reads: circT. */
export const glowWeightGlsl = (hi: string): string => `(smoothstep(0.0, 1.0, ${hi}) * (1.0 - smoothstep(0.0, ${F(GLOW_GATE_T)}, circT)))`;

/** The halo's colour (a GLSL expression) on a body colour `base`: the vessel's own colour as drawn, lifted toward white on the dark looks. Reads: tubeDark, celTubeBase. */
export const glowToneGlsl = (base: string): string => `mix(celTubeBase(${base}), vec3(1.0), ${F(GLOW_LIFT)} * tubeDark)`;

/** The ink line's width in CSS px (a GLSL expression) for a lumen of `rCss` CSS px of radius: LINE_R of it held between LINE_MIN and LINE_MAX, thinned with a hairline lumen (cel-ink.ts inkTaper, judged on `taperR`).
 *  `art` (a GLSL float expression, 0 a vein, 1 an artery; default none) is the artery's wall: the line INK_K times as heavy, held to LINE_MAX, easing in with the same taper (cel-ink.ts inkWidthCss). Without it the expression is the vein's, unchanged. */
export const inkPxGlsl = (rCss: string, taperR: string, art?: string): string => {
  const base = `clamp(${F(CEL_STYLE.LINE_R)} * ${rCss}, ${F(CEL_STYLE.LINE_MIN)}, ${F(CEL_STYLE.LINE_MAX)}) * smoothstep(${F(TAPER_FROM)}, ${F(TAPER_TO)}, ${taperR})`;
  return art === undefined ? base : `min(${F(CEL_STYLE.LINE_MAX)}, ${base} * (1.0 + ${F(CEL_STYLE.ARTERY.INK_K - 1)} * (${art}) * smoothstep(${F(TAPER_FROM)}, ${F(TAPER_TO)}, ${taperR})))`;
};

/** The figure's units under one CSS pixel at clip depth `w` (a GLSL expression): w * 2 / (res.y * the projection's y scale), times `scale` (the figure's units in one scene unit here, vU). Reads: res. */
export const wpcGlsl = (w: string, projY: string, scale: string): string => `${w} * 2.0 / (res.y * ${projY}) * ${scale}`;

/** A head's arc is taken ON THE SCREEN, along the tube's screen heading over its foreshortening |h.xy| (a tube tilted out of the screen no longer bows its heads by R x tan(tilt); tube and skin share it). The foreshortening is held to HEAD_FORE_MIN in the
 *  division, and a head fades out as it falls from HEAD_FORE_TO (whole) to HEAD_FORE_FROM (gone): a tube end-on has no heading to place a head by. */
/** A fade whose end (or start) alpha is under this goes to nothing: its outline fades with it (vessels/shaders.ts). */
export const VANISH_BELOW = 0.05;
export const HEAD_FORE_MIN = 0.25, HEAD_FORE_FROM = 0.12, HEAD_FORE_TO = 0.3;

/** A plain tube owns every head it draws: chevOwn(sc) is 1 for the head whose centre stands at arc `sc`. A junction skin defines its own (skin/shaders.ts), the arm's share of the head's
 *  centre, before CHEV_ONE_GLSL. */
export const CHEV_OWN_PLAIN_GLSL = /* glsl */ `float chevOwn(float sc) { return 1.0; }`;

/** chevOne (one vessel's heads placed by a stream's pattern) and chevOrange: the tube's rule, written once so the skin's per-arm heads are the tube's own. Reads: chevKeep, chevHw,
 *  chevSize, chevAlpha, chevRing, chevHead (CHEVRON_GLSL) and chevOwn (the program defines it before this chunk: a tube's is 1, a skin's is its arm's share of the head's centre). */
export const CHEV_ONE_GLSL = /* glsl */ `// One vessel's heads placed by a stream's pattern (veins-gl.js chevOne): se = A + B s is the vessel's arc along that stream (B = 1, se = s for its own), Dm the stream's distance. The
// spacing is the zoom's, by the arc a head takes here (B), so a parcel that slows on entering a vessel bunches up as the blood does. ends: the weights of a link at the vessel's from and
// to end (above 0: a chained end, through which the heads run on instead of fading). Returns the head's coverage and its rim, already faded by its place and its lattice.
float chevCentreArc = 0.0;   // the arc (figure units) of the centre of the head the last chevOne call looked at: a skin hands a whole head to the one arm that owns its centre
vec2 chevOne(float s, float Lw, float se, float Bm, float Dm, float vd, float rv, vec2 ends, float R, float across, float wpc, float Pt, float px) {
  float lv = max(${F(CHEV_LEVEL_MIN)}, log2(Pt * max(abs(Bm), 0.05) / 28.0));
  float n0 = floor(lv), P = 28.0 * exp2(n0);
  float j = floor((se - Dm) / P + 0.5);
  float x = (se - (Dm + j * P)) / (abs(Bm) < 0.05 ? (Bm < 0.0 ? -0.05 : 0.05) : Bm), sc = s - x;
  chevCentreArc = sc;
  float kp = chevKeep(j, n0, lv);
  float hw = chevHw(R, wpc) * chevSize(kp), L = ${(2 * CHEV.LEN_OF_W).toFixed(1)} * hw;   // (a head is 6 CSS px tall from a tube 6 px across, as tall as the tube on a narrower one)
  if (abs(x) > (0.6 + 0.4 * rv) * L + 0.15 * hw + 4.0 * px) return vec2(0.0);
  // WHO MAY DRAW THIS HEAD (chevOwn: 1 on a plain tube; a junction skin's arm gives the share of the head's centre the arm wins, 0 at a tie): a head no arm owns shrinks and goes like a head
  // leaving the lattice, never a half-strength copy
  float own = chevOwn(sc);
  if (own < 1.0) { kp = min(kp, own); hw = chevHw(R, wpc) * chevSize(kp); L = ${(2 * CHEV.LEN_OF_W).toFixed(1)} * hw; }
  float lo = 0.6 * L, ramp = max(2.0 * L, 0.12 * Pt);
  float a0 = sc < lo ? 0.0 : smoothstep(lo, lo + ramp, sc), a1 = Lw - sc < lo ? 0.0 : smoothstep(lo, lo + ramp, Lw - sc);
  float fade = min(mix(a0, 1.0, clamp(ends.x, 0.0, 1.0)), mix(a1, 1.0, clamp(ends.y, 0.0, 1.0))) * chevAlpha(kp);
  if (fade <= 0.0) return vec2(0.0);
  float dir = vd != 0.0 ? sign(vd) : (rv > 0.5 ? -1.0 : 1.0);
  return chevHead(dir * x, abs(across) * R, hw, px, chevRing(wpc, px), rv) * fade;
}
float chevOrange(vec3 c) {
  return smoothstep(0.35, 0.55, c.r - c.b) * smoothstep(0.65, 0.8, c.r) * smoothstep(0.25, 0.35, c.g) * (1.0 - smoothstep(0.62, 0.78, c.g));
}`;

/**
 * THE FLOW MARKS of one vessel at one pixel, written once: the tube (vessels/shaders.ts) calls it with its own arc and the skin (skin/shaders.ts) calls it once per ARM with that arm's arc, so a head is the same code on both
 * (the chevrons and the stream chain's routes are drawn by this function and nowhere else).
 *   flowHeads(across, acrossW, s, Lw, vR, wpc, pxArc, lensI, flowAmt, endK, la, lb, col, base)   the heads, premultiplied (rgb, coverage); endK the tube's end fade (1 where nothing buries the end), la/lb the lens colours of the two sets at this pixel, col the vessel's own colour, base the colour it is drawn in.
 * Reads: streamTex, chainTex, markDark, markLight, markRev, lensMix, lensModeA/B, lensRawA/B, lensGradA/B, and chevOne, chevOrange, chevInk, chevCreamOf, CHEV_RIM.
 */
export const FLOW_MARKS_GLSL = /* glsl */ `vec4 flowHeads(float across, float acrossW, float s, float Lw, float vR, float wpc, float pxArc, float lensI, float flowAmt, float endK, vec4 la, vec4 lb, vec3 col, vec3 base) {
  if (flowAmt <= 0.001 || vR <= 0.0) return vec4(0.0);
  vec4 stm = texelFetch(streamTex, ivec2(int(lensI), 0), 0);
  float Dm = stm.x, vd = stm.y, rv = stm.z;
  float R = max(vR, 0.3);
  float px = clamp(pxArc, 0.15 * wpc, 1.5 * wpc);   // (held to a CSS pixel: at a grazing silhouette the arc's derivative runs away and would smear a head)
  float Pt = ${F(CHEV.PITCH_PX)} * wpc;
  vec4 c4 = texelFetch(chainTex, ivec2(int(lensI), 0), 0), c5 = texelFetch(chainTex, ivec2(int(lensI), 1), 0);
  vec2 ch = vec2(0.0);
  float scOwn = s;
  if (c4.w < 1.0) { ch = chevOne(s, Lw, s, 1.0, Dm, vd, rv, c5.xy, R, across, wpc, Pt, px); scOwn = chevCentreArc; }
  if (c4.w > 0.0) {
    float rootD = texelFetch(streamTex, ivec2(int(c4.x + 0.5) - 1, 0), 0).x;
    vec2 cc = chevOne(s, Lw, c4.y + c4.z * s, c4.z, rootD, vd, rv, c5.xy, R, across, wpc, Pt, px);
    ch = c4.w >= 1.0 ? cc : mix(ch, cc, c4.w);
    chevCentreArc = c4.w >= 1.0 ? chevCentreArc : mix(scOwn, chevCentreArc, c4.w);
  }
  // heads are on every tube down to about 4 CSS px across (R 1.5 px: the spacing never depends on the width), and are cut at the wall (never on the ink)
  float fade = endK * flowAmt * smoothstep(${F(CHEV.MIN_R_PX)} * wpc, ${F(CHEV.MIN_R_PX + 0.6)} * wpc, R) * (1.0 - smoothstep(1.0, 1.0 + acrossW, abs(across)));
  fade *= mix(0.3, 1.0, smoothstep(0.5, 3.0, abs(vd)));
  if (fade <= 0.0 || ch.x + ch.y <= 0.0) return vec4(0.0);
  float origin = mix(lensModeA > 1.5 ? 1.0 : 0.0, lensModeB > 1.5 ? 1.0 : 0.0, lensMix);
  // one flat tone for the head, never a grey halfway: dark ink on a light lumen, cream on a dark one. The tone is the VESSEL's own latched, eased value (lenses/chevron-ink.ts), read from the lens texture's fifth row
  float rk = rv * (1.0 - origin), warm = rk * chevOrange(base);
  float cream = mix(chevCreamOf(la, lensGradA, lensModeA, lensI, col, lensRawA), chevCreamOf(lb, lensGradB, lensModeB, lensI, col, lensRawB), lensMix);
  vec3 core = mix(mix(chevInk(cream, markDark, markLight), markRev, rk), markLight, warm);   // (the one chevron's tone: blood/chevron-glsl.ts)
  float ar = clamp(ch.y * 0.75 * fade, 0.0, 1.0), ac = clamp(ch.x * fade, 0.0, 1.0);
  return vec4(core * ac + CHEV_RIM * ar * (1.0 - ac), ac + ar * (1.0 - ac));   // (the head's outline is always the dark ink: a flat head with a dark line, never a pale ring)
}`;

/** A vessel's width on the map (map units, before the boost's floor on the screen) of this kind and diameter (width.ts circuitWidthMap). Reads: circBoost. Spliced exactly where it stood in vessels/shaders.ts. */
export const CIRC_WIDTH_OF_GLSL = /* glsl */ `float circWidthOf(float d, float kind) {
  if (kind > 1.5) return 8.0 * circBoost;
  if (kind > 0.5) return 3.0;
  return clamp(1.3 * max(2.6, 2.0 * pow(max(d, 0.1), 0.72)) * 0.95, 6.0, 15.0) * circBoost;
}`;

/** The tie's pinch of a divided vein's stump: the share of its width the tie takes off, and the Gaussian's width (figure units). One source for the shader and divide.ts. */
export const PINCH_K = 0.28, PINCH_W = 3.2;
/** The stump of a divided vein as a share of the radius at arc `a` (units from its cut end, stump.w), `R` the radius there. Reads: stump. Spliced exactly where it stood in vessels/shaders.ts. */
export const STUMP_K_GLSL = /* glsl */ `float stumpK(float a, float R) {
  float q = clamp((a - stump.x) / max(R, 1e-3), 0.0, 1.0);
  float pq = (a - stump.y) / ${F(PINCH_W)};
  return max(sqrt(max(0.0, 1.0 - (1.0 - q) * (1.0 - q))), 0.02) * (1.0 - ${F(PINCH_K)} * stump.z * exp(-pq * pq));
}`;

/** A free end in the Circuit is round: the pixels outside a half circle at the end are carved away. Reads: circT, circCap, vUv, len, vU, vCen, projY, vR, inkOn. Spliced exactly where it stood in vessels/shaders.ts. */
export const CAP_CARVED_GLSL = /* glsl */ `float capInkW(out float wpc) {   // the line's width at a free end, as the vertex stage's is (the same clamp, at the axis's depth)
  wpc = ${wpcGlsl('vCen.z', 'projY', 'vU')};
  float rCss = vR / max(wpc, 1e-6), art = ${F(CEL_STYLE.ARTERY.INK_K - 1)} * (1.0 - lensUse) * smoothstep(${F(TAPER_FROM)}, ${F(TAPER_TO)}, rCss);
  float w = clamp(${F(CEL_STYLE.LINE_R)} * rCss, ${F(CEL_STYLE.LINE_MIN)}, ${F(CEL_STYLE.LINE_MAX)}) * (1.0 + art);
  return min(${F(CEL_STYLE.LINE_MAX)}, w) * mix(1.0, ${F(CIRC_INK_K)}, circT) * wpc * inkOn;
}
bool capCarved(float across) {
  float k = smoothstep(0.7, 1.0, circT);
  if (k <= 0.0 || circCap.x + circCap.y < 0.5) return false;
  if ((circCap.x > 0.5 && vUv.x < 1.0e-5) || (circCap.y > 0.5 && vUv.x > 0.99999)) return true;   // (the dome past the end is not drawn: the end is carved round on the tube itself)
  float dd = 1e9;
  if (circCap.x > 0.5) dd = vUv.x * len * vU;
  if (circCap.y > 0.5) dd = min(dd, (1.0 - vUv.x) * len * vU);
  float wpc, ink = capInkW(wpc);
  float R = (vR + ink) * k, a = dd + ink * k;
  if (a >= R) return false;
  float q = 1.0 - a / R;
  return across * across + q * q > 1.0;
}
float capInk(float across) {   // the line that runs round the carved end
  float k = smoothstep(0.7, 1.0, circT);
  if (k <= 0.0 || circCap.x + circCap.y < 0.5) return 0.0;
  float dd = 1e9;
  if (circCap.x > 0.5) dd = vUv.x * len * vU;
  if (circCap.y > 0.5) dd = min(dd, (1.0 - vUv.x) * len * vU);
  float wpc, ink = capInkW(wpc);
  float R = vR + ink, a = dd + ink;
  if (a >= R) return 0.0;
  float q = 1.0 - a / R, d = (sqrt(across * across + q * q) * R - vR) / max(wpc, 1e-6) * dpr;
  return smoothstep(-0.5, 0.5, d) * k;
}`;

/** The suture's thread and its edge, on every look: a pale thread and its dark edge. One declaration for the tube's marks (PROCEDURE_MARKS_GLSL) and the welded ends' suture (vessels/suture.ts). */
export const THREAD_GLSL = /* glsl */ `const vec3 THREAD = vec3(0.953, 0.918, 0.816), THREAD_EDGE = vec3(0.145, 0.133, 0.20);`;

/** seamStitch(A, B, sl, aa, rr, fwAcr): the running stitch at a surgical shunt's sewn end (suture-marks.js seamDashes) at one place: `A`, `B` the seam as seams.ts gives it (the distance in from the end as a quartic in the place across; how many dashes, one dash, one dash and its gap),
 *  `sl` the distance in from the end (figure units), `aa` the place across the shunt (-1..1, the shader's `across`), `rr` the lumen's half width (figure units), `fwAcr` the screen derivative of `aa`. Returns the thread's coverage (x) and its halo's (y). A function of its own, so the tube's marks and the
 *  suture a welded end wears (vessels/suture.ts: the skin has cut the tube's own away) are the one rule. A function of no uniform: it declares none. */
export const SEAM_STITCH_GLSL = /* glsl */ `// the running stitch at a sewn end: the thread's coverage (x) and its halo's (y) at the distance sl in from the end and the place aa across (one rule for the tube's marks and a welded end's suture)
// the one thread profile, every stitch and every tie (figure units from the thread's axis): the pale core, and the dark edge around it
float threadCore(float d) { return 1.0 - smoothstep(0.30, 0.52, d); }
float threadEdge(float d) { return 1.0 - smoothstep(0.62, 1.05, d); }
vec2 seamStitch(vec4 A, vec4 B, float sl, float aa, float rr, float fwAcr) {
  // slanted bites (Mohammad's pick B, 28 Nov): six short stitches that cross the seam, each leaned along it,
  // a flat thread with a crisp ink outline (cel shaded: hard edge, one pixel of smoothing). Sized by the lumen's half width.
  float R = max(rr, 0.3), pw = clamp(fwAcr * R * 0.75, 0.02, 0.3), rc = 0.07 * R, re = 0.06 * R, hf = 0.27 * R, cov = 0.0, ink = 0.0;
  vec2 p = vec2(sl, aa * R);
  float k0 = floor((aa + 0.9) / 0.3);
  for (int i = -1; i <= 1; i++) {
    float ac = -0.75 + 0.3 * clamp(k0 + float(i), 0.0, 5.0);
    float s0 = A.x + ac * (A.y + ac * (A.z + ac * (A.w + ac * B.x)));
    float ds = A.y + ac * (2.0 * A.z + ac * (3.0 * A.w + ac * 4.0 * B.x));
    vec2 T = normalize(vec2(ds, R)), Nn = vec2(T.y, -T.x), d = normalize(Nn + 0.55 * T), q = p - vec2(s0, ac * R);
    float dist = length(q - d * clamp(dot(q, d), -hf, hf));
    // (where the seam runs nearly along the vein, its stitches ease out: no stray streak)
    float ok = 1.0 - smoothstep(2.2, 2.8, abs(ds) / R);
    cov = max(cov, ok * (1.0 - smoothstep(rc - pw, rc + pw, dist)));
    ink = max(ink, ok * (1.0 - smoothstep(rc + re - pw, rc + re + pw, dist)));
  }
  float dsh = 1.0 - smoothstep(0.93, 0.99, abs(aa));
  return vec2(cov * dsh, ink * dsh);
}`;

/** The stent in the Circuit, the surgical stitches, the stump's tie and the wedge's amber column, painted on the tube (a part of main, in its own locals: c, across, pxArc, fwPx, fwTh, fwAcr, inkT; with braidU, inkColor, inkColorCirc, stentU, stentWire, stentGoldC, seamA, seamB, stump, wedge, wedgeD, wedgeCol, circT, len, vU, vR, vR0, vArcLen, vUv, and what the stent's heading needs). Spliced exactly where it stood in vessels/shaders.ts. */
export const PROCEDURE_MARKS_GLSL = /* glsl */ `  ${THREAD_GLSL}   // (a pale suture and its dark edge, on every look)
  // the stent in the Circuit (the map draws it on the shunt's lane): the bare open cells (rings of five crowns, alternate ones turned half a crown), the gold band where the
  // graft starts, the nested rings along the graft and the graft's faint sleeve, all sized by the lumen (a twelfth of its half width is the mocks' unit, stent-build.ts), eased in with the morph
  if (stentU.x > 0.001 && circT > 0.001 && vUv.x > stentU.y && vUv.x < stentU.z) {
    float kS = stentU.x * circT, Lw = vArcLen * vU, s = vUv.x * Lw, un = max(vR0, 0.3) / 12.0, s0 = stentU.y * Lw, sE = stentU.z * Lw, sB = s0 + stentU.w * vR0;
    // (it opens as a front from the stent's start to its end, as the 3D stent does: stent-deploy.ts)
    kS *= stentRev >= 0.9999 ? 1.0 : 1.0 - smoothstep(stentRev - 0.03, stentRev, (vUv.x - stentU.y) / max(stentU.z - stentU.y, 1e-4));
    float sp = s - vSkew;
    float th = asin(clamp(across, -1.0, 1.0)), px = max(pxArc, 1e-4), cov = 0.0, gold = 0.0;
    bool hasG = stentU.w > 0.0 && sB > s0 + 6.0 * un && sB < sE - 4.0 * un;
    float bEnd = hasG ? sB : sE - 1.2 * un, t0 = s0 + 1.2 * un;
    float Nb = max(1.0, floor((bEnd - t0) / (17.0 * un) + 0.5)), Pb = (bEnd - t0) / Nb, Ab = 0.5 * Pb;
    float jb = floor((sp - t0) / Pb);
    for (int i = -1; i <= 1; i++) {
      float j = jb + float(i), ok = (j < 0.0 || j >= Nb || sp > bEnd + Ab) ? 0.0 : 1.0;
      float ph = mod(j, 2.0) > 0.5 ? 3.14159265 : 0.0;
      // (a wire's distance in SCREEN pixels, the distance over its own slope: a crown's steep flank stays one even line instead of breaking into dashes)
      float dv = sp - (t0 + Ab + j * Pb + Ab * cos(5.0 * th + ph));
      cov = max(cov, ok * (1.0 - smoothstep(0.5, 1.4, abs(dv) / max(fwPx + 5.0 * Ab * fwTh, 1e-5))) * (1.0 - smoothstep(0.35 * Pb, 0.7 * Pb, fwPx + 5.0 * Ab * fwTh)));
    }
    if (hasG) {
      float Pc = 11.0 * un, Ac = 0.42 * Pc, c0 = sB + Ac + 2.5 * un, Kc = max(0.0, floor((sE - 1.2 * un - Ac - c0) / Pc));
      float jc = floor((sp - c0) / Pc + 0.5);
      for (int i = -1; i <= 1; i++) {
        float j = jc + float(i), ok = (j < 0.0 || j > Kc) ? 0.0 : 1.0;
        float dv = sp - (c0 + j * Pc + Ac * cos(5.0 * th));
        cov = max(cov, ok * (1.0 - smoothstep(0.5, 1.4, abs(dv) / max(fwPx + 5.0 * Ac * fwTh, 1e-5))) * (1.0 - smoothstep(0.35 * Pc, 0.7 * Pc, fwPx + 5.0 * Ac * fwTh)));
      }
      c = mix(c, vec3(1.0), 0.10 * kS * smoothstep(sB - px, sB + px, s));
      gold = 1.0 - smoothstep(0.5 * px, 1.4 * px, abs(s - (sB + 1.5 * un * (1.0 - abs(cos(th))))));
    }
    c = mix(c, stentWire.rgb, stentWire.a * cov * kS);
    c = mix(c, stentGoldC.rgb, stentGoldC.a * gold * kS);
  }
  // an added shunt's stent (Mohammad, 11 Dec: "mock stents for all those shunts (different than TIPS stents) like black wire stents"): a braid of ink wires along its whole course, three each
  // way round, crossing in diamonds; the near wires firm, the far ones faint (seen through the wall), eased in over a radius at each end. A wire is a helix: along the tube it advances
  // its pitch for each turn round, so on the near half it lies at the place across's angle, on the far half at the angle's mirror; its distance is in screen pixels, as the stent's are
  if (braidU.x > 0.001 && vUv.x > braidU.y && vUv.x < braidU.z) {
    float Lw = vArcLen * vU, sp = vUv.x * Lw - vSkew, rB = max(vR0, 0.3), P = braidU.w * rB, k = P / 6.2831853, sep = P / 3.0, s0 = braidU.y * Lw;
    float th = asin(clamp(across, -1.0, 1.0)), den = max(pxArc + k * fwTh, 1e-5), nearW = 0.0, farW = 0.0;
    for (int h = 0; h < 2; h++) {
      float sg = h == 0 ? 1.0 : -1.0, q = (sp - s0 - sg * k * th) / sep, qb = (sp - s0 - sg * k * (3.14159265 - th)) / sep;
      nearW = max(nearW, 1.0 - smoothstep(0.7, 1.5, abs(q - floor(q + 0.5)) * sep / den));
      farW = max(farW, 1.0 - smoothstep(0.5, 1.2, abs(qb - floor(qb + 0.5)) * sep / den));
    }
    float braidEnd = smoothstep(braidU.y * Lw, braidU.y * Lw + rB, vUv.x * Lw) * (1.0 - smoothstep(braidU.z * Lw - rB, braidU.z * Lw, vUv.x * Lw));
    c = mix(c, mix(inkColor, inkColorCirc, circT), braidU.x * braidEnd * max(0.84 * nearW, 0.18 * farW));
  }
  // the running stitch at a surgical shunt's sewn end (suture-marks.js seamDashes): dashes along the curve where the host's wall crosses the shunt (a slanted curve), a dark halo under a thin thread,
  // with the thread and edge colours; a shunt in no host keeps the three ticks. The distance to the curve is taken square to it (its slant against the tube's half width).
  if ((seamA[0].x > 0.0 || seamA[1].x > 0.0) && circT < 0.001) {
    float Lw = len * vU, aF = vUv.x * Lw, aa = clamp(across, -1.0, 1.0), rr = max(vR, 0.3), tw = 0.0, te = 0.0;
    for (int e = 0; e < 2; e++) {
      vec4 A = seamA[e], B = seamB[e];
      if (A.x <= 0.0) continue;
      float sl = e == 0 ? aF : Lw - aF;
      vec2 st = seamStitch(A, B, sl, aa, rr, fwAcr);
      tw = max(tw, st.x);
      te = max(te, st.y);
    }
    c = mix(c, THREAD_EDGE, te * 0.85);
    c = mix(c, THREAD, tw);
  }
  // the tie on a divided vein's stump: a ligature of two fine turns a hair apart, leaning a little across the front of the vein (never a stripe round it), and the knot where the ends meet, in the one thread colour (THREAD, a pale suture, never orange)
  // with a faint dark edge. It lies on the pinch the tie makes (stumpK), and not past the vein's own outline.
  if (stump.z > 0.001 && circT < 0.001) {
    float aF = mix(vUv.x, 1.0 - vUv.x, stump.w) * len * vU, aa = clamp(across, -1.0, 1.0), rr = max(vR, 0.3), tw = 0.0, te = 0.0;
    for (int j = 0; j < 2; j++) {
      float dd = abs(aF - (stump.y + (float(j) - 0.5) * 1.5 + 0.3 * aa));
      tw = max(tw, threadCore(dd));
      te = max(te, threadEdge(dd));
    }
    float kd = length(vec2(aF - stump.y, (aa + 0.4) * rr)) / 0.7;   // (the knot: a small bead on the near side)
    tw = max(tw, 1.0 - smoothstep(0.7, 1.0, kd));
    te = max(te, 1.0 - smoothstep(1.2, 1.7, kd));
    float eK = smoothstep(1.0, 0.86, abs(aa)) * stump.z;
    c = mix(c, THREAD_EDGE, te * 0.4 * eK);
    c = mix(c, THREAD, tw * eK);
  }
  // the amber column of the wedge: everything upstream of the balloon in that vein and its branches, a tint on the tube itself that thins toward each branch's tip
  if (wedge.x > 0.001 && circT < 0.001) {
    // the distance from the balloon's distal edge at this point on this vessel (the same field the junction skins carry), against the one advancing front
    float wa = wedge.x * wedgeCover(wedgeD.x + wedgeD.y * vUv.x, vec3(wedge.y, wedgeD.z, wedgeD.w));
    wa *= mix(1.0, smoothstep(0.0, max(wedge.z, 0.001), vUv.x), wedge.w);
    c = mix(c, wedgeCol, WEDGE_A * wa * (1.0 - inkT));   // (under the outline: the vessel's line stays)
  }`;

/** A free end's fade at one place (TIP_FADE, ART_FADE, FADE_DOWN_Y, FADE_IN, SIN_FADE) and the cava end's ease: `fa` in, `fa` out; `mapFa` its Circuit fade. Reads: fadeMode, fadeA, fadeLine. */
export const FADE_ALPHA_GLSL = /* glsl */ `  if (fadeMode > 2.5) {
    // tube-geo.js tubeAlpha: the projection of the point on the line
    vec2 fd = fadeLine.zw - fadeLine.xy;
    float fv = dot(position.xy - fadeLine.xy, fd) / max(dot(fd, fd), 1e-9);
    if (fadeMode > 3.5) {
      fv = clamp(fv, 0.0, 1.0);
      fa = fv < fadeA.x ? mix(fadeA.z, fadeA.w, smoothstep(0.0, max(fadeA.x, 1e-4), fv)) : mix(fadeA.w, 1.0, smoothstep(fadeA.x, 1.0, fv));
    } else {
      fa = mix(fadeA.z, fadeA.w, clamp((fv - fadeA.x) / max(1.0 - fadeA.x, 1e-4), 0.0, 1.0));
    }
    fa = mix(fa, mapFa, circT);
  } else if (fadeMode > 0.5) {
    float fs = fadeMode < 1.5 ? uv.x : position.y;
    float ft = clamp((fs - fadeA.x) / (abs(fadeA.y - fadeA.x) < 1e-5 ? 1e-5 : fadeA.y - fadeA.x), 0.0, 1.0);
    fa = mix(fadeA.z, fadeA.w, ft);
    fa = mix(fa, mapFa, circT);
  }
  // the fade zone (a tip into its organ, a bed through the lobe, a vein into the cava): the tube keeps its full width and fades by opacity, body and outline together (vFade, 1 outside a fade zone: opaque)
  if (stump.x > 0.0 && circShare < 0.001) fa *= step(stump.x, mix(uv.x, 1.0 - uv.x, stump.w) * len * vU);   // (the divided stretch at the cut end is not there: body and outline)
  if (cavaEnd.x > 0.0) fa *= mix(mix(1.0, cavaEnd.y, smoothstep(1.0 - cavaEnd.x, 1.0, uv.x)), 1.0, circT);`;

/** How much of the picked vessel's line shows at `uv.x` along it (`vHi`): the highlight's own distance rule. Reads: hiOn, hiDir, hiOffset, hiAhead, hiBehind, hiEnds, hiFade, len. Spliced exactly where it stood in vessels/shaders.ts. */
export const HIGHLIGHT_ALONG_GLSL = /* glsl */ `  float aU = uv.x * len;
  float distH = hiDir > 0.5 ? hiOffset + aU : (hiDir < -0.5 ? hiOffset + (len - aU) : 0.0);
  float limitH = hiDir < -0.5 ? hiBehind : hiAhead;
  float ownH = smoothstep(0.0, max(hiFade, 0.0001), min(hiEnds.x + aU, hiEnds.y + (len - aU)));   // the picked vein's own line: nothing at its two outer ends, full a fade's length in
  vHi = hiOn * (abs(hiDir) > 0.5 ? 1.0 - smoothstep(0.0, max(limitH, 0.0001), distH) : ownH);`;

