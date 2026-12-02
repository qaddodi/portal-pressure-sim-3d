// What the Lobule's vessels have behind them under a stain (Mohammad, 2 Dec 2026: "stray pink bands and gaps along the portal venule edge"). Under a stain a channel's outer share and the hull round
// it were one fixed cord pink, to hide the dark floor between the cells, so where the tissue behind a channel is a septum (grey, blue or eosin collagen) that pink stood out as a band round it.
// Now the share and the hull wear what is really there: the cords' pink under the strands as the plate lays them (the same arrival times, the same stain half, the same detail window), so a
// channel through a septum is the septum's own colour, lined by its black wall, and through the cords it is the cords' pink as before.
// This file: the shader's twin of the plate's strands read (plate.ts, the `uStrK` block) and the one set of uniforms the plate and every vessel share.
import { DataTexture, Vector4 } from 'three';
import type { Texture } from 'three';

/** The strands' arrival-time scale and the strands' own narrow reveal front (strands.ts STRAND_T_MAX and STRAND_FRONT_H: tests/strand-detail.test.ts pins the twins). */
export const BEHIND_T_MAX = 0.97, BEHIND_FRONT_H = 0.022;

/** The uniforms the plate shader and the vessels read the strands through: one object each, shared by reference (the plate writes them, the vessels read). */
export interface BehindUniforms {
  uStr: { value: Texture }; uStrT: { value: Texture }; uStrD: { value: Texture }; uSG: { value: number }; uTG: { value: number }; uVG: { value: number };
  uDet: { value: Vector4 }; uDetHalf: { value: number }; uBehindSide: { value: number };
}
const clear = (): DataTexture => { const t = new DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };
/** The arrival times' texel for 'never' (255, 128, 0, 0 reads as no strand anywhere). */
const never = (): DataTexture => { const t = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };
export const behindUniforms = (): BehindUniforms => ({
  uStr: { value: clear() }, uStrT: { value: never() }, uStrD: { value: clear() }, uSG: { value: 0 }, uTG: { value: 0 }, uVG: { value: 0 },
  uDet: { value: new Vector4(0, 0, 1, 0) }, uDetHalf: { value: 0 }, uBehindSide: { value: 1 },
});

/** The shader chunk: the uniforms and `retBehind(xy, cyto)`, the colour of the plate there with the strands laid over `cyto`
 *  (xy: the part's local position; the plate is centred on the lobule). Call it where the derivatives are read, before any discard (it samples with implicit levels). */
export const RET_BEHIND_GLSL = /* glsl */ `
uniform sampler2D uStr;
uniform sampler2D uStrT;
uniform sampler2D uStrD;
uniform float uSG;
uniform float uTG;
uniform float uVG;
uniform vec4 uDet;
uniform float uDetHalf;
uniform float uBehindSide;
float behindFront(float t, float p) { return t > 0.995 ? 0.0 : smoothstep(t - ${BEHIND_FRONT_H.toFixed(3)}, t + ${BEHIND_FRONT_H.toFixed(3)}, p); }
vec3 retBehind(vec2 xy, vec3 cyto) {
  vec2 uv = clamp(xy / uBehindSide + 0.5, 0.0, 1.0);
  vec3 at = texture2D(uStrT, uv).rgb / ${BEHIND_T_MAX.toFixed(2)};
  float vis = max(max(behindFront(at.r, uSG), behindFront(at.g, uTG)), behindFront(at.b, uVG));
  vec4 st = texture2D(uStr, vec2(0.5 + uv.x * 0.5, uv.y));
  vec2 qd = vec2((uv.x - uDet.x) / uDet.z, 1.0 - ((1.0 - uv.y) - uDet.y) / uDet.z);
  vec4 sd = texture2D(uStrD, clamp(qd, 0.0, 1.0));
  float kd = uDet.w * smoothstep(0.0, 0.03, min(min(qd.x, 1.0 - qd.x), min(qd.y, 1.0 - qd.y))) * uDetHalf;
  vec4 kl = mix(st, sd, kd) * vis;
  return kl.rgb + cyto * (1.0 - kl.a);
}`;
