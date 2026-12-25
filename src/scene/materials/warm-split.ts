// The splash builds only the shaders the first picture draws; the rest are built just after the lift, off the frame
// (23 Dec: an iPhone with none cached built all 104 under the splash, 11.5 s; the first picture draws 17).
import type { Camera, Material, Mesh, Object3D } from 'three';
import { clock } from '../../clock/frame.ts';
import { whenQuiet, type QuietJob } from '../../clock/idle.ts';
import { knownName } from '../../shared/debug/flags.ts';
import { drawnPrograms, linking, primeFirstUse, primeForCompile, warmPrograms, WARM_SLICE_MS, type WarmRenderer } from './warm.ts';

export interface Split { first: Object3D[]; rest: Object3D[] }

/** A plain start (?perf, a reload's mark, or words the app does not read, such as a messaging app's tracking tag) opens on the resting body;
 *  a link to a slide or a tool builds everything first. */
export function plainStart(search: string): boolean {
  return [...new URLSearchParams(search).keys()].every((k) => k === 'perf' || k === 'r' || !knownName(k));
}

/** One object for each material, shown ones first (every parent visible); of the rest, those under `last` (the closer views) come last. */
export function splitForFirstPicture(scene: Object3D, last: readonly Object3D[] = []): Split {
  const seen = new Set<string>(), first: Object3D[] = [], rest: Object3D[] = [];
  const take = (o: Object3D, into: Object3D[]): void => {
    const m = (o as Mesh).material as Material | Material[] | undefined;
    if (!m) return;
    const inst = (o as { isInstancedMesh?: boolean }).isInstancedMesh ? 'i' : '';
    const keys = (Array.isArray(m) ? m : [m]).map((x) => x.uuid + inst);
    if (keys.every((k) => seen.has(k))) return;
    for (const k of keys) seen.add(k);
    into.push(o);
  };
  const shown = (o: Object3D): void => {
    if (!o.visible) return;
    take(o, first);
    for (const c of o.children) shown(c);
  };
  shown(scene);
  const later = new Set(last);
  const other = (o: Object3D): void => {
    if (later.has(o)) return;
    take(o, rest);
    for (const c of o.children) other(c);
  };
  other(scene);
  for (const root of last) root.traverse((o) => take(o, rest));
  return { first, rest };
}

/** One object's shaders asked for, keyed on the target the figure is drawn into (warm.ts warmPrograms says why). */
function compileInto(gl: WarmRenderer, o: Object3D, camera: Camera, scene: Object3D, target: unknown): void {
  const prev = target && gl.getRenderTarget ? gl.getRenderTarget() : null;
  if (target && gl.setRenderTarget) gl.setRenderTarget(target);
  try { gl.compile!(o, camera, scene); } catch { /* (left to its own first draw, which says why) */ } finally { if (target && gl.setRenderTarget) gl.setRenderTarget(prev); }
}

/** Under the splash: the first picture's shaders, in slices, then their links and first-use reads. */
export async function warmShown(gl: WarmRenderer, split: Split, scene: Object3D, camera: Camera, target: unknown, beat?: () => void): Promise<void> {
  if (!gl.compile) { await warmPrograms(gl, scene, camera, target, beat); return; }
  primeForCompile(scene);
  let from = clock.now();
  for (const o of split.first) {
    compileInto(gl, o, camera, scene, target);
    if (clock.now() - from > WARM_SLICE_MS) { await new Promise<void>((done) => { clock.afterReal(done, 0, 'warm-slice'); }); beat?.(); from = clock.now(); }
  }
  const programs = drawnPrograms(gl, scene);
  await linking(programs, beat);
  await primeFirstUse(programs, beat);
}

/** After the lift: the rest, a few each quiet slice (`rush` when a dive waits), and `done` once all have linked. */
export function warmRest(gl: WarmRenderer, split: Split, scene: Object3D, camera: Camera, target: () => unknown,
  step: () => void, done: () => void): QuietJob {
  const queue = [...split.rest];
  return whenQuiet(() => {
    const o = queue.shift();
    if (o) { compileInto(gl, o, camera, scene, target()); step(); return false; }
    void linking(drawnPrograms(gl, scene, true)).then(done);
    return true;
  }, { tag: 'warm-rest', budgetMs: 8, maxWaitMs: 1500 });
}
