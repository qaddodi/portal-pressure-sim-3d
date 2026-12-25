// THE ONE CHEVRON (Mohammad, 20 Nov: "use the same chevron shape as the anatomy; chevrons unified. also the blood chevrons black; just like anatomy"): the flow head (chevron-glsl.js chevHead:
// a slim head with a notched back, its point leading the way the blood goes, a hard-edged ring round it), the same in the Anatomy's vessels (vessels/shaders.ts) and in the 3D lobule and sinusoid tubes
// (micro3d/cel3d.ts). Its tone on blood is the Anatomy's: dark ink (the look's chevron ink mixed a little with the lumen's own colour) on a light lumen, cream on a dark one, decided by the lumen's luminance with a latch
// (hysteresis) and a short ease so a head never flips back and forth or pops (lenses/chevron-ink.ts), and always the dark ring. The GLSL is one chunk; tests/b3-chevron-unified.test.ts pins that both sites include it.
//   chevD(u, ay, hw)                       the head's signed distance (u along, toward the point; ay across; hw its half width)
//   chevHead(u, ay, hw, px, ring, rev)     (coverage, ring) of one head; px the device pixel and ring the outline's width, both in the same unit as u (chevRing gives ring)
//   chevRing(wpc, px)                      the outline's width: RING_CSS CSS px (wpc the units under one), never under RING_MIN_DEV device px (px), so it is the same weight on every screen
//   chevCreamSoft(drawn)                   how cream (1) or dark (0) a head is on a lumen drawn in colour `drawn`, a short eased step on its luminance (where no vessel has a latched value)
//   chevInk(cream, markDark, markLight)    the head's core tone: dark ink to cream by `cream` (the vessel's own latched, eased value, lenses/chevron-ink.ts; or chevCreamSoft)
import { Vector4 } from 'three';
import { glslNum as F } from '../cel-glsl.ts';
/** The Anatomy's, the Circuit's and the micro tubes' heads, ONE shape in every view: a SLIM, SHARP head with a notched back, centred in the lumen and never on the ink.
 *  His 22 Dec pick (larger darts): its width is SHARE (85 percent) of the lumen's, never over SHARE_MAX (92 percent), at least MIN_W_PX (8.4) CSS px wide where the tube allows it;
 *   its length along the vessel is LEN_OF_W x its width (1.4: a narrow point of about 39 degrees, the tip sharp, never rounded); its edge is ramped EDGE_PX device px and its ring is
 *  RING_CSS CSS px wide (chevRing). Spacing: heads stand one size apart, LEAVE_FROM to LEAVE_TO of an octave
 *  of zoom apart from the finer lattice's pitch to twice it (chevKeep: 97 to 174 px, below), on every tube from MIN_R_PX of radius (under 3 px across there is none). */
/** WHEN a head is dark ink and when it is cream (review, 20 Nov: "chevron ink flips at a hard luminance threshold"; Mohammad: nothing pops). Luminance as DRAWN: step at AT (0.26: cream up to it, near
 *  black above it). A vessel's ink is LATCHED (chevron-ink.ts): cream once its mean luminance falls under AT - HYST, dark once it rises over AT + HYST, and kept as it was between the two, so a pressure that hovers at the threshold never flickers it. The
 *  change eases over EASE_MS (a head's tone glides, never snaps). Where no vessel has a latched value (the stream lenses' lanes, the plain anatomy) the tone is a short eased step of +-BAND about AT: narrow, so a head is never a grey halfway. */
