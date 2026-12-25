// The Sinusoid is built far wider than a phone shows (400 µm along), so most of its triangles were shaded and thrown away every frame: only what the camera can see is drawn.
// Same picture: whole runs of triangles are left out, in their built order (a second geometry over the same vertex buffers), and off-screen copies of the instanced shapes.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, Mesh, Vector3, type Camera, type Object3D } from 'three';

export interface Win { x0: number; x1: number; y0: number; y1: number }
/** Triangles to a run, and how far (µm) a vertex can stand from where it was built (the vertex shader's lumen, inlet and line). */
export const CHUNK = 64, MARGIN = 16;
/** A part smaller than this is drawn whole (indices). */
const SMALL = 6000;
/** The slack (µm) a new window keeps round what is seen, so a slow pan does not rewrite it every frame. */
const SLACK = 10;
/** The depths (µm) between which everything culled lies: over the plates' tops and under the ground. */
const DEPTHS = [4, -14] as const;

const inv = new Matrix4(), near = new Vector3(), far = new Vector3();
/** The stretch of the scene's plane the camera sees, in `group`'s own units; null when it cannot be told (draw all). */
export function seenWindow(camera: Camera, group: Object3D): Win | null {
  inv.copy(group.matrixWorld).invert();
  const w: Win = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const nx of [-1, 1]) for (const ny of [-1, 1]) {
    near.set(nx, ny, -1).unproject(camera).applyMatrix4(inv);
    far.set(nx, ny, 1).unproject(camera).applyMatrix4(inv);
    for (const z of DEPTHS) {
      const t = (z - near.z) / (far.z - near.z);
      if (!(t >= 0 && t < Infinity)) return null;
      const x = near.x + (far.x - near.x) * t, y = near.y + (far.y - near.y) * t;
      w.x0 = Math.min(w.x0, x); w.x1 = Math.max(w.x1, x); w.y0 = Math.min(w.y0, y); w.y1 = Math.max(w.y1, y);
    }
  }
  return w;
}
const grow = (w: Win, d: number): Win => ({ x0: w.x0 - d, x1: w.x1 + d, y0: w.y0 - d, y1: w.y1 + d });
const area = (w: Win): number => (w.x1 - w.x0) * (w.y1 - w.y0);
/** The window to draw: the one kept while it still holds what is seen and is not much larger than it, else a new one. */
export function keptWindow(kept: Win | null, seen: Win): Win {
  const need = grow(seen, MARGIN);
  if (kept && kept.x0 <= need.x0 && kept.x1 >= need.x1 && kept.y0 <= need.y0 && kept.y1 >= need.y1 && area(kept) <= 2 * area(grow(need, SLACK))) return kept;
  return grow(need, SLACK);
}

/** One shape's runs: where each lies, and the second geometry that holds the runs a window touches. */
export class Cut {
  readonly geometry = new BufferGeometry();
  private bounds = new Float32Array(0);
  private index: BufferAttribute | null = null;
  private position: BufferAttribute | null = null;
  private versions = '';
  private win: Win | null = null;
  readonly master: BufferGeometry;
  constructor(master: BufferGeometry) { this.master = master; }
  private versionsNow(): string { return `${this.master.index!.version} ${(this.master.getAttribute('position') as BufferAttribute).version}`; }
  /** True when the shape was built again since its runs were measured. */
  get stale(): boolean {
    return this.index !== this.master.index || this.position !== this.master.getAttribute('position') || this.versions !== this.versionsNow();
  }
  /** Finds where each run of triangles lies. */
  measure(): void {
    this.index = this.master.index!; this.position = this.master.getAttribute('position') as BufferAttribute; this.versions = this.versionsNow(); this.win = null;
    const ix = this.index.array, p = this.position.array, runs = Math.ceil(ix.length / (CHUNK * 3));
    if (this.bounds.length !== runs * 4) this.bounds = new Float32Array(runs * 4);
    for (let r = 0; r < runs; r++) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let i = r * CHUNK * 3, e = Math.min(ix.length, i + CHUNK * 3); i < e; i++) {
        const v = ix[i]! * 3, x = p[v]!, y = p[v + 1]!;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      this.bounds.set([x0, x1, y0, y1], r * 4);
    }
  }
  /** The geometry holding the runs `win` touches, written again only when the window or the shape changed. */
  at(win: Win): BufferGeometry {
    const g = this.geometry, m = this.master, src = this.index!.array, b = this.bounds;
    for (const k in m.attributes) if (g.attributes[k] !== m.attributes[k]) g.setAttribute(k, m.attributes[k]!);
    g.boundingSphere = m.boundingSphere;
    if (win === this.win) return g;
    this.win = win;
    let out = g.index;
    if (!out || out.array.length < src.length) { out = new BufferAttribute(new Uint32Array(src.length), 1).setUsage(DynamicDrawUsage); g.setIndex(out); }
    const to = out.array as Uint32Array;
    let n = 0, from = -1;
    // (neighbouring runs that are kept go over in one copy)
    for (let r = 0, runs = b.length / 4; r <= runs; r++) {
      const kept = r < runs && !(b[r * 4 + 1]! < win.x0 || b[r * 4]! > win.x1 || b[r * 4 + 3]! < win.y0 || b[r * 4 + 2]! > win.y1);
      if (kept) { if (from < 0) from = r * CHUNK * 3; continue; }
      if (from < 0) continue;
      const run = src.subarray(from, Math.min(src.length, r * CHUNK * 3));
      to.set(run, n); n += run.length; from = -1;
    }
    g.setDrawRange(0, n);
    out.clearUpdateRanges(); out.addUpdateRange(0, n); out.needsUpdate = true;
    return g;
  }
}

