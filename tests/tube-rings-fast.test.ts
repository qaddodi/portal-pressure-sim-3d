// writeRings writes straight into the attributes' arrays (10 Dec: a TIPS catheter's making spent 30 ms in four attribute calls a vertex, and every live tube pays them every frame).
// It must write what the attribute calls wrote, to the bit: here the old loop, kept as the reference, against writeRings on random rings, round and oval, with every uv form.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BufferAttribute, Vector3 } from 'three';
import { allocTube, makeRings, ringSides, writeRings, type Ring } from '../src/scene/devices/tube-rings.ts';

function reference(g: ReturnType<typeof allocTube>, rings: readonly Ring[], u0: number, u1: number, us?: ArrayLike<number>): void {
  const radial = g.userData.radial as number, n1 = new Vector3(), n2 = new Vector3(), d = new Vector3(), tt = new Vector3();
  const pos = g.getAttribute('position') as BufferAttribute, nor = g.getAttribute('normal') as BufferAttribute, tan = g.getAttribute('tang') as BufferAttribute, uv = g.getAttribute('uv') as BufferAttribute;
  const n = rings.length;
  for (let i = 0; i < n; i++) {
    const ring = rings[i]!;
    ringSides(ring.t, n1, n2); tt.copy(ring.t).normalize();
    const a = rings[Math.max(0, i - 1)]!, b = rings[Math.min(n - 1, i + 1)]!;
    const ds = a.c.distanceTo(ring.c) + ring.c.distanceTo(b.c) || 1, slope = (b.r - a.r) / ds;
    for (let j = 0; j <= radial; j++) {
      const th = (j / radial) * Math.PI * 2, ct = Math.cos(th), st = Math.sin(th), k = i * (radial + 1) + j;
      d.set(n1.x * ct + n2.x * st, n1.y * ct + n2.y * st, n1.z * ct + n2.z * st);
      if (ring.rd === undefined) {
        pos.setXYZ(k, ring.c.x + d.x * ring.r, ring.c.y + d.y * ring.r, ring.c.z + d.z * ring.r);
        nor.setXYZ(k, d.x - tt.x * slope, d.y - tt.y * slope, d.z - tt.z * slope);
      } else {
        const rd = Math.max(ring.rd, 1e-9), wa = ct * ring.r, wb = st * rd, ka = ct / Math.max(ring.r, 1e-9), kb = st / rd;
        pos.setXYZ(k, ring.c.x + n1.x * wa + n2.x * wb, ring.c.y + n1.y * wa + n2.y * wb, ring.c.z + n1.z * wa + n2.z * wb);
        const qx = n1.x * ka + n2.x * kb, qy = n1.y * ka + n2.y * kb, qz = n1.z * ka + n2.z * kb, ql = Math.hypot(qx, qy, qz) || 1;
        nor.setXYZ(k, qx / ql - tt.x * slope, qy / ql - tt.y * slope, qz / ql - tt.z * slope);
      }
      const l = Math.hypot(nor.getX(k), nor.getY(k), nor.getZ(k)) || 1;
      nor.setXYZ(k, nor.getX(k) / l, nor.getY(k) / l, nor.getZ(k) / l);
      tan.setXYZ(k, tt.x, tt.y, tt.z);
      uv.setXY(k, us ? us[i]! : ring.u ?? u0 + (u1 - u0) * (i / (n - 1)), j / radial);
    }
  }
}

let seed = 3;
const rnd = (): number => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

test('writeRings writes what the attribute calls wrote, to the bit', () => {
  for (let t = 0; t < 300; t++) {
    const n = 2 + Math.floor(rnd() * 40), radial = [6, 8, 12, 16, 24][t % 5]!, rings = makeRings(n);
    rings.forEach((q) => {
      q.c.set(rnd() - 0.5, rnd() - 0.5, rnd() * 0.2); q.t.set(rnd() - 0.5, rnd() - 0.5, t % 7 === 0 ? 0 : rnd() - 0.5); q.r = rnd() * 0.02;
      if (t % 3 === 0) q.rd = rnd() * 0.02;
      if (t % 4 === 1) q.u = rnd();
    });
    const us = t % 5 === 2 ? Array.from({ length: n }, () => rnd()) : undefined, u0 = rnd(), u1 = rnd();
    const A = allocTube(n, radial), B = allocTube(n, radial);
    reference(A, rings, u0, u1, us); writeRings(B, rings, radial, u0, u1, us);
    for (const name of ['position', 'normal', 'tang', 'uv']) {
      assert.deepEqual(B.getAttribute(name).array, A.getAttribute(name).array, `${name}, case ${t}`);
    }
  }
});
