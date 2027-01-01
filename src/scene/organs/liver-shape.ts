// The cirrhotic liver's shape on the 3D mesh: the figure's own displacement field (liver-morph.js liverField: the right lobe draws toward the hilum, the left
// lobe grows) applied to every vertex in the flat plane, and the regenerative nodules as bumps along the normal, larger and deeper with scarring (CIRR.nod, liverSurface).
// The mesh keeps its z; the figure's own rule is that the vessels never move, so the field is gentle (CIRR.field 0.5).
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { liverField, liverSurface } from '../disease/kit/liver-morph.js';
import { xPlane, x3, yPlane, y3 } from '../figure-frame.ts';
import { noduleBumpAt, rimDomeAt, rimScale } from './liver-texture.ts';
import { graftNormal, graftPoint } from './graft-cut.ts';
import { addFaceNormals, unitNormals } from './vertex-normals.ts';
import { type PlaneMap, mapX, mapY, unmapX, unmapY } from './placed-map.ts';


import { clock } from '../../clock/frame.ts';
/** Nodule bump height at full strength, scene units (nodules stand out about 2 to 3 units: 0.01). */
export const NODULE_HEIGHT = 0.011;
/** How far a nodule at the liver's rim stands out of its outline at full scarring, scene units (about 4 units of the figure: a scalloped edge, never inward, so the vessels keep their margin). */
export const RIM_HEIGHT = 0.014;
/** Vertices `warm` finds between two looks at the clock: 256 ran 4 to 8 ms past a 3 ms slice, cold. */
const WARM_CHUNK = 32;
/** Corners (3 a face) `rehearseNormals` lays between two looks at the clock. */
const NORMAL_CHUNK = 3 * 1500;

/** How much of a nodule's sideways push a vertex takes: 0 where its normal lies in the figure's plane (the rim), 1 where it faces the viewer (|n.z| from 0.3 to 0.75). */
export function edgeFree(nz: number): number {
  const t = Math.min(1, Math.max(0, (nz - 0.3) / 0.45));
  return t * t * (3 - 2 * t);
}

/** The arrays a layer changes: the shape and its normals, and the two smoothed normals a graft's cut turns. */
const OWN: ReadonlySet<string> = new Set(['position', 'normal', 'hullN', 'shadeN']);
/**
 * The liver mesh one organ layer owns. The baked organs are one set for the whole page, so the page's figure and the split orbit's second figure (twin.ts) were handed the SAME liver geometry,
 * and each layer's LiverShape wrote its own patient's scarring into that one position buffer (and its normals): whichever figure wrote last set the shape of both. A schistosomiasis liver beside a
 * cirrhotic one therefore drew the cirrhotic edge, nodular by outline over a face that had no nodules (cirrhosis 0 gives it no texture). The shape and the normals are the only arrays a layer
 * changes, so they are copied here; the triangles and every other attribute stay shared with the file (one upload each, nothing else is a second copy).
 */
export function ownLiverGeometry(g: BufferGeometry): BufferGeometry {
  const own = new BufferGeometry();
  own.setIndex(g.index);
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name) as Float32BufferAttribute;
    own.setAttribute(name, OWN.has(name) ? new Float32BufferAttribute(Float32Array.from(a.array), a.itemSize) : a);
  }
  own.groups = g.groups.map((x) => ({ ...x }));
  own.drawRange = { ...g.drawRange };
  own.userData = g.userData;
  return own;
}

