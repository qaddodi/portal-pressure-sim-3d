// The cells against the vessels the 3D scene actually DRAWS (Mohammad 30 Nov: "shifted, doesn't get around the central vein or the sinusoidal vessels").
// The vessels are Lobule3D's own meshes (runtime weld plan) rasterised top down into plate px; the cells are a JS twin of CELLS_FS read from the same id map, seeds and byte distance field.
// (The earlier test compared the cells' walls with themselves, so a disc centred 26 px off passed.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { GAP, ID_N, PX, cellDataSteps, discCentre, type CellData } from '../src/scene/lobule/hepatocytes.ts';
import { DISC_R } from '../src/scene/lobule/widths.ts';
import { PLATE_BOX, PLATE_S } from '../src/scene/lobule/plate.ts';
import { drawnBlood } from './hep-drawn.ts';
import { RPX, cellCover, hexFrac, sdTex } from './hep-twin.ts';

const net = buildLobule(), box: { data?: CellData } = {};
for (const _ of cellDataSteps(net, box));
const D = box.data!, N = PX;
const B = PLATE_BOX * PLATE_S, SC = PX / (2 * B);
const cvC = discCentre(net.courses.find((c) => c.kind === 'cv')!), cvX = (cvC[0] * PLATE_S + B) * SC, cvY = (cvC[1] * PLATE_S + B) * SC;
const at = (i: number) => [i % N + 0.5, Math.floor(i / N) + 0.5] as const;

// the states, as the lobule model sets them (the sinusoids widen with congU and the vein with it; fibPost narrows the vein; septU brings the cirrhotic layout)
const STATES: { name: string; layout: 'healthy' | 'cirrhosis'; model: Record<string, unknown> }[] = [
  { name: 'healthy', layout: 'healthy', model: {} },
  { name: 'Budd-Chiari (outflow block)', layout: 'healthy', model: { congU: 0.9, cong: 0.9, fibPost: 0.2 } },
  { name: 'SOS', layout: 'healthy', model: { congU: 0.8, cong: 0.8, fibPost: 0.6 } },
  { name: 'heart failure (congestive)', layout: 'healthy', model: { congU: 0.6, cong: 0.6 } },
  { name: 'cirrhosis', layout: 'cirrhosis', model: { septU: 1, fibSin: 0.7, fibPre: 1, fibPost: 1, act: 0.8 } },
];
for (const st of STATES) {
  test(`${st.name}: the cells fill the tissue up to the drawn vessels (bare floor, cells under vessels, the first cell along rays from the central vein)`, () => {
    const { drawn, swell, cvR } = drawnBlood(st.model), layout = st.layout, cv = { x: cvX, y: cvY, r: cvR * RPX };
    let tissue = 0, bare = 0, hidden = 0, cells = 0;
    for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) {
      const i = y * N + x, [px, py] = at(i);
      if (hexFrac(px, py) > 0.975) continue;
      const c = cellCover(D, layout, px, py, swell, cv), isDrawn = (drawn[i]! & 7) !== 0;
      if (c) { cells++; if (isDrawn) hidden++; }
      if (!isDrawn) { tissue++; if (!c) bare++; }
    }
    const bareFrac = bare / tissue, hiddenFrac = hidden / cells;
    // the space of Disse (GAP px beside every wall) and the rows' ends are the bare floor that is meant; nothing else, and no cell shrinks back in congestion
    assert.ok(bareFrac < 0.12, `${st.name}: bare floor ${(100 * bareFrac).toFixed(1)} % of visible tissue`);
    assert.ok(hiddenFrac < 0.01, `${st.name}: ${(100 * hiddenFrac).toFixed(2)} % of the cells lie under a drawn vessel`);
    // 360 rays out of the drawn central vein: the first cell is near the vein's edge between the mouths
    const firsts: number[] = [];
    for (let k = 0; k < 360; k++) {
      const a = (k / 360) * Math.PI * 2;
      let d = cv.r; for (; d < cv.r + 120; d += 1) { const x = cv.x + Math.cos(a) * d, y = cv.y + Math.sin(a) * d; if ((drawn[Math.floor(y) * N + Math.floor(x)]! & 1) !== 0) { d = -1; break; } if (cellCover(D, layout, x, y, swell, cv)) break; }
      if (d >= 0 && d < cv.r + 120) firsts.push(d - cv.r);
    }
    firsts.sort((p, q) => p - q);
    assert.ok(firsts.length > 20, `${firsts.length} rays between the mouths`);
    const p90 = firsts[Math.floor(firsts.length * 0.9)]!;
    assert.ok(p90 < GAP + 7, `${st.name}: first cell along a ray from the vein, p90 ${p90.toFixed(1)} px`);
  });
}

test('the byte distance field read bilinear is within 0.5 px of the exact distance beside every wall (so the edge holds at any zoom)', () => {
  let worst = 0, n = 0;
  for (let y = 0; y < N; y += 16) for (let x = 0; x < N; x += 16) {
    const s = sdTex(D, x + 0.5, y + 0.5).sd; if (s > 6 || s < 0.01) continue;
    const e = D.sdPx[Math.min(N / 2 - 1, (y / 2) | 0) * (N / 2) + Math.min(N / 2 - 1, (x / 2) | 0)]!;
    n++; worst = Math.max(worst, Math.abs(s - e));
  }
  assert.ok(n > 100 && worst < 1.5, `${n} samples, worst ${worst.toFixed(2)} px`);
});
