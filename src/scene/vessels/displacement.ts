// What a tube's or a junction skin's vertex stage can push a vertex beyond the rest shape (GFX-12, bounds.ts): the numbers the keeper pads the bounding sphere with. Each is the shader's own maximum,
// read from the constant the shader is built from or held to it by tests/bounds.test.ts, so a shader that grows its reach fails there before it clips on a phone.
import type { BufferGeometry } from 'three';
import { SWELL_MAX, type Displacement } from '../bounds.ts';
import { CEL_STYLE } from '../cel-style.ts';
import { SHADOW_PX } from './cel-ink.ts';
import { TUBE_SAG } from './shaders.ts';

/** The tube's mate runs on a hair into the next (vessels/shaders.ts RUN_ON_PX), CSS px. */
export const RUN_ON_PX = 0.75;
/** A line's reach on the body, CSS px: the figure's widest line (CEL_STYLE.LINE_MAX; an artery's is held to it too) and the crossing shadow's band beyond it, and the run-on.
 *  The Circuit's bolder line (CIRC_INK_K) only draws with the Circuit on, where culling is off. */
export const TUBE_EDGE_PX = CEL_STYLE.LINE_MAX + SHADOW_PX + RUN_ON_PX;

/** The largest value of a one-component attribute (the tube's `rk` radius share, a skin's `restR`), 0 where the geometry has none. */
export function attributeMax(g: BufferGeometry, name: string): number {
  const a = g.getAttribute(name);
  let m = 0;
  if (a) for (let i = 0; i < a.count; i++) m = Math.max(m, a.getX(i));
  return m;
}

interface Live { inflate: { value: unknown }; hiPx: { value: unknown } }

/**
 * A tube's reach: `radius` is the radius it was built at times the largest `rk` share on it (the ring it is built at), `live` its own uniforms. Outward the vertex goes inflate + R (swell - 1) +
 * (R swell + line + band) TUBE_SAG, swell at most SWELL_MAX; in the screen the line, the band and the picked line's extra width, each in CSS px.
 */
export function tubeDisplacement(radius: number, live: Live, mapMoves = true): Displacement {
  const R = radius;
  return {
    world: () => Math.abs(live.inflate.value as number) + R * (SWELL_MAX - 1) + R * SWELL_MAX * TUBE_SAG,
    px: () => (TUBE_EDGE_PX + Math.abs(live.hiPx.value as number)) * (1 + TUBE_SAG),
    mapMoves,
  };
}

/** A junction skin's reach: the same rule over its own rest radius (`restR`), with the facet sag it carries per vertex (`sagK`, at most `sagMax`). No crossing shadow band. */
export function skinDisplacement(restMax: number, sagMax: number, live: Live, mapMoves = true): Displacement {
  return {
    world: () => Math.abs(live.inflate.value as number) + restMax * (SWELL_MAX - 1) + restMax * SWELL_MAX * sagMax,
    px: () => (CEL_STYLE.LINE_MAX + Math.abs(live.hiPx.value as number)) * (1 + sagMax),
    mapMoves,
  };
}
