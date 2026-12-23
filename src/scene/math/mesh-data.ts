// A mesh as plain typed arrays, the part of three's BufferGeometry the workers use: TubeGeometry, SphereGeometry and mergeGeometries written out.
// (tests/worker-math.test.ts). The page lays one in a real geometry with `toBufferGeometry` (math/to-three.ts).
import { CatmullRomCurve3, Vector3 } from './plain3.ts';

/** What the skins read of a tube, three's geometry or ours: attributes by name, each with its array and its per-vertex reads. */
export interface ReadAttr { array: ArrayLike<number>; count: number; itemSize: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number }
export interface ReadGeometry { getAttribute(name: string): ReadAttr; dispose(): void }

export type Typed = Float32Array | Uint16Array | Uint32Array;

export class Attr {
  array: Typed;
  itemSize: number;
  constructor(array: Typed, itemSize: number) { this.array = array; this.itemSize = itemSize; }
  get count(): number { return this.array.length / this.itemSize; }
  getX(i: number): number { return this.array[i * this.itemSize]!; }
  getY(i: number): number { return this.array[i * this.itemSize + 1]!; }
  getZ(i: number): number { return this.array[i * this.itemSize + 2]!; }
  setX(i: number, x: number): this { this.array[i * this.itemSize] = x; return this; }
  setXYZ(i: number, x: number, y: number, z: number): this { const k = i * this.itemSize; this.array[k] = x; this.array[k + 1] = y; this.array[k + 2] = z; return this; }
}

export class MeshData {
  attributes: Record<string, Attr> = {};
  index: Attr | null = null;
  setAttribute(name: string, a: Attr | ArrayLike<number>, itemSize = 1): this { this.attributes[name] = a instanceof Attr ? a : new Attr(Float32Array.from(a), itemSize); return this; }
  getAttribute(name: string): Attr { return this.attributes[name]!; }
  getIndex(): Attr | null { return this.index; }
  setIndex(list: readonly number[]): this {
    let big = false;
    for (let i = list.length - 1; i >= 0; i--) if (list[i]! >= 65535) { big = true; break; }
    this.index = new Attr(big ? Uint32Array.from(list) : Uint16Array.from(list), 1);
    return this;
  }
  /** Three's `translate`: the position attribute through a translation matrix. */
  translate(tx: number, ty: number, tz: number): this {
    const p = this.attributes.position!;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 / (0 * x + 0 * y + 0 * z + 1);
      p.setXYZ(i, (1 * x + 0 * y + 0 * z + tx) * w, (0 * x + 1 * y + 0 * z + ty) * w, (0 * x + 0 * y + 1 * z + tz) * w);
    }
    // (and, as three does, every normal through the matrix's normal matrix, which for a translation is the identity, then made a unit again)
    const n = this.attributes.normal, v = new Vector3();
    if (n) {
      for (let i = 0; i < n.count; i++) {
        const x = n.getX(i), y = n.getY(i), z = n.getZ(i);
        v.set(1 * x + 0 * y + 0 * z, 0 * x + 1 * y + 0 * z, 0 * x + 0 * y + 1 * z).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
    }
    return this;
  }
  dispose(): void { /* (nothing is held on a GPU) */ }
}

/** Each ring's centre (x, y, z a ring) and tangent as `tubeData` worked them out: a caller that needs them again reads them here, the same numbers. */
export interface TubeRings { centres: Float64Array; tangents: Vector3[] }

/** Three's TubeGeometry on an open path: positions, normals, uvs and the index. */
export function tubeData(path: CatmullRomCurve3, tubularSegments: number, radius: number, radialSegments: number, rings?: TubeRings): MeshData {
  const frames = path.computeFrenetFrames(tubularSegments);
  const rows = tubularSegments + 1, per = radialSegments + 1;
  const vertices = new Float32Array(rows * per * 3), normals = new Float32Array(rows * per * 3), uvs = new Float32Array(rows * per * 2);
  const vertex = new Vector3(), normal = new Vector3();
  let P = new Vector3();
  if (rings) rings.tangents = frames.tangents;
  for (let i = 0; i <= tubularSegments; i++) {
    P = path.getPointAt(i / tubularSegments, P);
    if (rings) { rings.centres[3 * i] = P.x; rings.centres[3 * i + 1] = P.y; rings.centres[3 * i + 2] = P.z; }
    const N = frames.normals[i]!, B = frames.binormals[i]!;
    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments * Math.PI * 2, sin = Math.sin(v), cos = -Math.cos(v);
      normal.x = cos * N.x + sin * B.x; normal.y = cos * N.y + sin * B.y; normal.z = cos * N.z + sin * B.z;
      normal.normalize();
      const k = (i * per + j) * 3;
      normals[k] = normal.x; normals[k + 1] = normal.y; normals[k + 2] = normal.z;
      vertex.x = P.x + radius * normal.x; vertex.y = P.y + radius * normal.y; vertex.z = P.z + radius * normal.z;
      vertices[k] = vertex.x; vertices[k + 1] = vertex.y; vertices[k + 2] = vertex.z;
      uvs[(i * per + j) * 2] = i / tubularSegments; uvs[(i * per + j) * 2 + 1] = j / radialSegments;
    }
  }
  // (the index is written where it stays: the greatest is the last ring's last vertex, which says 16 or 32 bits as `setIndex` would)
  const quads = Math.max(0, tubularSegments) * Math.max(0, radialSegments), wide = quads > 0 && rows * per - 1 >= 65535;
  const indices = wide ? new Uint32Array(quads * 6) : new Uint16Array(quads * 6);
  let q = 0;
  for (let j = 1; j <= tubularSegments; j++) {
    for (let i = 1; i <= radialSegments; i++) {
      const a = per * (j - 1) + (i - 1), b = per * j + (i - 1), c = per * j + i, d = per * (j - 1) + i;
      indices[q] = a; indices[q + 1] = b; indices[q + 2] = d; indices[q + 3] = b; indices[q + 4] = c; indices[q + 5] = d; q += 6;
    }
  }
  const g = new MeshData();
  g.index = new Attr(indices, 1);
  g.setAttribute('position', new Attr(vertices, 3)).setAttribute('normal', new Attr(normals, 3)).setAttribute('uv', new Attr(uvs, 2));
  return g;
}