export const CHEV_INK = { AT: 0.26, HYST: 0.04, BAND: 0.02, EASE_MS: 200 } as const;
/** The row of the lens colour texture the latched, eased ink is read from (lenses/model.ts GRAD_ROWS; written by lenses/chevron-ink.ts, read by vessels/shaders.ts chevCreamOf). */
export const CHEV_INK_ROW = 4;
/** The linear luminance the shaders judge a lumen by (chevLum): sRGB 0..1 in, Rec. 709 weights on the 2.2 power. */
export const chevLum = (c: readonly number[]): number => 0.2126 * Math.max(c[0]!, 0) ** 2.2 + 0.7152 * Math.max(c[1]!, 0) ** 2.2 + 0.0722 * Math.max(c[2]!, 0) ** 2.2;
/** The twin of chevCreamSoft: 1 (cream) under AT - BAND, 0 (dark) over AT + BAND, smooth between. */
export const chevCreamSoftJs = (lum: number): number => { const t = Math.min(1, Math.max(0, (lum - (CHEV_INK.AT - CHEV_INK.BAND)) / (2 * CHEV_INK.BAND))); return 1 - t * t * (3 - 2 * t); };
/** The latch (a Schmitt trigger): was the ink cream (true) and the lumen now `lum`? Cream under AT - HYST, dark over AT + HYST, else unchanged. */
export const chevLatchJs = (wasCream: boolean, lum: number): boolean => (lum < CHEV_INK.AT - CHEV_INK.HYST ? true : lum > CHEV_INK.AT + CHEV_INK.HYST ? false : wasCream);
export const CHEV = {
  PITCH_PX: 130, MIN_R_PX: 1.5, SHARE: 0.85, SHARE_MAX: 0.92, MIN_W_PX: 8.4, LEN_OF_W: 1.4, EDGE_PX: 0.7, RING_CSS: 0.5, RING_MIN_DEV: 1,
  SIZE_MIN: 0.4, ALPHA_KEEP: 0.12, LEAVE_AT: 0.5, LEAVE_BAND: 0.16,
} as const;
/** The octave phase where the in-between heads leave (chevKeep): they stand whole until LEAVE_AT - LEAVE_BAND / 2 of the octave and are gone by LEAVE_AT + LEAVE_BAND / 2, so only that
 *  narrow band of the zoom has a head that is not whole (4 Dec, Mohammad's capture: the heads of one
 *  vessel came in two sizes, big and small in turn, over most of the zoom range, because the leaving head shrank across the whole octave). */
export const CHEV_LEAVE_FROM = CHEV.LEAVE_AT - CHEV.LEAVE_BAND / 2, CHEV_LEAVE_TO = CHEV.LEAVE_AT + CHEV.LEAVE_BAND / 2;
/** The twin of chevRing: the outline's width in the head's own unit, `wpc` the units under one CSS px and `px` the units under one device px. Half a CSS px (a device pixel on a 2x screen,
 *  so the weight the owner has judged), never thinner than one device px. */
export const chevRingJs = (wpc: number, px: number): number => Math.max(CHEV.RING_CSS * wpc, CHEV.RING_MIN_DEV * px);
/** The twin of chevSize / chevAlpha: how big and how opaque a head that keeps `keep` (0 to 1) of itself is drawn. Whole at 1; at SIZE_MIN of its size and fully inked until the last ALPHA_KEEP of its keep, then gone: never half transparent. */
export const chevSizeJs = (keep: number): number => CHEV.SIZE_MIN + (1 - CHEV.SIZE_MIN) * keep;
export const chevAlphaJs = (keep: number): number => { const t = Math.min(1, Math.max(0, keep / CHEV.ALPHA_KEEP)); return t * t * (3 - 2 * t); };
/** The twin of chevHw in the shaders: a head's half width, CSS px, on a lumen of radius `R` CSS px. */
export const chevHalfWidthPx = (R: number): number => Math.min(CHEV.SHARE_MAX * R, Math.max(CHEV.SHARE * R, 0.5 * CHEV.MIN_W_PX));
/** The finest octave of the lattice (Mohammad, 20 Nov: "too many chevrons when I zoom in and not many when zoomed out, spaced equally no matter what zoom"). The spacing is held in SCREEN px by octaves: the lattice level is lv = log2(PITCH_PX in world units / the base pitch),
 *   its heads stand at base x 2^floor(lv) along the stream (a coarser octave's heads are every other head of the finer one, so a head never moves when the octave changes), and the in-
 *  between heads of the finer octave leave as lv rises through the octave
 *   (chevKeep: the odd heads are whole until f = LEAVE_FROM (0.42) and gone from f = LEAVE_TO (0.58), shrinking and fading only between, so every head is one size outside that band): the
 *  heads stand PITCH_PX x 2^-f apart while the in-between ones are there (130 down to 97 px)
 *   and twice that once they have left (174 down to 130 px), so 97 to 174 px at every zoom. The old rule (the odd heads keep exp2(1 - f) - 1 over the whole octave) held the density at
 *  exactly one head per PITCH_PX but left two sizes on a vessel at most zooms. No floor short of this many octaves (about 1000x of zoom): there used to be one at -1, past which a zoom-in
 *  only stretched the spacing. */