/** An instanced mesh's copies: all of them as last written, and the ones inside the window moved to the front. */
export class Copies {
  private all = new Float32Array(0);
  private colours = new Float32Array(0);
  private count = 0;
  private version = -1;
  private win: Win | null = null;
  readonly mesh: InstancedMesh;
  constructor(mesh: InstancedMesh) { this.mesh = mesh; }
  apply(win: Win | null): void {
    const mesh = this.mesh, m = mesh.instanceMatrix, c = mesh.instanceColor;
    const written = m.version !== this.version;
    if (!written && win === this.win) return;
    if (written) {
      // (the host wrote every copy afresh: keep them all, so a later window can bring any of them back without a write)
      this.count = mesh.count;
      if (this.all.length !== m.array.length) this.all = new Float32Array(m.array.length);
      this.all.set((m.array as Float32Array).subarray(0, this.count * 16));
      if (c) { if (this.colours.length !== c.array.length) this.colours = new Float32Array(c.array.length); this.colours.set((c.array as Float32Array).subarray(0, this.count * 3)); }
    }
    this.win = win;
    const all = this.all, to = m.array as Float32Array;
    let n = 0;
    for (let i = 0; i < this.count; i++) {
      const o = i * 16, x = all[o + 12]!, y = all[o + 13]!;
      if (win && (x < win.x0 || x > win.x1 || y < win.y0 || y > win.y1)) continue;
      for (let k = 0; k < 16; k++) to[n * 16 + k] = all[o + k]!;
      if (c) for (let k = 0; k < 3; k++) (c.array as Float32Array)[n * 3 + k] = this.colours[i * 3 + k]!;
      n++;
    }
    mesh.count = n;
    // (only the copies now drawn go up to the chip, as Cut.at does: the tail past `count` is never read)
    m.clearUpdateRanges(); m.addUpdateRange(0, n * 16); m.needsUpdate = true;
    if (c) { c.clearUpdateRanges(); c.addUpdateRange(0, n * 3); c.needsUpdate = true; }
    this.version = m.version;
  }
}

interface State { win: Win | null; cuts: Map<BufferGeometry, Cut>; copies: Map<InstancedMesh, Copies>; masters: WeakMap<BufferGeometry, BufferGeometry> }
const states = new WeakMap<Object3D, State>();

/** Before a frame is drawn: every part under `group` draws what `camera` can see; null: everything (a dive, where the scene is moving under the eye). */
export function cullView(group: Object3D, camera: Camera | null): void {
  let s = states.get(group);
  if (!s) states.set(group, s = { win: null, cuts: new Map(), copies: new Map(), masters: new WeakMap() });
  const seen = camera && group.visible ? seenWindow(camera, group) : null;
  const win = s.win = seen ? keptWindow(s.win, seen) : null;
  // (one shape a frame has its runs measured, so the first frame after a landing pays for no more than one: until then it is drawn whole)
  let measured = false;
  group.traverse((o) => {
    if (o instanceof InstancedMesh) {
      let c = s.copies.get(o);
      if (!c) s.copies.set(o, c = new Copies(o));
      c.apply(win);
    } else if (o instanceof Mesh) {
      const g = o.geometry as BufferGeometry, master = s.masters.get(g) ?? g;
      o.geometry = master;
      if (!win || !master.index || master.index.count < SMALL) return;
      let cut = s.cuts.get(master);
      if (!cut) { s.cuts.set(master, cut = new Cut(master)); s.masters.set(cut.geometry, master); }
      if (cut.stale) { if (measured) return; cut.measure(); measured = true; }
      o.geometry = cut.at(win);
    }
  });
}
