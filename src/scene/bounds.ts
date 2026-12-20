// Culling for meshes whose vertex stage moves them (GFX-12, review of 2 Dec 2026). A tube is pushed out by its live width, its line and its crossing shadow; an organ by its
// hull. None of that is in the
// geometry, so the mesh's own bounding sphere (the rest shape) is too small, and each such mesh had `frustumCulled = false` set by hand instead: 37 of them, so nothing off
// the screen was ever skipped.
//
// One owner now. A mesh is registered with what its stage can add to its rest sphere, in the two units the shaders use: SCENE units (a live width, an inflate) and CSS px (a line, a band: converted
// to scene units at the mesh's own depth, the way the shaders convert them, `wpcGlsl`). Every frame, before the passes, the keeper sets each geometry's bounding sphere to its rest sphere plus both,
// and switches culling off for the meshes that move onto another course while the Circuit is on (their vertices stand on the map, far from the body's sphere; vessels/vessel-object.ts).
// `tests/bounds.test.ts` holds every number here to the shader that spends it.
import { Sphere, Vector3, type BufferGeometry, type Camera, type Mesh, type ShaderMaterial } from 'three';
import { CEL_STYLE } from './cel-style.ts';
import { SHADOW_PX } from './vessels/cel-ink.ts';
import { TUBE_SAG } from './vessels/shaders.ts';

/** The most a vessel's live width can be over the width its tube was built at, and the least: the clamp of `swellOf` in glsl-shared.ts and of the tube's main() in
 *  vessels/shaders.ts (held by tests/bounds.test.ts). */
export const SWELL_MAX = 8, SWELL_MIN = 0.2;
/** Slack on the pixel pad: the keeper reads the meshes' world positions as of the last frame, so a camera that moved since sees a depth a hair off. */
const PX_SLACK = 1.5;

export interface Displacement {
  /** The most the vertex stage can push a vertex outward beyond the rest shape, in scene units (a function: a live uniform counts). */
  world(): number;
  /** The most it can push in screen space, in CSS px (a line's width, a shadow's band; a function for the same reason). */
  px(): number;
  /** True for a mesh whose vertices leave the body's course while the Circuit is on: it is never culled then (its rest sphere is where the BODY is). */
  mapMoves: boolean;
}

interface Entry { geometry: BufferGeometry; rest: Sphere; meshes: Mesh[]; specs: Displacement[]; wrote: Sphere; }

const _c = new Vector3(), _p = new Vector3();

export class BoundsKeeper {
  private readonly byGeometry = new Map<BufferGeometry, Entry>();
  /** How many meshes are registered and, at the last update, how many were left to the frustum (?perf, tests). */
  readonly stats = { meshes: 0, culling: 0 };

  /** Registers `mesh` (its geometry's rest sphere is taken now) and turns its culling on; the keeper owns the flag from here. */
  add(mesh: Mesh, d: Displacement): void {
    const g = mesh.geometry;
    let e = this.byGeometry.get(g);
    if (!e) {
      if (!g.boundingSphere) g.computeBoundingSphere();
      e = { geometry: g, rest: g.boundingSphere!.clone(), meshes: [], specs: [], wrote: g.boundingSphere!.clone() };
      this.byGeometry.set(g, e);
    }
    if (!e.meshes.includes(mesh)) { e.meshes.push(mesh); e.specs.push(d); this.stats.meshes++; }
    mesh.frustumCulled = true;
  }

  /** Unregisters a mesh (a part taken away); its geometry's sphere is left as it was. */
  remove(mesh: Mesh): void {
    // (by scan: a mesh whose geometry was swapped is no longer found by it)
    for (const [g, e] of this.byGeometry) {
      const i = e.meshes.indexOf(mesh);
      if (i < 0) continue;
      e.meshes.splice(i, 1); e.specs.splice(i, 1); this.stats.meshes--;
      if (!e.meshes.length) this.byGeometry.delete(g);
      return;
    }
  }

  clear(): void { this.byGeometry.clear(); this.stats.meshes = 0; this.stats.culling = 0; }

  /**
   * Sets every registered geometry's sphere for this frame. `cam` is the figure's perspective camera, `resY` the figure's height in CSS px (the shaders' `res.y`), `circT` the Circuit's share of the
   * change (0 on the body). The pass's matrices are the last frame's (the scene updates them inside the pass), which the pixel slack covers.
   */
  update(cam: Camera, resY: number, circT: number): void {
    const proj = (cam as { projectionMatrix?: { elements: number[] } }).projectionMatrix;
    const p11 = proj ? Math.abs(proj.elements[5]!) : 1;
    const perDepth = p11 > 1e-6 && resY > 0 ? (2 / (p11 * resY)) * PX_SLACK : 0;   // (scene units under one CSS px, per unit of depth: wpcGlsl without the depth)
    let culling = 0;
    for (const e of this.byGeometry.values()) {
      let world = 0, px = 0;
      for (const s of e.specs) { world = Math.max(world, s.world()); px = Math.max(px, s.px()); }
      let pad = world;
      if (px > 0) {
        const m = e.meshes[0]!;
        _c.copy(e.rest.center).applyMatrix4(m.matrixWorld);
        _p.setFromMatrixPosition(cam.matrixWorld);
        pad += px * perDepth * (_c.distanceTo(_p) + e.rest.radius);
      }
      // (a geometry whose points were moved and whose sphere was computed again since the last frame has a new rest shape: what stands there is not what this keeper wrote)
      let sphere = e.geometry.boundingSphere;
      if (!sphere) { e.geometry.computeBoundingSphere(); sphere = e.geometry.boundingSphere!; e.rest.copy(sphere); }
      else if (sphere.radius !== e.wrote.radius || !sphere.center.equals(e.wrote.center)) e.rest.copy(sphere);
      sphere.center.copy(e.rest.center);
      sphere.radius = e.rest.radius + pad;
      e.wrote.copy(sphere);
      for (let i = 0; i < e.meshes.length; i++) {
        // (a mesh whose geometry was swapped since it was registered has a sphere this entry does not own: it is left to be drawn, never culled by a stale one)
        const on = e.meshes[i]!.geometry === e.geometry && !(e.specs[i]!.mapMoves && circT > 0);
        e.meshes[i]!.frustumCulled = on;
        if (on) culling++;
      }
    }
    this.stats.culling = culling;
  }
}

// ---- what each kind of mesh can add (the specs the keeper is given) ----
// A tube's or a junction skin's vertex stage can push a vertex beyond the rest shape; each number is the shader's own maximum, read from the constant the shader is built
// from or held to it by tests/bounds.test.ts.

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

// An organ's outline hull is pushed out along its smoothed normal by its width, set in the figure's units (so it scales with the figure, as the original's does) and never under one
// device pixel; the seat (the AO halo) is the same hull, wider. The fill never moves.

/** The figure's units in one scene unit: the `300.0` in ORGAN_INK_VS (held by tests/bounds.test.ts). */
export const ORGAN_FIGURE_UNITS = 300;

export function organDisplacement(ink: ShaderMaterial, seat: ShaderMaterial | null): Displacement {
  const u = ink.uniforms;
  return {
    world: () => (Math.max(u.px!.value as number, (seat?.uniforms.px?.value as number | undefined) ?? 0) + Math.abs((u.hiPx?.value as number | undefined) ?? 0)) / ORGAN_FIGURE_UNITS,
    px: () => 2,
    mapMoves: false,
  };
}
