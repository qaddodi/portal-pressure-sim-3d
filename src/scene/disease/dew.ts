// Lymph weeping as cartoon dew: the bead, its cycle and its colours, shared by the lobule (lobule/dew.ts: on the lymphatic of each portal tract and along the
// edge lymphatics) and the liver (disease/weep.ts: along its lower edge, with the runners and the faint glow). Mohammad, 8 Dec 2026, on the mocks
// (/mnt/project-files/lymph-overflow-mocks-8dec/, gen-real5.mts): "Cartoonish dew please", then "Less prominent and the glow not as prominent and more faded upwards",
// then "I like v5" and "build it on the real thing and make it integrate well" (docs/approved/lymph-dew.md). The drop was v5's cel bead (a green body, a lit disc, a white
// highlight, a dark green ink line); since his pick of 8 Dec 2026 it is a clear drop with a hint of the ascites straw (DROP below), keeping v5's highlight and ink line;
// at 0.8 of the first cartoon size, at most 0.8 opaque. Sizes are the mock's, in the mock's pixels of the app's own frames, turned into each figure's units by its scale.
// How much shows follows the engine: the liver's share of the lymph made beyond what the lymphatics carry (metrics.ascites lymphOver, hepLymph, splLymph).
import { Color } from 'three';
import { lookColours, type RGB } from '../lobule/lz-colours.ts';
import type { LookId } from '../../looks/looks.ts';

/** One turn of a bead's life, seconds (the mock's loop). Each bead starts its turn at its own place, so the dew is never all born at once. */
export const DEW_PERIOD_S = 14;
/** "Less prominent": every bead at 0.8 of the first cartoon size (v4 to v5). */
export const DEW_K = 0.8;
/** The most a bead shows (v5's peak opacity). */
export const DEW_PEAK = 0.8;
/** The liver's lymph beyond capacity, mL/min, at which all the dew shows: the standard decompensated patient's settled overflow, 0.118
 *  (engine fe743f5, the belly's smaller take-back; the Ascites talk's overrun state makes about 0.28). */
export const WEEP_FULL = 0.12;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number): number => { const k = clamp01(t); return k * k * (3 - 2 * k); };

/** The liver's share of the lymph made beyond what the lymphatics carry, mL/min (the engine's overflow is the liver's and the gut's together). */
export function liverOverflow(asc: { lymphOver?: unknown; hepLymph?: unknown; splLymph?: unknown } | null | undefined): number {
  const over = Number(asc?.lymphOver), hep = Number(asc?.hepLymph), spl = Number(asc?.splLymph);
  if (!(over > 0) || !(hep > 0)) return 0;
  return over * hep / (hep + (spl > 0 ? spl : 0));
}
/** How much of the dew shows for that overflow, 0..1 (eased at both ends). */
export const weepAmount = (over: number): number => ease(over / WEEP_FULL);

/** How far a fine liver drop seeps down (Mohammad 8 Dec 2026: "Maybe all droplets on the liver surface edge should seep down even smaller ones then disappear that way"),
 *  in its own radii. */
export const DRIP_R = 6;
/** A fine liver drop's turn: it nucleates small at its place, grows (the v5 bead's 0.3 to whole), holds whole there, then seeps straight down DRIP_R of its radii, slow at
 *  first and quicker as it goes (the runner's run), a little long while it moves, fading to nothing over its seep; then it is gone a little while. Its width and height against
 *  round, how far down it has seeped (0..1 of DRIP_R radii) and its opacity. */
export function dripLife(u: number): [number, number, number, number] {
  if (u < 0.04) return [0.3 * u / 0.04, 0.3 * u / 0.04, 0, u / 0.04];
  if (u < 0.24) { const k = 0.3 + 0.7 * ease((u - 0.04) / 0.2); return [k, k, 0, 1]; }
  if (u < 0.6) return [1, 1, 0, 1];
  if (u < 0.93) { const k = (u - 0.6) / 0.33, st = ease(k / 0.3); return [1 - 0.06 * st, 1 + 0.12 * st, k * k, u < 0.7 ? 1 : 1 - ease((u - 0.7) / 0.23)]; }
  return [0, 0, 0, 0];
}