export const CHEV_LEVEL_MIN = -10;
/** The twin of the shaders' level: `ptWorld` the pitch in world units (PITCH_PX x the world units under one CSS px), `baseWorld` the lattice's base pitch (28 figure units; the micro tubes' uFlowPitch). */
export function chevLevel(ptWorld: number, baseWorld: number): { lv: number; n0: number; f: number; P: number } {
  const lv = Math.max(CHEV_LEVEL_MIN, Math.log2(ptWorld / baseWorld)), n0 = Math.floor(lv);
  return { lv, n0, f: lv - n0, P: baseWorld * Math.pow(2, n0) };
}
/** The twin of chevKeep: how much of head j (of the lattice of level n0) shows at level lv. Every other head (j even) belongs to the next octave and stays whole; the odd heads leave across
 *  the band of the octave (CHEV_LEAVE_FROM to CHEV_LEAVE_TO) and are whole before it. */
export function chevKeepJs(j: number, n0: number, lv: number): number {
  let q = Math.abs(j), m = 0;
  for (let i = 0; i < 10; i++) { if (q < 0.5 || q % 2 > 0.5) break; q *= 0.5; m += 1; }
  if (q < 0.5) m = 10;
  const t = Math.min(1, Math.max(0, (lv - n0 - m - CHEV_LEAVE_FROM) / (CHEV_LEAVE_TO - CHEV_LEAVE_FROM)));
  return 1 - t * t * (3 - 2 * t);
}
/** The head's outline as chevD draws it, in shares of its length L (2 x LEN_OF_W x its half width): the point stands TIP of L ahead of the middle, the back BACK of L behind it, and the notch cuts NOTCH of L into the back. One set, read by the shader and by the flat marks that point at a stenosis (labels/clamp-marks.ts). */
export const CHEV_SHAPE = { TIP: 0.55, BACK: 0.45, NOTCH: 0.32 } as const;
/** A head of half width `hw` as a polygon in its own frame: the point at the origin, the head's back running along +x (so it points the way -x), the corners and the notch as chevD draws them. */
export function chevPolygon(hw: number): [number, number][] {
  const L = 2 * CHEV.LEN_OF_W * hw, tipU = CHEV_SHAPE.TIP * L, backU = -CHEV_SHAPE.BACK * L, notchU = backU + CHEV_SHAPE.NOTCH * L;
  return [[0, 0], [tipU - backU, hw], [tipU - notchU, 0], [tipU - backU, -hw]];
}
/** The head's size as one uniform shared by every program that draws heads: retuning it changes a value and no shader text, so the driver keeps its compiled programs (25 Dec review F1).
 *  x SHARE_MAX, y SHARE, z half MIN_W_PX, w twice LEN_OF_W; one vector is all the junction skin's uniform budget has to spare (tests/skin-shaders.test.ts). */
