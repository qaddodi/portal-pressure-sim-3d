// Vertex normals for an indexed mesh whose positions move every frame (the scarred liver while the patient's cirrhosis eases): the same numbers as
// three's `BufferGeometry.computeVertexNormals`, bit for bit, read and written straight on the typed arrays. three's version makes a Vector3 call
// for every corner of every triangle (fromBufferAttribute, setXYZ, add: 15 calls a triangle) and was 56 percent of a frame's whole script time while
// the liver eased (node profile, healthy to MASLD CSPH: 5.8 of 10.3 ms a frame, 59 000 triangles), the disease system's 18 to 27 ms frames on an iPhone.
//
// Why it is the same bits: three reads each float as a double, adds the face's cross product to the vertex's stored normal in doubles and stores the
// sum back into the Float32 attribute (so it is rounded to a float after EVERY add), loading the three corners' normals before it stores any of them
// (a triangle that names one vertex twice adds its face once, not twice), then normalizes each vertex as `x * (1 / (sqrt(x*x + y*y + z*z) || 1))`.
// Every one of those steps is here in the same order; a Float32Array store rounds exactly as the attribute's own setXYZ does.
import type { BufferGeometry } from 'three';

/** Whether this geometry's buffers are the plain kind the fast path reads (an index, tightly packed Float32 positions and normals). */
function plain(g: BufferGeometry): boolean {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.index;
  if (!p || !n || !ix || 'isInterleavedBufferAttribute' in p || 'isInterleavedBufferAttribute' in n) return false;
  return !p.normalized && !n.normalized && p.itemSize === 3 && n.itemSize === 3 && p.array instanceof Float32Array && n.array instanceof Float32Array
    && n.count === p.count && (ix.array instanceof Uint16Array || ix.array instanceof Uint32Array);
}

/**
 * The geometry's vertex normals from its positions, as `geometry.computeVertexNormals()` makes them, and the normal attribute marked for upload.
 * Anything the fast path does not read (no index, no normals yet, interleaved or normalized buffers) goes to three's own.
 */
export function computeVertexNormals(g: BufferGeometry): void {
  if (!plain(g)) { g.computeVertexNormals(); return; }
  const na = g.getAttribute('normal'), nor = na.array as Float32Array, idx = g.index!.array as Uint16Array | Uint32Array;
  nor.fill(0);
  addFaceNormals(g.getAttribute('position').array as Float32Array, nor, idx, 0, idx.length);
  unitNormals(nor);
  na.needsUpdate = true;
}

/** The faces `from` to `to` (indices into `idx`) added into each corner's stored normal; a plain function so it gets fast early and can be rehearsed. */
export function addFaceNormals(pos: Float32Array, nor: Float32Array, idx: Uint16Array | Uint32Array, from: number, to: number): void {
  for (let i = from; i < to; i += 3) {
    const a = idx[i]! * 3, b = idx[i + 1]! * 3, c = idx[i + 2]! * 3;
    const bx = pos[b]!, by = pos[b + 1]!, bz = pos[b + 2]!;
    const cx = pos[c]! - bx, cy = pos[c + 1]! - by, cz = pos[c + 2]! - bz;   // (cb = pC - pB)
    const ax = pos[a]! - bx, ay = pos[a + 1]! - by, az = pos[a + 2]! - bz;   // (ab = pA - pB)
    const fx = cy * az - cz * ay, fy = cz * ax - cx * az, fz = cx * ay - cy * ax;   // (cb x ab)
    // (the three corners' stored normals are read before any is written, as three does)
    const nax = nor[a]! + fx, nay = nor[a + 1]! + fy, naz = nor[a + 2]! + fz;
    const nbx = nor[b]! + fx, nby = nor[b + 1]! + fy, nbz = nor[b + 2]! + fz;
    const ncx = nor[c]! + fx, ncy = nor[c + 1]! + fy, ncz = nor[c + 2]! + fz;
    nor[a] = nax; nor[a + 1] = nay; nor[a + 2] = naz;
    nor[b] = nbx; nor[b + 1] = nby; nor[b + 2] = nbz;
    nor[c] = ncx; nor[c + 1] = ncy; nor[c + 2] = ncz;
  }
}

/** Every 3 values of `nor` made a unit vector, as three's normalizeNormals does. */
export function unitNormals(nor: Float32Array): void {
  for (let i = 0, il = nor.length; i < il; i += 3) {
    const x = nor[i]!, y = nor[i + 1]!, z = nor[i + 2]!, s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    nor[i] = x * s; nor[i + 1] = y * s; nor[i + 2] = z * s;
  }
}