/** A heavy drop's turn (the mock's runner): it forms and grows, sags, lets go and runs down its length, then fades at the end of it. Its width and height against round,
 *  how far down it has run (a share of its length; past 1 at the end) and its opacity. `sag` is the sag's drop as a share of the length. */
export function runLife(u: number, sag: number): [number, number, number, number] {
  if (u < 0.04) return [0.3 * u / 0.04, 0.3 * u / 0.04, 0, u / 0.04];
  if (u < 0.28) { const s = 0.3 + 0.7 * ease((u - 0.04) / 0.24); return [s, s, 0, 1]; }
  if (u < 0.35) { const k = ease((u - 0.28) / 0.07); return [1 - 0.06 * k, 1 + 0.2 * k, sag * k, 1]; }
  if (u < 0.48) { const k = (u - 0.35) / 0.13; return [0.94 - 0.08 * k, 1.2 + 0.12 * k, sag + (1 - sag) * k * k, 1]; }
  if (u < 0.54) { const k = (u - 0.48) / 0.06; return [0.86 - 0.04 * k, 1.32 + 0.02 * k, 1 + 0.12 * k, 1 - ease(k)]; }
  return [0, 0, 0, 0];
}
/** The wet trail a running drop leaves: how much of its length is drawn (0..1) and its opacity (the mock's 0.34, then 0.3, gone a little after the drop). */
export function trailLife(u: number): [number, number] {
  if (u < 0.34 || u >= 0.6) return [0, 0];
  if (u < 0.36) return [0, 0.34 * (u - 0.34) / 0.02];
  if (u < 0.48) { const k = (u - 0.35) / 0.13; return [clamp01(k * k), 0.34 - 0.04 * (u - 0.36) / 0.12]; }
  return [1, 0.3 * (1 - ease((u - 0.48) / 0.12))];
}

/** A number written into a program (four places). */
export const glslNum = (n: number): string => n.toFixed(4);
/** The wet trail's soft streak, the liver's runners' and the lobule's big seeping drops' (his words 9 Dec 2026: "start faded maybe and finish faded", "even the sides of the
 *  line should be faded? or blurred?", "shouldn't be so well demarcated"; then of the lobule, "the big ones to leave trails like in the anatomy view liver drops").
 *  `half`: the streak falls from its middle to nothing at this share of the drop's radius on each side, so it carries the same weight as the old 0.34-radius line with hard sides
 *  and is that wide at half its strength; `fadeIn`: it fades in over this share of its path from where the drop set off; `fadeOutR`: it fades out over this many radii into
 *  the drop (never more than `fadeOutMax` of the path); `a`: its opacity while its drop is whole (the mock's runner trail). */
export const TRAIL = { half: 0.34, fadeIn: 0.3, fadeOutR: 2.5, fadeOutMax: 0.3, a: 0.34 } as const;
/** The trail's strength in TypeScript (DEW_TRAIL_GLSL's twin, for the node pictures and the tests), 0..1 (times its opacity), at `v` along the path (0 where the drop set off,
 *  1 at the path's end) and `x` across it, while `len` of the path is drawn; `r` the drop's radius, `L` the path's length, `px` one screen pixel (all one unit). */
