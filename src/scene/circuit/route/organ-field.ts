// The free space round the organs, for laying a shunt (Mohammad, 11 Dec: "start from a vein and end in a vein without intersecting inside the stomach"): one signed
// distance field per organ on a regular grid (scene units, negative inside), built from the same organ meshes the figure draws. Inside is found by column parity (each
// grid column's crossings with the mesh, counted along z), the distance by an exact 3D distance transform (Felzenszwalb), once outward and once inward.
// Pure: no three.js, no clock. Built in node by scripts/gen-shunt-courses.mjs and by the tests; nothing on a phone builds it.

/** The grid: cell size `h` (scene units), `lo` its lower corner, `n` cells along x, y and z. */
export interface FieldGrid { readonly h: number; readonly lo: readonly [number, number, number]; readonly n: readonly [number, number, number] }
/** One organ's mesh: vertex positions (x, y, z flat) and triangle indices. */
export interface OrganMesh { readonly id: string; readonly pos: ArrayLike<number>; readonly index: ArrayLike<number> }
export interface OrganFields { readonly grid: FieldGrid; readonly fields: Readonly<Record<string, Float32Array>> }

/** The body's grid at cell `h`: it covers every organ a shunt can meet (the spleen at x 0.98, the bowel down to y -1.3, the heart up to y 1.9). */
export function bodyGrid(h: number): FieldGrid {
  const lo = [-0.75, -1.3, -0.45] as const, hi = [1.0, 1.9, 0.45];
  return { h, lo, n: [Math.ceil((hi[0] - lo[0]) / h), Math.ceil((hi[1] - lo[1]) / h), Math.ceil((hi[2] - lo[2]) / h)] };
}

// the squared distance transform along one line (Felzenszwalb and Huttenlocher), in place over `f` into `d`
function edt1(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array): void {
  let k = 0;
  v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  const cut = (q: number, p: number): number => (f[q]! + q * q - (f[p]! + p * p)) / (2 * q - 2 * p);
  for (let q = 1; q < n; q++) {
    let s = cut(q, v[k]!);
    while (s <= z[k]!) { k--; s = cut(q, v[k]!); }
    k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1]! < q) k++;
    d[q] = (q - v[k]!) * (q - v[k]!) + f[v[k]!]!;
  }
}

/** The distance (scene units) from each cell to the nearest seed cell. */
function edt3(seed: Uint8Array, g: FieldGrid): Float32Array {
  const [nx, ny, nz] = g.n, N = nx * ny * nz, d2 = new Float64Array(N);
  for (let i = 0; i < N; i++) d2[i] = seed[i] ? 0 : 1e12;
  const m = Math.max(nx, ny, nz), f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  const at = (i: number, j: number, k: number): number => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) f[i] = d2[at(i, j, k)]!;
    edt1(f, nx, d, v, z);
    for (let i = 0; i < nx; i++) d2[at(i, j, k)] = d[i]!;
  }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) f[j] = d2[at(i, j, k)]!;
    edt1(f, ny, d, v, z);
    for (let j = 0; j < ny; j++) d2[at(i, j, k)] = d[j]!;
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    for (let k = 0; k < nz; k++) f[k] = d2[at(i, j, k)]!;
    edt1(f, nz, d, v, z);
    for (let k = 0; k < nz; k++) d2[at(i, j, k)] = d[k]!;
  }
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) out[i] = Math.sqrt(d2[i]!) * g.h;
  return out;
}

/** The cells inside a closed mesh: every column's crossings with its triangles, sorted along z, and a cell is inside after an odd count of them. The column's centre is
 *  nudged off the grid's lines by a hair, so a column through a mesh edge or vertex meets it once and not twice (a doubled crossing left whole empty stripes inside). */
function insideCells(m: OrganMesh, g: FieldGrid): Uint8Array {
  const [nx, ny, nz] = g.n, [x0, y0, z0] = g.lo, h = g.h, p = m.pos, ix = m.index;
  const inside = new Uint8Array(nx * ny * nz), cols = new Map<number, number[]>();
  for (let t = 0; t + 2 < ix.length; t += 3) {
    const a = ix[t]! * 3, b = ix[t + 1]! * 3, c = ix[t + 2]! * 3;
    const ax = p[a]!, ay = p[a + 1]!, az = p[a + 2]!, bx = p[b]!, by = p[b + 1]!, bz = p[b + 2]!, cx = p[c]!, cy = p[c + 1]!, cz = p[c + 2]!;
    const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(det) < 1e-14) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / h - 0.5)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / h - 0.5));
    const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - y0) / h - 0.5)), j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - y0) / h - 0.5));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = x0 + (i + 0.5) * h + 1e-7, y = y0 + (j + 0.5) * h + 1.3e-7;
      const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / det, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const key = j * nx + i, zz = az + u * (bz - az) + v * (cz - az);
      const list = cols.get(key);
      if (list) list.push(zz); else cols.set(key, [zz]);
    }
  }
  for (const [key, zs] of cols) {
    zs.sort((q, r) => q - r);
    const i = key % nx, j = (key - i) / nx;
    let c = 0;
    for (let k = 0; k < nz; k++) {
      const z = z0 + (k + 0.5) * h;
      while (c < zs.length && zs[c]! < z) c++;
      if (c % 2) inside[(k * ny + j) * nx + i] = 1;
    }
  }
  return inside;
}

/** Every organ's signed distance field on grid `g`. */
export function buildOrganFields(meshes: readonly OrganMesh[], g: FieldGrid): OrganFields {
  const fields: Record<string, Float32Array> = {};
  for (const m of meshes) {
    const inside = insideCells(m, g), outside = new Uint8Array(inside.length);
    for (let i = 0; i < inside.length; i++) outside[i] = inside[i] ? 0 : 1;
    const dOut = edt3(inside, g), dIn = edt3(outside, g), f = new Float32Array(inside.length);
    for (let i = 0; i < f.length; i++) f[i] = inside[i] ? -dIn[i]! + g.h / 2 : dOut[i]! - g.h / 2;
    fields[m.id] = f;
  }
  return { grid: g, fields };
}

/** A field read at a point, trilinear; outside the grid it is far (1). */
export function fieldAt(f: Float32Array, g: FieldGrid, x: number, y: number, z: number): number {
  const [nx, ny, nz] = g.n, h = g.h;
  const fx = (x - g.lo[0]) / h - 0.5, fy = (y - g.lo[1]) / h - 0.5, fz = (z - g.lo[2]) / h - 0.5;
  const i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz);
  if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return 1;
  const u = fx - i, v = fy - j, w = fz - k, at = (a: number, b: number, c: number): number => f[((k + c) * ny + j + b) * nx + i + a]!;
  const lo = (at(0, 0, 0) * (1 - u) + at(1, 0, 0) * u) * (1 - v) + (at(0, 1, 0) * (1 - u) + at(1, 1, 0) * u) * v;
  const hi = (at(0, 0, 1) * (1 - u) + at(1, 0, 1) * u) * (1 - v) + (at(0, 1, 1) * (1 - u) + at(1, 1, 1) * u) * v;
  return lo * (1 - w) + hi * w;
}
