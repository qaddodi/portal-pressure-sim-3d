// What the organ pass draws, thing by thing, so a frame in which only some of it changed draws only their part of the picture again (organ-still.ts).
// At rest the veins behind the organs (the cava, the mesenteric junction) step with every reading and a bleed runs in the stomach; every organ was drawn again for them.
import { Group, Scene, Vector4, type Camera, type Mesh, type Object3D, type WebGLRenderer } from 'three';
import { POOL_UNIFORMS } from './organs/organ-art.ts';
import { KeyHash, drawable, paintInto, placeInto, readsAny } from './organ-veil/scene-key.ts';
import type { Region } from './twin/region.ts';

/** The uniforms that only step the flow marks: they hold still in a kept picture, and step wherever a part of it is drawn again. */
const FLOW: ReadonlySet<string> = new Set(['time', 'streamTex', 'chainTex']);
/** The stomach's pool and stream: they change nothing outside `poolRegion` (organs/pool-region.ts). */
const POOL: ReadonlySet<string> = new Set(POOL_UNIFORMS);
const APART: ReadonlySet<string> = new Set([...FLOW, ...POOL]), UNSEEN: ReadonlySet<string> = new Set([...APART, 'uPhase']);
/** Above this share of the target, or this many separate parts, the whole pass is drawn. */
const MOST = 0.45;
/** The most parts one frame draws. */
export const PARTS = 3;

/** The organ pass as one frame draws it. */
export interface Sight {
  /** everything but the paint: the camera, the target, each thing's place and shape; NaN when it cannot be said */ place: number;
  objects: readonly Object3D[];
  /** each thing's paint, and its share of the pool's */ paint: Float64Array; pool: Float64Array;
  /** where the running pool is */ region: Region | null;
  sheet: MovingSheet | null;
  w: number; h: number;
}
/** A thing its own program moves (the ascites pool's back sheet): where it reaches this frame, and whether it is too faint for its wave to be seen (near the rest view). */
export interface MovingSheet { readonly o: Object3D; readonly region: Region; readonly faint: boolean }
export function sightOf(cam: Camera, w: number, h: number, extra: ArrayLike<number>, objects: readonly Object3D[], region: Region | null, sheet: MovingSheet | null = null): Sight {
  const things = objects.filter(drawable), n = things.length, paint = new Float64Array(n), pool = new Float64Array(n), at = new KeyHash();
  at.num(w); at.num(h); at.nums(extra); at.nums(cam.matrixWorld.elements); at.nums(cam.projectionMatrix.elements);
  things.forEach((o, i) => {
    if ((o as { isSkinnedMesh?: boolean }).isSkinnedMesh) at.bad = true;
    placeInto(at, o);
    const p = new KeyHash(), q = new KeyHash();
    paintInto(p, o, sheet?.faint && o === sheet.o ? UNSEEN : APART); paintInto(q, o, undefined, POOL);
    paint[i] = p.bad ? NaN : p.h; pool[i] = q.bad ? NaN : q.h;
  });
  return { place: at.bad ? NaN : at.h, objects: things, paint, pool, region, sheet, w, h };
}

