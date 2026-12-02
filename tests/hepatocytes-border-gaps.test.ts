// The wandering cell borders must stay whole (Mohammad 1 Dec: "the lines between hepatocytes ... sometimes incomplete"): measured, the shifted
// line of each of the three cells at a corner moved by a different amount and left gaps (+30% separate ink pieces). The shift now fades out
// within 8 px of a corner (CELLS_FS `jn`). This is a node twin of that border term on the real layouts: the ink pieces may not outnumber the straight ones.
import test from 'node:test';
import { shaderText } from './shader-text.ts';
import assert from 'node:assert/strict';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { cellDataSteps, sdAt, GAP, CELLS_FS, borderHalfPx } from '../src/scene/lobule/hepatocytes.ts';
import type { CellData } from '../src/scene/lobule/hepatocytes.ts';

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const aaw = (dd: number, w: number, h: number) => (1 - ss(w - h, w + h, dd)) * Math.min(1, (w + 0.6) / (h + 0.6));
const hs = (x: number, y: number, k: number) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vn = (x: number, y: number, k: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hs(xi, yi, k), b = hs(xi + 1, yi, k), c = hs(xi, yi + 1, k), d = hs(xi + 1, yi + 1, k);
  return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
};
const wobAt = (x: number, y: number) => 1.6 * (vn(x / 20, y / 20, 3) * 2 - 1) + 0.5 * (vn(x / 7, y / 7, 8) * 2 - 1);

test('wandering borders: the shader fades the shift at corners', () => {
  assert.match(shaderText(CELLS_FS), /smoothstep\(0\.0, 8\.0, jn\)/);
});

test('wandering borders stay whole: no more separate ink pieces than the straight ones, both layouts, near and far', () => {
  const box: { data?: CellData } = {}, it = cellDataSteps(buildLobule(), box);
  while (!it.next().done);
  const d = box.data!;
  for (const lay of ['healthy', 'cirrhosis'] as const) {
    const seeds = d[lay].seeds.filter((s) => s.area > 0);
    for (const fw of [0.7, 1.9]) {
      const h = Math.max(0.6, 0.7 * fw), w = borderHalfPx(fw, 2), n = Math.floor(300 / fw);
      const pieces = (wander: boolean): number => {
        const mask = new Uint8Array(n * n);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const x = 800 + i * fw, y = 800 + j * fw;
          if (sdAt(d.sdPx, x, y) < GAP + 1) continue;
          const dd = seeds.map((s, k) => ({ k, d: (x - s.x) ** 2 + (y - s.y) ** 2 - s.w })).sort((a, b) => a.d - b.d).slice(0, 3);
          const A = seeds[dd[0]!.k]!, B = seeds[dd[1]!.k]!, C = seeds[dd[2]!.k]!;
          const e = (dd[1]!.d - dd[0]!.d) / (2 * Math.max(Math.hypot(B.x - A.x, B.y - A.y), 1e-3));
          let ev = e;
          if (wander) {
            const jn = Math.min((dd[2]!.d - dd[0]!.d) / (2 * Math.max(Math.hypot(C.x - A.x, C.y - A.y), 1e-3)), (dd[2]!.d - dd[1]!.d) / (2 * Math.max(Math.hypot(C.x - B.x, C.y - B.y), 1e-3)));
            ev = Math.abs((dd[0]!.k < dd[1]!.k ? e : -e) + wobAt(x, y) * ss(0, 8, jn));
          }
          mask[j * n + i] = aaw(ev, w, h) > 0.5 ? 1 : 0;
        }
        const seen = new Uint8Array(n * n); let count = 0;
        for (let k = 0; k < n * n; k++) {
          if (!mask[k] || seen[k]) continue;
          count++; const st = [k]; seen[k] = 1;
          while (st.length) { const p = st.pop()!, px = p % n, py = (p / n) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= n || qy >= n) continue; const q = qy * n + qx; if (mask[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
        }
        return count;
      };
      const straight = pieces(false), wander = pieces(true);
      assert.ok(wander <= straight + 1, `${lay} fw ${fw}: ${wander} ink pieces wandering against ${straight} straight`);
    }
  }
});