export const CHEV_UNIFORMS = { uChevHead: { value: new Vector4(CHEV.SHARE_MAX, CHEV.SHARE, 0.5 * CHEV.MIN_W_PX, 2 * CHEV.LEN_OF_W) } };
export const CHEVRON_GLSL = /* glsl */ `
uniform vec4 uChevHead;   // the head's size: CHEV_UNIFORMS
// a head's half width: SHARE of the lumen's radius, at least MIN_W_PX wide (wpc: the units under one CSS px), never over SHARE_MAX of the radius
float chevHw(float R, float wpc) { return min(uChevHead.x * R, max(uChevHead.y * R, uChevHead.z * wpc)); }
float chevD(float u, float ay, float hw) {
  float L = uChevHead.w * hw, tip = ${CHEV_SHAPE.TIP} * L, back = -${CHEV_SHAPE.BACK} * L, notch = ${CHEV_SHAPE.NOTCH} * L, k = L / hw;
  float side = (u - tip + ay * k) / sqrt(1.0 + k * k);
  float rear = back + notch * (1.0 - clamp(ay / hw, 0.0, 1.0)) - u;
  return max(max(side, rear), ay - hw);
}
// the outline's width: RING_CSS CSS px (wpc the units under one), never under RING_MIN_DEV device px (px the units under one): the same weight on a 1x, a 2x and a 3x screen
float chevRing(float wpc, float px) { return max(${F(CHEV.RING_CSS)} * wpc, ${F(CHEV.RING_MIN_DEV)} * px); }
vec2 chevHead(float u, float ay, float hw, float px, float ring, float rev) {
  float d = chevD(u, ay, hw);
  float c = 1.0 - smoothstep(-${CHEV.EDGE_PX / 2} * px, ${CHEV.EDGE_PX / 2} * px, d);   // (an edge ramp of EDGE_PX px: crisp)
  float rw = ring;   // the head's ring: a hard-edged outline this wide (chevRing), never a halo
  float rim = 1.0 - smoothstep(rw - ${CHEV.EDGE_PX / 2} * px, rw + ${CHEV.EDGE_PX / 2} * px, d);
  if (rev > 0.0) {
    float d2 = 0.6 * chevD((u + 0.68 * uChevHead.w * hw) / 0.6, ay / 0.6, hw);
    c = max(c, rev * (1.0 - smoothstep(-${CHEV.EDGE_PX / 2} * px, ${CHEV.EDGE_PX / 2} * px, d2)));
    rim = max(rim, rev * (1.0 - smoothstep(rw - ${CHEV.EDGE_PX / 2} * px, rw + ${CHEV.EDGE_PX / 2} * px, d2)));
  }
  return vec2(c, rim * (1.0 - c));
}
// how much of head j of the lattice of level n0 shows at level lv (coarser heads are a subset of finer ones; nothing jumps)
float chevKeep(float j, float n0, float lv) {
  float m = 0.0, q = abs(j);
  for (int i = 0; i < 10; i++) { if (q < 0.5 || mod(q, 2.0) > 0.5) break; q *= 0.5; m += 1.0; }
  if (q < 0.5) m = 10.0;
  return 1.0 - smoothstep(${F(CHEV_LEAVE_FROM)}, ${F(CHEV_LEAVE_TO)}, lv - n0 - m);
}
// the in-between heads of the finer octave leave by SHRINKING (chevSize: from whole to SIZE_MIN of themselves) and vanish in the last of their keep (chevAlpha), never by turning translucent: a half-faded head is a pale ghost
// chevron beside the dark ones (Mohammad, 20 Nov: "pale slabs"), a smaller one in the same ink is not
float chevSize(float keep) { return ${CHEV.SIZE_MIN} + ${(1 - CHEV.SIZE_MIN).toFixed(2)} * keep; }
float chevAlpha(float keep) { return smoothstep(0.0, ${CHEV.ALPHA_KEEP}, keep); }
// the head's ring: always the dark ink, never a pale ring
const vec3 CHEV_RIM = vec3(0.2314, 0.1725, 0.1333);
// the head's tone: dark ink on a light lumen, cream on a dark one, never a grey halfway. cream is 1 for cream and 0 for dark ink: the vessel's own latched, eased value (lenses/chevron-ink.ts, read from the lens texture's fifth row),
// or chevCreamSoft where it has none. (drawn is the lit tone the tube is DRAWN in, celTubeBase(lens colour): the dark looks cap it brighter, so the head's tone follows what is on screen)
float chevLum(vec3 c) { return dot(pow(max(c, vec3(0.0)), vec3(2.2)), vec3(0.2126, 0.7152, 0.0722)); }
float chevCreamSoft(vec3 drawn) { return 1.0 - smoothstep(${(CHEV_INK.AT - CHEV_INK.BAND).toFixed(3)}, ${(CHEV_INK.AT + CHEV_INK.BAND).toFixed(3)}, chevLum(drawn)); }
vec3 chevInk(float cream, vec3 markDark, vec3 markLight) {
  return mix(markDark * 0.5, markLight, cream);
}
`;
/** The name the first lobule wiring used: the same chunk. */
export const CHEVRON_HEAD_GLSL = CHEVRON_GLSL;
