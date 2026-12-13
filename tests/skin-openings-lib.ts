// What the two opening tests share (tests/skin-every-opening.test.ts, tests/skin-topology.test.ts): the frames of a patient with the umbilical route shut and one with it open, which of a skin's arms can be hidden
// (read from the presence rule, never from a list of ids), and the boundary loops of a mesh.
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { NETWORK_BY_ID, presenceOf, type PresenceFrame } from '../src/scene/vessels/network.ts';
import type { SkinArm, SkinJunction, SkinMesh } from '../src/scene/vessels/skin/types.ts';

/** A preset's last frame, as the host sends it. */
export async function frameOf(preset: string): Promise<PresenceFrame> {
  const out: { type: string }[] = [], core = createCore((m: { type: string }) => out.push(m));
  await core.handle({ type: 'init' }); await core.handle({ type: 'preset', id: preset, reqId: 1 });
  core.dispose();
  return out.filter((m) => m.type === 'frame').at(-1) as never;
}

/** The states the presence rule has for a skin's permanent vessels: the umbilical route shut (healthy) or open (csph), seen from the body or from the Circuit (where the liver's beds are drawn). */
export interface OpeningState { name: string; frame: PresenceFrame; circuit: boolean }
export async function openingStates(): Promise<OpeningState[]> {
  const frames = { 'route shut': await frameOf('healthy'), 'route open': await frameOf('csph') };
  return Object.entries(frames).flatMap(([name, frame]) => [false, true].map((circuit) => ({ name: `${name}, ${circuit ? 'Circuit' : 'body'}`, frame, circuit })));
}

/** Whether an arm's tube is drawn in a state: the app's own presence rule (network.ts presenceOf). */
export function drawn(a: Pick<SkinArm, 'vesselId'>, s: OpeningState): boolean {
  return presenceOf(NETWORK_BY_ID.get(a.vesselId)!, s.frame, { collaterals: false, circuit: s.circuit }) === 'shown';
}

/**
 * The openings a junction table leaves. A PERMANENT arm of a skin is part of its one static mesh whatever its tube does, so with the tube not drawn its mouth stays open in the host's wall (the host tube is cut away under the
 * skin) and you look through it. That is only no hole where nothing runs through the skin any more: at most ONE arm still stands (a liver bed's artery that ends in the liver, the epigastric node with the route shut).
 * A GROWING arm has its own answer (the skin's second shape, or no skin and the tubes run on), so it is not asked. `standing` counts every arm that can be drawn: the permanent ones whose tube is, and every growing arm (the worst case, all there).
 */
export function openingsOf(junctions: readonly SkinJunction[], states: readonly OpeningState[]): string[] {
  const out: string[] = [];
  for (const j of junctions) for (const s of states) {
    const hidden = j.arms.filter((a) => !a.grow && !drawn(a, s));
    const standing = j.arms.filter((a) => a.grow || drawn(a, s));
    if (hidden.length && standing.length >= 2) out.push(`${j.node} (${s.name}): ${hidden.map((a) => a.vesselId).join(', ')} is a permanent arm with no tube drawn while ${standing.map((a) => a.vesselId).join(', ')} stand`);
  }
  return [...new Set(out)];
}

/** The boundary loops of a triangle list: each a set of vertex ids. `bad` counts edges that more than two triangles share (a non-manifold seam). */
export function boundaryLoops(index: ArrayLike<number>): { loops: number[][]; bad: number } {
  const count = new Map<string, number>(), next = new Map<number, number[]>();
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = index[t + k]!, b = index[t + (k + 1) % 3]!, key = a < b ? `${a},${b}` : `${b},${a}`;
    count.set(key, (count.get(key) ?? 0) + 1);
  }
  let bad = 0;
  for (const [key, c] of count) {
    if (c > 2) bad++;
    if (c !== 1) continue;
    const [a, b] = key.split(',').map(Number) as [number, number];
    next.set(a, [...(next.get(a) ?? []), b]); next.set(b, [...(next.get(b) ?? []), a]);
  }
  const seen = new Set<number>(), loops: number[][] = [];
  for (const s of next.keys()) {
    if (seen.has(s)) continue;
    const comp = [s], todo = [s]; seen.add(s);
    while (todo.length) for (const w of next.get(todo.pop()!)!) if (!seen.has(w)) { seen.add(w); comp.push(w); todo.push(w); }
    loops.push(comp);
  }
  return { loops, bad };
}

/** The loops of a mesh that are no arm's seam ring, and the arms whose ring is not a loop. */
export function strayLoops(mesh: Pick<SkinMesh, 'index' | 'seamVerts'>): { stray: number; missing: number; bad: number } {
  const { loops, bad } = boundaryLoops(mesh.index), rings = mesh.seamVerts.map((r) => new Set(r));
  const isRing = (l: number[], r: Set<number>): boolean => l.length === r.size && l.every((v) => r.has(v));
  return { stray: loops.filter((l) => !rings.some((r) => isRing(l, r))).length, missing: rings.filter((r) => !loops.some((l) => isRing(l, r))).length, bad };
}

/** `mesh` with the triangles removed that an absent arm owns: any vertex whose weight on an absent arm is over a half (the pixels the skin's dither would drop whole). The mesh the viewer is left with. */
export function withoutArms(mesh: Pick<SkinMesh, 'index' | 'weight' | 'weight2'>, absent: readonly number[]): Uint32Array {
  const gone = (v: number): boolean => absent.reduce((s, i) => s + (i < 4 ? mesh.weight[4 * v + i]! : mesh.weight2[2 * v + i - 4]!), 0) > 0.5;
  const keep: number[] = [];
  for (let t = 0; t < mesh.index.length; t += 3) if (!gone(mesh.index[t]!) && !gone(mesh.index[t + 1]!) && !gone(mesh.index[t + 2]!)) keep.push(mesh.index[t]!, mesh.index[t + 1]!, mesh.index[t + 2]!);
  return Uint32Array.from(keep);
}