/** Where `o` can put a pixel: the square round its bounding sphere, which bounds.ts keeps with its line and its width in; null when that is not known. */
export function regionOf(o: Object3D, cam: Camera, w: number, h: number): Region | null {
  const s = (o as Mesh).geometry.boundingSphere, m = o.matrixWorld.elements, v = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements;
  if (!o.frustumCulled || !s) return null;
  const c = s.center, r = s.radius * o.matrixWorld.getMaxScaleOnAxis();
  const X = m[0]! * c.x + m[4]! * c.y + m[8]! * c.z + m[12]!, Y = m[1]! * c.x + m[5]! * c.y + m[9]! * c.z + m[13]!, Z = m[2]! * c.x + m[6]! * c.y + m[10]! * c.z + m[14]!;
  const x = v[0]! * X + v[4]! * Y + v[8]! * Z + v[12]!, y = v[1]! * X + v[5]! * Y + v[9]! * Z + v[13]!, d = -(v[2]! * X + v[6]! * Y + v[10]! * Z + v[14]!);
  if (!(d - r > 1e-4) || p[11] !== -1) return null;
  // (a point of the sphere is at most r off in x and at least d - r away: its x over its depth is within r (1 + |x / d|) / (d - r) of the centre's)
  const box = (at: number, scale: number, shift: number, full: number): [number, number] => {
    const mid = (at / d) * scale - shift, off = Math.abs(scale) * r * (1 + Math.abs(at / d)) / (d - r);
    const lo = Math.floor((mid - off + 1) * 0.5 * full) - 2, hi = Math.ceil((mid + off + 1) * 0.5 * full) + 2;
    return [Math.min(full, Math.max(0, lo)), Math.min(full, Math.max(0, hi))];
  };
  const [x0, x1] = box(x, p[0]!, p[8]!, w), [y0, y1] = box(y, p[5]!, p[9]!, h);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
const reach = (s: Sight, o: Object3D, cam: Camera): Region | null => (s.sheet?.o === o ? s.sheet.region : regionOf(o, cam, s.w, s.h));
const meet = (a: Region, b: Region): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const both = (a: Region, b: Region): Region => {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};
/** `r` joined to the regions it meets, until none meet. */
function join(all: Region[], r: Region): void {
  for (let i = 0; i < all.length; i++) if (meet(all[i]!, r)) { const o = all.splice(i, 1)[0]!; join(all, both(o, r)); return; }
  all.push(r);
}

/** The things whose paint differs between two sights of the same places, by index; null when a place differs too. */
export function changedIn(a: Sight | null, b: Sight): number[] | null {
  if (!a || !(a.place === b.place) || a.objects.length !== b.objects.length) return null;
  const out: number[] = [];
  for (let i = 0; i < b.objects.length; i++) if (a.objects[i] !== b.objects[i]) return null; else if (a.paint[i] !== b.paint[i] || a.pool[i] !== b.pool[i]) out.push(i);
  return out;
}
/** The parts of the target `changed` (of `changedIn`) can have changed since `a`; null when the whole pass is the better draw. */
export function partsOf(a: Sight, b: Sight, changed: readonly number[], cam: Camera): Region[] | null {
  const all: Region[] = [];
  for (const i of changed) {
    if (a.paint[i] === b.paint[i] && (a.region || b.region)) { for (const r of [a.region, b.region]) if (r) join(all, r); continue; }
    // (where it is now, and where the picture has it: the same but for a sheet its program moves)
    for (const s of b.sheet?.o === b.objects[i] ? [a, b] : [b]) {
      const r = reach(s, b.objects[i]!, cam);
      if (!r) return null;
      if (r.w > 0 && r.h > 0) join(all, r);
    }
  }
  // (a thing whose flow marks step is drawn again whole or not at all: cut by a part's edge its marks would run on one side of it only)
  if (all.length) for (let again = true; again;) {
    again = false;
    for (const o of b.objects) {
      if (!flows(o)) continue;
      const r = reach(b, o, cam);
      if (!r) return null;
      if (r.w > 0 && r.h > 0 && all.some((q) => meet(q, r) && !holds(q, r))) { join(all, r); again = true; }
    }
  }
  return all.length > PARTS || all.reduce((n, r) => n + r.w * r.h, 0) > MOST * b.w * b.h ? null : all;
}
const holds = (q: Region, r: Region): boolean => q.x <= r.x && q.y <= r.y && q.x + q.w >= r.x + r.w && q.y + q.h >= r.y + r.h;
const FLOWS = new WeakMap<Object3D, { m: unknown; v: boolean }>();
function flows(o: Object3D): boolean {
  const m = (o as Mesh).material;
  let f = FLOWS.get(o);
  if (f?.m !== m) FLOWS.set(o, f = { m, v: readsAny(o, FLOW) });
  return f!.v;
}

const holder = new Scene(), shelves = new Map<number, Group>(), FIRST = -1e9, LAST = 1e9;
holder.matrixAutoUpdate = holder.matrixWorldAutoUpdate = false;   // (the things' matrices are the frame's already)
/** The order three.js gives `o` before its own: its nearest group's, as `cam` draws it. */
export function groupOrderOf(o: Object3D, cam: Camera): number {
  for (let p = o.parent; p; p = p.parent) if ((p as { isGroup?: boolean }).isGroup && p.layers.test(cam.layers)) return p.renderOrder;
  return 0;
}
function shelf(order: number): Object3D[] {
  let g = shelves.get(order);
  if (!g) { shelves.set(order, g = new Group()); g.renderOrder = order; g.layers.enableAll(); (holder.children as Object3D[]).push(g); }
  return g.children;
}
/** The regions of this draw, by part; the last is none, for what is drawn uncut. */
const cuts: (Region | null)[] = [], UNCUT = PARTS, box = new Vector4();
function cut(gl: WebGLRenderer, r: Region | null): void {
  gl.state.setScissorTest(r !== null);
  if (r) gl.state.scissor(box.set(r.x, r.y, r.w, r.h));
}
const views: WeakMap<Object3D, Object3D>[] = Array.from({ length: PARTS + 1 }, () => new WeakMap());
/** `o` as part `k` draws it: the thing itself, but its draw sets the part's scissor first, so one render draws every part. */
function viewOf(o: Object3D, k: number): Object3D {
  let v = views[k]!.get(o);
  if (!v) {
    const before: Object3D['onBeforeRender'] = (...a) => { cut(a[0], cuts[k] ?? null); o.onBeforeRender(...a); };
    views[k]!.set(o, v = Object.create(o, { onBeforeRender: { value: before }, children: { value: [] } }) as Object3D);
  }
  return v;
}
/** One render: `under` (the picture kept, which leaves the parts open), then the things of `s` that can reach into each part, in the pass's own order, cut to it, then `over`, uncut. */
export function drawParts(gl: Pick<WebGLRenderer, 'render'>, cam: Camera, s: Sight, parts: readonly Region[], under: Object3D, over: readonly Object3D[]): void {
  cuts.length = 0; cuts.push(...parts);
  shelf(FIRST).push(under);
  for (const o of parts.length ? s.objects : []) {
    const q = reach(s, o, cam);
    parts.forEach((r, k) => { if (!q || meet(q, r)) shelf(groupOrderOf(o, cam)).push(viewOf(o, k)); });
  }
  for (const o of over) shelf(LAST).push(viewOf(o, UNCUT));
  // (a caller's renderer that draws nothing, a test's, has no state to lift)
  try { gl.render(holder, cam); } finally { for (const g of shelves.values()) g.children.length = 0; }
}