/** Three's SphereGeometry (the whole sphere): positions, normals, uvs and the index. */
export function sphereData(radius: number, widthSegments: number, heightSegments: number): MeshData {
  widthSegments = Math.max(3, Math.floor(widthSegments)); heightSegments = Math.max(2, Math.floor(heightSegments));
  const thetaLength = Math.PI, phiLength = Math.PI * 2, thetaEnd = Math.min(thetaLength, Math.PI);
  const grid: number[][] = [], indices: number[] = [], vertices: number[] = [], normals: number[] = [], uvs: number[] = [];
  const vertex = new Vector3(), normal = new Vector3();
  let index = 0;
  for (let iy = 0; iy <= heightSegments; iy++) {
    const row: number[] = [], v = iy / heightSegments, theta = 0 + v * thetaLength, y = radius * Math.cos(theta), ringRadius = Math.sqrt(radius * radius - y * y);
    let uOffset = 0;
    if (iy === 0) uOffset = 0.5 / widthSegments;
    else if (iy === heightSegments && thetaEnd === Math.PI) uOffset = -0.5 / widthSegments;
    for (let ix = 0; ix <= widthSegments; ix++) {
      const u = ix / widthSegments, phi = 0 + u * phiLength;
      vertex.x = -ringRadius * Math.cos(phi); vertex.y = y; vertex.z = ringRadius * Math.sin(phi);
      vertices.push(vertex.x, vertex.y, vertex.z);
      normal.copy(vertex).normalize();
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(u + uOffset, 1 - v);
      row.push(index++);
    }
    grid.push(row);
  }
  for (let iy = 0; iy < heightSegments; iy++) {
    for (let ix = 0; ix < widthSegments; ix++) {
      const a = grid[iy]![ix + 1]!, b = grid[iy]![ix]!, c = grid[iy + 1]![ix]!, d = grid[iy + 1]![ix + 1]!;
      if (iy !== 0) indices.push(a, b, d);
      if (iy !== heightSegments - 1) indices.push(b, c, d);
    }
  }
  const g = new MeshData().setIndex(indices);
  g.setAttribute('position', new Attr(Float32Array.from(vertices), 3)).setAttribute('normal', new Attr(Float32Array.from(normals), 3)).setAttribute('uv', new Attr(Float32Array.from(uvs), 2));
  return g;
}

/** Three's mergeGeometries (no groups): the indices run on past the vertices before them, every attribute is the parts' arrays one after another. */
export function mergeData(parts: readonly MeshData[]): MeshData {
  const out = new MeshData();
  let total = 0, indexOffset = 0, at = 0, wide = false;
  for (const g of parts) total += g.index!.array.length;
  const merged = new Uint32Array(total);
  for (const g of parts) {
    const ix = g.index!.array;
    for (let j = 0; j < ix.length; j++) { const v = ix[j]! + indexOffset; merged[at++] = v; if (v >= 65535) wide = true; }
    indexOffset += g.attributes.position!.count;
  }
  // (16 bits when every index fits, as `setIndex` chooses)
  out.index = new Attr(wide ? merged : new Uint16Array(merged), 1);
  for (const name of Object.keys(parts[0]!.attributes)) {
    const first = parts[0]!.attributes[name]!, Ctor = first.array.constructor as new (n: number) => Typed;
    const array = new Ctor(parts.reduce((n, g) => n + g.attributes[name]!.array.length, 0));
    let offset = 0;
    for (const g of parts) { array.set(g.attributes[name]!.array, offset); offset += g.attributes[name]!.array.length; }
    out.setAttribute(name, new Attr(array, first.itemSize));
  }
  return out;
}