export class LiverShape {
  private rest: Float32Array;
  private normals: Float32Array;
  private lastC = NaN;
  /** What depends on a vertex's REST place only, never on the scarring (the nodule's height there, the share of it that goes sideways, the rim's scallop): found once, on the first frame that needs it, so a frame of the easing is arithmetic, not a height field per vertex (root cause of the 90 to 690 ms frames of a patient glide: 13.7 k vertices x a noise field, every frame). */
  private nb: Float32Array | null = null; private nbk!: Float32Array; private rk!: Float32Array;
  readonly position: { array: Float32Array; needsUpdate: boolean };
  /** The liver's move with the approved placement (placed-map.ts; identity with the switch off): the plane field and texture are read at this point, and the shape is laid back where the liver is. */
  private readonly map: PlaneMap;
  constructor(position: { array: Float32Array; needsUpdate: boolean }, normals: ArrayLike<number>, map: PlaneMap = { sx: 1, ox: 0, oy: 0 }) {
    this.position = position; this.map = map;
    this.rest = Float32Array.from(position.array);
    this.normals = Float32Array.from(normals);
  }
  private baked = 0;
  /** Whether every vertex has its rest-place numbers (`warm` has run to the end). */
  get warmed(): boolean { return !!this.nb && this.baked >= this.rest.length / 3; }
  /** Finds the rest-place numbers for vertices from where it stopped, for at most `ms` (0: all of them). True when every vertex has them. The organ layer calls it in idle slices after the liver is built, so the first scarred frame finds it done (apply finishes what is left if not). */
  warm(ms = 0): boolean {
    const r = this.rest, n = this.normals, cnt = r.length / 3;
    if (!this.nb) { this.nb = new Float32Array(cnt); this.nbk = new Float32Array(cnt); this.rk = new Float32Array(cnt); }
    const t0 = clock.nowReal();
    while (this.baked < cnt) {
      for (let e = Math.min(cnt, this.baked + WARM_CHUNK); this.baked < e; this.baked++) {
        const v = this.baked, i = v * 3, x2 = xPlane(unmapX(this.map, r[i]!)), y2 = yPlane(unmapY(this.map, r[i + 1]!));
        const h = noduleBumpAt(x2, y2), k = edgeFree(Math.abs(n[i + 2]!)), m = Math.hypot(n[i]!, n[i + 1]!);
        this.nb[v] = h; this.nbk[v] = h * k;
        this.rk[v] = m > 1e-3 ? ((1 - k) * rimDomeAt(x2, y2)) / m : 0;
      }
      if (ms > 0 && clock.nowReal() - t0 >= ms) break;
    }
    return this.baked >= cnt;
  }
  /** One vertex's place for scarring `c`, written into `pos` (the apply loop's body; `rehearse` runs it on scratch). */
  private put(pos: Float32Array, v: number, i: number, c: number, bump: number, rim: number): void {
    const r = this.rest, n = this.normals, m = this.map, nb = this.nb!, nbk = this.nbk, rk = this.rk;
    const f = liverField(xPlane(unmapX(m, r[i]!)), yPlane(unmapY(m, r[i + 1]!)), c);
    let x = mapX(m, x3(f[0]!)), y = mapY(m, y3(f[1]!));
    if (bump > 0) {
      // bumps push along the normal, not sideways at the edge (nbk, edgeFree); the rim stands out the same dome (rk, Mohammad 20 Nov)
      const hk = bump * nbk[v]!, rr = rim * rk[v]!;
      x += n[i]! * (hk + rr); y += n[i + 1]! * (hk + rr);
      pos[i + 2] = r[i + 2]! + n[i + 2]! * bump * nb[v]!;
    } else pos[i + 2] = r[i + 2]!;
    pos[i] = x; pos[i + 1] = y;
  }
  private scratch: Float32Array | null = null; private rehearsed = 0;
  /** Runs `put` for the vertices `warm` has done onto scratch, for about `ms`, so the first scarred `apply` finds its code hot (cold it was 8 ms in one frame). Nothing drawn changes. */
  rehearse(ms: number): void {
    const cnt = this.baked;
    if (!this.nb || this.rehearsed >= cnt) return;
    const pos = (this.scratch ??= new Float32Array(this.rest.length)), nodS = liverSurface(0.5).nod, bump = nodS * NODULE_HEIGHT, rim = RIM_HEIGHT * rimScale() * nodS, t0 = clock.nowReal();
    while (this.rehearsed < cnt) {
      for (let e = Math.min(cnt, this.rehearsed + WARM_CHUNK); this.rehearsed < e; this.rehearsed++) this.put(pos, this.rehearsed, this.rehearsed * 3, 0.5, bump, rim);
      if (clock.nowReal() - t0 >= ms) break;
    }
  }
  private scratchN: Float32Array | null = null; private nrmDone = 0; private nrmFinished = false;
  /** After `rehearse`: the normals' two loops on the same scratch shape, `ms` at a time, so the first scarred frame finds them hot. True once run through. */
  rehearseNormals(idx: Uint16Array | Uint32Array, ms: number): boolean {
    const pos = this.scratch;
    if (this.nrmFinished) return true;
    if (!pos || this.rehearsed < this.baked || this.baked < this.rest.length / 3) return false;
    const nor = (this.scratchN ??= new Float32Array(pos.length)), t0 = clock.nowReal();
    if (this.nrmDone === 0) nor.fill(0);
    while (this.nrmDone < idx.length) {
      const to = Math.min(idx.length, this.nrmDone + NORMAL_CHUNK);
      addFaceNormals(pos, nor, idx, this.nrmDone, to); this.nrmDone = to;
      if (clock.nowReal() - t0 >= ms) return false;
    }
    unitNormals(nor); this.nrmFinished = true;
    return true;
  }
  private lastG = 0; private lastS = 1;
  /** Turns the smoothed normals (`hullN`, `shadeN`) onto the graft's cut, `g` of the way: each from its own rest copy. */
  private readonly smooth: { a: Float32BufferAttribute; rest: Float32Array }[] = [];
  addSmooth(a: Float32BufferAttribute): void { this.smooth.push({ a, rest: Float32Array.from(a.array) }); }
  /** Writes the shape for scarring `c` (0..1), `g` of the way to a graft of size `s`, into the position buffer; false when nothing changed (the caller recomputes normals only on true). */
  apply(c: number, g = 0, s = 1): boolean {
    if (c === this.lastC && g === this.lastG && (s === this.lastS || g === 0)) return false;
    if (g !== this.lastG) for (const n of this.smooth) {
      for (let i = 0; i < this.rest.length; i += 3) graftNormal(n.a.array as Float32Array, n.rest, this.rest, i, g);
      n.a.needsUpdate = true;
    }
    this.lastC = c; this.lastG = g; this.lastS = s;
    const pos = this.position.array, r = this.rest;
    const nodS = liverSurface(c).nod, bump = nodS * NODULE_HEIGHT;
    if (bump > 0) this.warm();
    const rim = bump > 0 ? RIM_HEIGHT * rimScale() * nodS : 0;
    for (let v = 0, i = 0; i < r.length; v++, i += 3) this.put(pos, v, i, c, bump, rim);
    if (g > 0) for (let i = 0; i < r.length; i += 3) graftPoint(pos, i, g, s);
    this.position.needsUpdate = true;
    return true;
  }
}
