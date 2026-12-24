// Two levels of the same organ, and which one a frame draws (review 16 Dec, MESH-01). The organs' surface is refined for the closest the camera can come (6x the whole figure), and was
// drawn like that at every zoom: on a phone at the
// whole-figure fit a stomach triangle covered a tenth of a pixel, and every triangle is paid for three to four times (fill, line, seat, the gut's depth pass, the veil's map). placed.ts
// LEVELS makes a second level, the same surface split
// where it bends by about a pixel; the bake keeps it beside the first (baked.ts LOD_SUFFIX), and this file is what lets one organ wear either: the SAME BufferGeometry object, its index
// and attributes replaced between frames, so
// every mesh, material, bound and consumer of the organ stays as it is and nothing is built twice. Both levels' arrays stay on the chip once they have been drawn (three keeps a buffer
// per attribute object), so a swap is a rebind.
import { flagValue } from '../../shared/debug/flags.ts';
import { BufferGeometry, type BufferAttribute, type Camera, type PerspectiveCamera, Vector3 } from 'three';

/** One level's arrays. */
export interface LodState { index: BufferAttribute; attrs: ReadonlyMap<string, BufferAttribute> }
export const stateOf = (g: BufferGeometry): LodState => ({ index: g.index!, attrs: new Map(Object.entries(g.attributes) as [string, BufferAttribute][]) });

/** The organ's geometry for ONE layer: the baked one's arrays under a geometry of its own (the page's figure and the split orbit's twin share the baked geometry, and a swap in place
 *  must not move the other's organ: the same reason
 *  liver-shape.ts ownLiverGeometry copies its). Attributes and index are the baked ones themselves, so nothing is uploaded twice. */
export function shellOf(g: BufferGeometry): BufferGeometry {
  const own = new BufferGeometry();
  own.setIndex(g.index);
  for (const name of Object.keys(g.attributes)) own.setAttribute(name, g.getAttribute(name));
  own.groups = g.groups.map((x) => ({ ...x }));
  own.drawRange = { ...g.drawRange };
  own.userData = g.userData;
  own.boundingBox = g.boundingBox?.clone() ?? null;
  own.boundingSphere = g.boundingSphere?.clone() ?? null;
  return own;
}

/** The two levels must be the same kind of surface to be swapped: the same attributes, each of the same width (a shader reads each by name). */
export function sameKind(a: LodState, b: LodState): string | null {
  for (const [k, v] of a.attrs) {
    const w = b.attrs.get(k);
    if (!w) return `level 1 has no '${k}'`;
    if (w.itemSize !== v.itemSize) return `'${k}' is ${w.itemSize} wide at level 1, ${v.itemSize} at level 0`;
  }
  for (const k of b.attrs.keys()) if (!a.attrs.has(k)) return `level 1 has '${k}', level 0 has not`;
  return null;
}

export class OrganLod {
  readonly geometry: BufferGeometry;
  private readonly levels: [LodState | null, LodState | null];
  private now: 0 | 1;
  /** `now`: the level the geometry holds. A level not yet in (null: the fine one of an organ whose first picture is its coarse one, A-5) arrives by `give`. */
  constructor(geometry: BufferGeometry, fine: LodState | null, coarse: LodState | null, now: 0 | 1 = 0) { this.geometry = geometry; this.levels = [fine, coarse]; this.now = now; }
  get level(): 0 | 1 { return this.now; }
  has(level: 0 | 1): boolean { return !!this.levels[level]; }
  /** A level that came in after the organ was built; the next frame's `set` may wear it. */
  give(level: 0 | 1, st: LodState): void { this.levels[level] = st; }
  /** Puts the organ at `level`; false when it is there already, or that level is not in yet. */
  set(level: 0 | 1): boolean {
    if (level === this.now || !this.levels[level]) return false;
    this.now = level;
    const st = this.levels[level]!, g = this.geometry;
    for (const [k, a] of st.attrs) if (g.getAttribute(k) !== a) g.setAttribute(k, a);
    g.setIndex(st.index);
    return true;
  }
}

/** Where the organ is drawn: how many device pixels a unit of the figure covers at its depth, and how far the camera has turned from straight on. */
export interface Seen { ppu: number; tilt: number }
const v = new Vector3(), e = new Vector3();
/** `centre` (world) as the camera sees it: `bufferH` is the drawing buffer's height in device pixels. */
export function seenFrom(cam: Camera, centre: Vector3, bufferH: number): Seen {
  const P = (cam as PerspectiveCamera).projectionMatrix.elements, depth = Math.max(1e-6, -v.copy(centre).applyMatrix4(cam.matrixWorldInverse).z);
  e.setFromMatrixPosition(cam.matrixWorld).sub(centre);   // (from the organ to the eye: the figure's front faces +z, so the turn is its angle to that axis)
  return { ppu: (bufferH * P[5]!) / (2 * depth), tilt: Math.acos(Math.min(1, Math.max(-1, e.z / Math.max(1e-9, e.length())))) };
}

/** The rule: level 1 while the figure is drawn small enough that its edges are about a pixel (device px per unit of the figure at most `PPU_MAX`) and the camera is near straight on
 *  (`TILT_MAX`, where the organ's wall
  *  stands up edge-on and its rows of triangles are a pixel or two across; tilted further the wall is seen and its fine rows are what shape it). A change takes a margin (HYST) the
  *  other way, so a figure sitting on the
 *  threshold does not swap every frame. */
export const PPU_MAX = 620, TILT_MAX = (14 * Math.PI) / 180, HYST = 0.12;
/** ?perf's Bench holds every organ at one level for a step (ui/perf/bench.ts); null is the rule. */
export const lodHold: { level: 0 | 1 | null } = { level: null };
/** `rule` false: an organ whose coarse level is not approved for every figure, drawn coarse only when the flag asks. */
export function levelFor(s: Seen, now: 0 | 1, rule = true): 0 | 1 {
  if (lodHold.level !== null) return lodHold.level;
  const forced = flagValue('lod');
  if (forced === '0') return 0;
  if (forced === '1') return 1;
  if (!rule) return 0;
  const k = now === 1 ? 1 + HYST : 1 - HYST;
  return s.ppu <= PPU_MAX * k && s.tilt <= TILT_MAX * k ? 1 : 0;
}
