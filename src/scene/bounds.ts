// Culling for meshes whose vertex stage moves them (GFX-12, review of 2 Dec 2026). A tube is pushed out by its live width, its line and its crossing shadow; an organ by its
// hull. None of that is in the
// geometry, so the mesh's own bounding sphere (the rest shape) is too small, and each such mesh had `frustumCulled = false` set by hand instead: 37 of them, so nothing off
// the screen was ever skipped.
//
// One owner now. A mesh is registered with what its stage can add to its rest sphere, in the two units the shaders use: SCENE units (a live width, an inflate) and CSS px (a line, a band: converted
// to scene units at the mesh's own depth, the way the shaders convert them, `wpcGlsl`). Every frame, before the passes, the keeper sets each geometry's bounding sphere to its rest sphere plus both,
// and switches culling off for the meshes that move onto another course while the Circuit is on (their vertices stand on the map, far from the body's sphere; vessels/vessel-object.ts).
// `tests/bounds.test.ts` holds every number here to the shader that spends it.
import { Sphere, Vector3, type BufferGeometry, type Camera, type Mesh } from 'three';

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