export function trailAt(v: number, x: number, len: number, r: number, L: number, px: number): number {
  if (v < 0 || v > len) return 0;
  const sm = (e0: number, e1: number, t: number) => { const k = Math.min(1, Math.max(0, (t - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
  const half = TRAIL.half * r, h = Math.max(half, px);
  return (1 - sm(0, h, Math.abs(x))) * (half / h) * sm(0, TRAIL.fadeIn, v) * sm(0, trailOut(r, L), len - v);
}
/** How much of its path the trail fades out over into its drop. */
export const trailOut = (r: number, L: number): number => Math.min(TRAIL.fadeOutR * r / L, TRAIL.fadeOutMax);
/** The same in GLSL: `hw` the half width (TRAIL.half of the radius), `px` one pixel (fwidth of `x`, taken before any discard), `fo` trailOut. */
export const DEW_TRAIL_GLSL = /* glsl */ `
float dewTrail(float v, float len, float x, float hw, float px, float fo) {
  if (v < 0.0 || v > len) return 0.0;
  float h = max(hw, px);
  return (1.0 - smoothstep(0.0, h, abs(x))) * (hw / h) * smoothstep(0.0, ${glslNum(TRAIL.fadeIn)}, v) * smoothstep(0.0, fo, len - v);
}
`;

/** A lobule drop's turn (Mohammad 9 Dec 2026: "Just like the lymph drops on the figure liver can we make the lymph kinda seep outwards from the lymph ductule in lobule view?
 *  ... Like instead of the droplets disappearing in place"): it nucleates at its lymphatic, seeps steadily outward, whole by the time it passes its own place at mid turn, and
 *  fades to nothing as it seeps on as far again; then it is gone a little while. Its size and opacity (0..1) and how far along its path it is (0 at the lymphatic, 0.5 at
 *  its place, 1 at the path's end). */
export function seepLife(u: number): [number, number, number] {
  if (u < 0.04) return [0.3 * u / 0.04, u / 0.04, 0];
  if (u < 0.85) return [0.3 + 0.7 * ease((u - 0.04) / 0.3), u < 0.6 ? 1 : 1 - ease((u - 0.6) / 0.25), (u - 0.04) / 0.81];
  return [0, 0, 1];
}

/** The same four in GLSL. */
export const DEW_LIFE_GLSL = /* glsl */ `
float dewEase(float t) { float k = clamp(t, 0.0, 1.0); return k * k * (3.0 - 2.0 * k); }
float dewHue(float u, float at) { return dewEase(u / at); }
vec4 dripLife(float u) {
  if (u < 0.04) return vec4(0.3 * u / 0.04, 0.3 * u / 0.04, 0.0, u / 0.04);
  if (u < 0.24) { float k = 0.3 + 0.7 * dewEase((u - 0.04) / 0.2); return vec4(k, k, 0.0, 1.0); }
  if (u < 0.6) return vec4(1.0, 1.0, 0.0, 1.0);
  if (u < 0.93) { float k = (u - 0.6) / 0.33, st = dewEase(k / 0.3); return vec4(1.0 - 0.06 * st, 1.0 + 0.12 * st, k * k, u < 0.7 ? 1.0 : 1.0 - dewEase((u - 0.7) / 0.23)); }
  return vec4(0.0);
}
vec4 runLife(float u, float sag) {
  if (u < 0.04) return vec4(0.3 * u / 0.04, 0.3 * u / 0.04, 0.0, u / 0.04);
  if (u < 0.28) { float s = 0.3 + 0.7 * dewEase((u - 0.04) / 0.24); return vec4(s, s, 0.0, 1.0); }
  if (u < 0.35) { float k = dewEase((u - 0.28) / 0.07); return vec4(1.0 - 0.06 * k, 1.0 + 0.2 * k, sag * k, 1.0); }
  if (u < 0.48) { float k = (u - 0.35) / 0.13; return vec4(0.94 - 0.08 * k, 1.2 + 0.12 * k, sag + (1.0 - sag) * k * k, 1.0); }
  if (u < 0.54) { float k = (u - 0.48) / 0.06; return vec4(0.86 - 0.04 * k, 1.32 + 0.02 * k, 1.0 + 0.12 * k, 1.0 - dewEase(k)); }
  return vec4(0.0);
}
vec3 seepLife(float u) {
  if (u < 0.04) return vec3(0.3 * u / 0.04, u / 0.04, 0.0);
  if (u < 0.85) return vec3(0.3 + 0.7 * dewEase((u - 0.04) / 0.3), u < 0.6 ? 1.0 : 1.0 - dewEase((u - 0.6) / 0.25), (u - 0.04) / 0.81);
  return vec3(0.0, 0.0, 1.0);
}
vec2 trailLife(float u) {
  if (u < 0.34 || u >= 0.6) return vec2(0.0);
  if (u < 0.36) return vec2(0.0, 0.34 * (u - 0.34) / 0.02);
  if (u < 0.48) { float k = (u - 0.35) / 0.13; return vec2(clamp(k * k, 0.0, 1.0), 0.34 - 0.04 * (u - 0.36) / 0.12); }
  return vec2(1.0, 0.3 * (1.0 - dewEase((u - 0.48) / 0.12)));
}
`;

/** The clear drop (Mohammad 8 Dec 2026, "Can we mock like transparent droplets with refraction of what's under them? Hint if yellowish (similar to the ascites color)?",
 *  then his card pick "1 Medium (1.8x, 36% straw)" on /mnt/project-files/lymph-dew-refract-8dec/refracting-drops-mock.png): see-through, what lies under it tinted DROP.tint
 *  of the way to the look's ascites straw; a shade crescent inside its rim up and to the left and the light it gathers low and right, both crisp cel shapes; the white
 *  highlight where the bead had it; its ink line the straw at DROP.ink. The mock's bend (what is under magnified 1.8x toward the middle) is not drawn: the drops are drawn
 *  inside the organs' pass, before the picture under them is finished, and the bend moves that picture by at most 1 of 255 levels over the liver (11 where a drop crosses
 *  the liver's edge line); docs/approved/lymph-dew.md. */
export const DROP = { tint: 0.36, shade: 0.32, gather: 0.45, gatherWhite: 0.5, ink: 0.56 } as const;
/** How soft a drop's edges grow as it fades (Mohammad 8 Dec 2026, 10:42 PM ET: "can we make it so that instead of the drops fading they also blur while they fade?"), in its
 *  radii when it has faded to nothing: a drop is as blurred as it is faded (DROP_BLUR x (1 - its own opacity)). Its outline blurs ACROSS the edge, so the drop keeps its
 *  size as it goes (his word, 8 Dec 2026, 11:04 PM ET: "i don't want the droplet to become smaller as it disappears"). */
export const DROP_BLUR = 0.45;
/** How much of the outline's blur lies outside it (of 2 x soft in all): 0.75 soft out, 1.25 soft in. Measured, the drop's edge (where it falls to half its middle's
 *  opacity) then stays within 2% of the whole drop's at every blur, ink width (0.05 to 0.2 radii) and pixel size; an even split would grow it by up to 13%, all inside
 *  (the 8 Dec build) shrank it by up to 29%. tests/lymph-dew.test.ts holds it. */
export const DROP_BLUR_OUT = 0.75;
/** A drop's quad, from its centre to its side, in its radii: whole, the ink line's outer half and a pixel's ramp fit inside 1.35; fading, it grows by as far as the blur
 *  reaches past the outline, so the blur is never cut at the quad's edge. */
export const DROP_QUAD = 1.35;
export const dropQuad = (soft: number): number => DROP_QUAD + DROP_BLUR_OUT * soft;
/** How much of its colour a drop has (Mohammad 9 Dec 2026: "the droplets when they first appear should not be colored ... as they get to their final stage when they're
 *  about to drop ... they gain the final color that they have now"; his card pick "A Colourless at first", /mnt/project-files/lymph-dew-clear-mock-9dec/): none as it
 *  appears, eased in to whole by the turn's share at which it lets go: the liver's fine drops at the end of their hold, the runners as they let go, the lobule's as they
 *  start to fade. Colourless is the straw's own grey (its luminance, Rec. 709) with no tint: every part of the drop goes from that grey to its straw. */
export const DROP_HUE_AT = { drip: 0.6, run: 0.35, seep: 0.6 } as const;
export const DROP_GREY = [0.2126, 0.7152, 0.0722] as const;
export const dropHue = (u: number, at: number): number => ease(u / at);
/** The drop's picture. `p`: the fragment's place in the drop, in its radii, x right and y UP; `w`: the ink line's width in radii; `px`: one screen pixel in radii (fwidth).
 *  Premultiplied, so that over what lies under it (blended ONE, ONE_MINUS_SRC_ALPHA) it is the mock's: under * (1 - tint) + straw * tint, then the crescent, the gathered
 *  light, the highlight and the ink line laid over that in turn, the whole at the coverage `a`. The ink line stands half outside the edge, as the bead's did; nothing is
 *  thinner than a pixel; every edge is a pixel's ramp, widened by `soft` (radii) as the drop fades (DROP_BLUR): the outline's ramp reaches DROP_BLUR_OUT of it outside.
 *  `hue`: how much of its colour it has (DROP_HUE_AT): its tint and every colour from the straw's grey (none) to the straw (whole, 1). */
export const DEW_DROP_GLSL = /* glsl */ `
vec4 dewDrop(vec2 p, float w, float px, vec3 straw, vec3 gather, vec3 ink, float soft, float hue) {
  float d = length(p), wi = max(w, px), h = 0.5 * px + soft;
  float a = 1.0 - smoothstep(1.0 + 0.5 * wi - 0.5 * px - ${glslNum(2 - DROP_BLUR_OUT)} * soft, 1.0 + 0.5 * wi + 0.5 * px + ${glslNum(DROP_BLUR_OUT)} * soft, d);
  // (colourless: the straw's grey; each colour is the straw's, so each goes from its grey's to its own)
  float L = dot(straw, vec3(${DROP_GREY.map((v) => glslNum(v)).join(', ')}));
  vec3 s = mix(vec3(L), straw, hue);
  gather = mix(vec3(L + (1.0 - L) * ${glslNum(DROP.gatherWhite)}), gather, hue);
  ink = mix(vec3(L * ${glslNum(DROP.ink)}), ink, hue);
  // (what is under it keeps 'keep' of itself; 'c' is what the drop adds, laid as the mock lays its layers)
  float keep = 1.0 - ${glslNum(DROP.tint)} * hue;
  vec3 c = s * (${glslNum(DROP.tint)} * hue);
  float sm = smoothstep(0.86 - h, 0.86 + h, length(p - vec2(0.16, -0.16))) * ${glslNum(DROP.shade)};
  c = mix(c, ink, sm); keep *= 1.0 - sm;
  float gh = 1.5 * px + soft / 0.31, gm = (1.0 - smoothstep(1.0 - gh, 1.0 + gh, length((p - vec2(0.3, -0.38)) / vec2(0.36, 0.26)))) * ${glslNum(DROP.gather)};
  c = mix(c, gather, gm); keep *= 1.0 - gm;
  vec2 q = p - vec2(-0.36, 0.42);
  vec2 e = vec2(0.7880108 * q.x + 0.6156615 * q.y, -0.6156615 * q.x + 0.7880108 * q.y) / vec2(0.26, 0.16);
  float hp = (0.5 * px + soft) / 0.16, hm = 1.0 - smoothstep(1.0 - hp, 1.0 + hp, length(e)), im = smoothstep(1.0 - 0.5 * wi - h, 1.0 - 0.5 * wi + h, d);
  c = mix(c, vec3(1.0), hm); keep *= 1.0 - hm;
  c = mix(c, ink, im); keep *= 1.0 - im;
  return vec4(c * a, a * (1.0 - keep));
}
`;
const smooth = (a: number, b: number, x: number): number => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** DEW_DROP_GLSL in TypeScript, for the node pictures and the tests: [r, g, b, a], premultiplied (over `under`: rgb + under * (1 - a)). */
export function dewDrop(p: readonly [number, number], w: number, px: number, colWhole: Pick<DewColours, 'straw' | 'gather' | 'ink'>, soft = 0, hue = 1): [number, number, number, number] {
  const d = Math.hypot(p[0], p[1]), wi = Math.max(w, px), h = 0.5 * px + soft;
  const mix = (x: RGB, y: RGB, k: number): RGB => [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k];
  const a = 1 - smooth(1 + 0.5 * wi - 0.5 * px - (2 - DROP_BLUR_OUT) * soft, 1 + 0.5 * wi + 0.5 * px + DROP_BLUR_OUT * soft, d);
  const S = colWhole.straw, L = DROP_GREY[0] * S[0] + DROP_GREY[1] * S[1] + DROP_GREY[2] * S[2], gl = L + (1 - L) * DROP.gatherWhite, il = L * DROP.ink;
  const col = { straw: mix([L, L, L], S, hue), gather: mix([gl, gl, gl], colWhole.gather, hue), ink: mix([il, il, il], colWhole.ink, hue) }, t = DROP.tint * hue;
  let keep = 1 - t, c: RGB = [col.straw[0] * t, col.straw[1] * t, col.straw[2] * t];
  const sm = smooth(0.86 - h, 0.86 + h, Math.hypot(p[0] - 0.16, p[1] + 0.16)) * DROP.shade;
  c = mix(c, col.ink, sm); keep *= 1 - sm;
  const gh = 1.5 * px + soft / 0.31, gm = (1 - smooth(1 - gh, 1 + gh, Math.hypot((p[0] - 0.3) / 0.36, (p[1] + 0.38) / 0.26))) * DROP.gather;
  c = mix(c, col.gather, gm); keep *= 1 - gm;
  const qx = p[0] + 0.36, qy = p[1] - 0.42, ex = (0.7880108 * qx + 0.6156615 * qy) / 0.26, ey = (-0.6156615 * qx + 0.7880108 * qy) / 0.16, hp = (0.5 * px + soft) / 0.16;
  const hm = 1 - smooth(1 - hp, 1 + hp, Math.hypot(ex, ey)), im = smooth(1 - 0.5 * wi - h, 1 - 0.5 * wi + h, d);
  c = mix(c, [1, 1, 1], hm); keep *= 1 - hm;
  c = mix(c, col.ink, im); keep *= 1 - im;
  return [c[0] * a, c[1] * a, c[2] * a, a * (1 - keep)];
}
/** The ink line's width for a drop of radius `r` (in the mock's pixels): a fifth of the radius, between 0.4 and 0.8 px (v5). Returned in radii. */
export const dewInk = (rPx: number): number => Math.min(0.8, Math.max(0.4, rPx * 0.2)) / rPx;

/** The dew's colours in a look: the drop's straw (the look's own ascites, tokens --ascites), the light it gathers (the straw half way to white), its ink (the straw at
 *  DROP.ink); the trail the drop's own straw (Mohammad 8 Dec 2026, 10:42 PM ET: "the trails should be similar color as the drops": at its middle, whole, it tints what is
 *  under it TRAIL.a of the way, as the drop's plain middle does DROP.tint); and the lobule's wash (theme-tokens.js --dew-wash, one for every look). */
export interface DewColours { straw: RGB; gather: RGB; ink: RGB; trail: RGB; wash: RGB }
export function dewColours(look: LookId): DewColours {
  const L = lookColours(look), s = L.rgb01('--ascites'), g = DROP.gatherWhite;
  return { straw: s, gather: [s[0] + (1 - s[0]) * g, s[1] + (1 - s[1]) * g, s[2] + (1 - s[2]) * g], ink: [s[0] * DROP.ink, s[1] * DROP.ink, s[2] * DROP.ink],
    trail: s, wash: L.rgb01('--dew-wash') };
}
/** The drop's colour uniforms (written only by `setDewDrop`, from a look). */
export function dewDropUniforms(): { uStraw: { value: Color }; uGather: { value: Color }; uDropInk: { value: Color } } {
  return { uStraw: { value: new Color() }, uGather: { value: new Color() }, uDropInk: { value: new Color() } };
}
export function setDewDrop(u: Record<string, { value: unknown } | undefined>, c: DewColours): void {
  (u.uStraw!.value as Color).setRGB(...c.straw); (u.uGather!.value as Color).setRGB(...c.gather); (u.uDropInk!.value as Color).setRGB(...c.ink);
}
export const DEW_DROP_UNIFORMS_GLSL = /* glsl */ `
uniform vec3 uStraw;
uniform vec3 uGather;
uniform vec3 uDropInk;
`;

/** Reduce Motion (read live by the scene, parts/build.ts): the dew holds still, every bead whole, the runners and their trails gone; the change eases over D_SMALL. */
export const dewMotion = { still: false };

/** The mock's own random numbers (a linear congruential generator), so a seed lays the same dew each time. */
export function dewRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
/** Adds a bead to `placed` when it touches none already there (a droplet that touches another would have merged with it): the mock's rule, its pixels given by `px`. */
export function dewFits(placed: [number, number, number][], x: number, y: number, r: number, px: number): boolean {
  for (const [a, b, q] of placed) if (Math.hypot(x - a, y - b) < (r + q) * 1.25 + 0.6 * px) return false;
  placed.push([x, y, r]);
  return true;
}
/** The mock's bead sizes (its pixels, before DEW_K): most small, a few middling, a rare large one. */
export function dewSize(rnd: () => number): number {
  const u = rnd();
  return u < 0.68 ? 1.1 + rnd() * 1.3 : u < 0.94 ? 2.4 + rnd() * 1.2 : 3.6 + rnd() * 0.9;
}
