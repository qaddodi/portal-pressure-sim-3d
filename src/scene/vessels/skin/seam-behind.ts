// A growing arm whose seam stands behind its own see-through junction, as the figure faces (the camera looks along -z), keeps its tube whole: the host covers the skin's part,
// so a cut there ends in the open, seen through a see-through vein (the varices' drain at the azygos: a ragged notch).
import { SKIN_CUT_NONE, type SkinMesh } from './types.ts';
import { sinks, vesselsBehind } from '../../compositor.ts';

/** The share of an arm's seam ring behind the other arms, 0..1: a ring vertex is covered when a vertex of theirs is within `near` arm radii across the view and a radius in front. */
export function seamCovered(mesh: SkinMesh, arm: number, near = 0.6): number {
  const r = mesh.junction.arms[arm]!.restR, p = mesh.position, ring = mesh.seamVerts[arm] ?? [];
  const own = (v: number): number => (arm < 4 ? mesh.weight[4 * v + arm]! : mesh.weight2[2 * v + arm - 4]!);
  let hid = 0;
  for (const s of ring) {
    for (let v = 0; v < p.length / 3; v++) {
      if (p[3 * v + 2]! - p[3 * s + 2]! > r && own(v) < 0.5 && Math.hypot(p[3 * v]! - p[3 * s]!, p[3 * v + 1]! - p[3 * s + 1]!) < near * r) { hid++; break; }
    }
  }
  return ring.length ? hid / ring.length : 0;
}
/** The share from which a seam ring counts as wholly behind (22 Dec, measured: the two hidden arms read 1.0, the next 0.5). */
export const COVERED = 0.9;

type Drawn = { mesh: SkinMesh | null };
/** The cut a vessel's TUBE is drawn with: the skins' cuts, less the end of a growing arm whose seam is behind its junction. The skin, the clot and the marks still read the seam from `cuts`. */
export function tubeCut(built: readonly Drawn[], cuts: ReadonlyMap<string, readonly [number, number]>, id: string): [number, number] {
  const c = cuts.get(id) ?? SKIN_CUT_NONE, out: [number, number] = [c[0]!, c[1]!];
  for (const { mesh } of built) {
    // (only where the junction is see-through, a vein the figure draws behind the organs: behind a solid one the cut end is out of sight)
    if (!mesh?.junction.arms.some((a) => sinks(a.vesselId, vesselsBehind()))) continue;
    mesh.junction.arms.forEach((a, i) => { if (a.vesselId === id && a.grow && seamCovered(mesh, i) >= COVERED) out[a.end] = SKIN_CUT_NONE[a.end]!; });
  }
  return out;
}
