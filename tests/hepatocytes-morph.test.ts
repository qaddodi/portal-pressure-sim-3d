// Mohammad 1 Dec: going from normal hepatocytes to cirrhosis (and MASLD, SOS, PSVD, schistosomiasis: every state that matures the septa) is a TRANSFORM of the cells,
// not a fade with both layouts on screen. Pins: the shader draws one layout a pixel; the morph's keyframes are real single diagrams; the ends are the two layouts exactly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELLS_FS, ID_N, MORPH_FRAMES, PX, cellDataSteps, morphSeeds, seedTable, writeMorph, type CellData } from '../src/scene/lobule/hepatocytes.ts';
import { hexFrac } from './hep-twin.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { createShared } from '../src/scene/materials/cel.ts';

const box: { data?: CellData } = {};
for (const _ of cellDataSteps(new LobuleView(createShared()).net, box)) { /* build */ }
const D = box.data! as CellData & { morph: NonNullable<CellData['morph']> };

test('the shader draws ONE layout a pixel: no sum of two layouts weighted by the state, no cellAt of layout 0 and 1 together', () => {
  const m = CELLS_FS.slice(CELLS_FS.indexOf('void main()'));
  assert.equal((m.match(/cellAt\(/g) ?? []).length, 1, 'one cellAt call in main');
  assert.ok(!/cellAt\([^)]*\)\s*\*\s*\(?\s*(1\.0\s*-\s*)?uMixL/.test(m), 'no cell sample weighted by uMixL');
  assert.ok(!/c \+= cellAt/.test(m), 'no accumulation of cell samples');
  assert.match(m, /cellAt\(P, uMixL < 0\.0005 \? 0\.0 : uMixL > 0\.9995 \? 1\.0 : 2\.0/);
});

test('every cirrhotic cell has a twin on the healthy side: matched one to one, the rest are zero-area buds of a healthy cell', () => {
  const { from, bud } = D.morph, nH = D.healthy.seeds.length;
  assert.equal(from.length, D.cirrhosis.seeds.length);
  assert.equal(bud.filter((b) => !b).length, nH, 'each healthy cell continues as exactly one');
  const used = new Set(from.filter((_, j) => !bud[j]));
  assert.equal(used.size, nH);
  assert.ok(bud.every((b, j) => !b || (from[j]!.rn === 0 && from[j]!.w < -400)), 'a bud starts with no area and no nucleus');
});

test('the ends of the morph are the two layouts exactly', () => {
  const t0 = morphSeeds(D, 0), t1 = morphSeeds(D, 1);
  t1.forEach((s, j) => { const c = D.cirrhosis.seeds[j]!; assert.ok(Math.abs(s.x - c.x) < 1e-9 && Math.abs(s.w - c.w) < 1e-9 && Math.abs(s.rn - c.rn) < 1e-9); assert.equal(s.sep, c.bi ? 1 : 0); });
  t0.forEach((s, j) => { if (D.morph.bud[j]) return; const h = D.morph.from[j]!; assert.ok(Math.abs(s.x - h.x) < 1e-9 && Math.abs(s.y - h.y) < 1e-9 && Math.abs(s.w - h.w) < 1e-9); });
});

test('each keyframe is a single power diagram: the first id of every texel is its nearest seed, and the cells move smoothly from one frame to the next', () => {
  let prevOwner: Int32Array | null = null;
  for (let k = 0; k < MORPH_FRAMES; k++) {
    const t = k / MORPH_FRAMES, S = morphSeeds(D, t), ids = D.morph.frames[k]!, owner = new Int32Array(ID_N * ID_N).fill(-1);
    let bad = 0, n = 0;
    for (let id = 0; id < ID_N * ID_N; id += 7) {   // (every 7th texel)
      const i0 = ids[4 * id]! + (ids[4 * id + 1]! & 3) * 256; if (i0 > 1022) continue;
      const x = (id % ID_N + 0.5) * 4, y = (Math.floor(id / ID_N) + 0.5) * 4;
      let b = -1, bd = 1e18; S.forEach((s, j) => { const d = (x - s.x) ** 2 + (y - s.y) ** 2 - s.w; if (d < bd) { bd = d; b = j; } });
      if (Math.hypot(x - S[b]!.x, y - S[b]!.y) > 90) continue;   // (outside the lobule's hexagon the 128 px search window ends, as it always did)
      n++; if (b !== i0) bad++;
    }
    assert.ok(n > 5000 && bad === 0, `frame ${k}: ${bad} of ${n} texels whose first id is not the nearest seed`);
    for (let id = 0; id < ID_N * ID_N; id++) owner[id] = ids[4 * id]! + (ids[4 * id + 1]! & 3) * 256;
    if (prevOwner) { let same = 0, tot = 0; for (let id = 0; id < ID_N * ID_N; id += 5) { if (owner[id]! > 1022 || prevOwner[id]! > 1022) continue; tot++; if (owner[id] === prevOwner[id]) same++; } assert.ok(same / tot > 0.55, `frame ${k} keeps ${(100 * same / tot).toFixed(0)}% of the previous frame's owners`); }
    prevOwner = owner;
  }
});

test('no frame leaves a hole or doubles a cell: the same tissue texels hold a cell in every keyframe and in both layouts', () => {
  const has = (ids: Uint8Array, id: number) => ids[4 * id]! + (ids[4 * id + 1]! & 3) * 256 <= 1022;
  for (let id = 0; id < ID_N * ID_N; id += 3) {
    const x = (id % ID_N + 0.5) * 4, y = (Math.floor(id / ID_N) + 0.5) * 4, h = has(D.healthy.ids, id);
    if (hexFrac(x, y) > 0.97) continue;   // (inside the hexagon only: outside it no cell is shown)
    for (let k = 0; k <= MORPH_FRAMES; k++) assert.equal(has(D.morph.frames[k]!, id), h, `texel ${id} frame ${k}`);
  }
});

test('the morph lays into the seed table block the shader reads, and a half-way state is neither layout', () => {
  const t = seedTable(D); writeMorph(t, D, 0.5);
  const row = 2048 + 10, o = row * 5 * 4, x = (t[o]! * 256 + t[o + 1]!) / 16, a = D.morph.from[10]!, c = D.cirrhosis.seeds[10]!;
  assert.ok(Math.abs(x - (a.x + c.x) / 2) < 0.1, `${x} vs ${(a.x + c.x) / 2}`);
  assert.ok(PX === 2048);
});

// Mohammad's standing rule: every change of shape is smooth, never a snap. The shader reads the two keyframes either side of the state (six candidates), so the diagram is exact between them.
// This twin does the same on the real maps and moves the state in steps of a slider notch (1/200): no cell edge moves by more than a fraction of a pixel, and where the nearest cell changes the point is at an edge.
const ids3 = (m: Uint8Array, id: number) => { const o = 4 * id; return [m[o]! + (m[o + 1]! & 3) * 256, (m[o + 1]! >> 2) + (m[o + 2]! & 15) * 64, (m[o + 2]! >> 4) + m[o + 3]! * 16]; };
function edgeAt(t: number, id: number): { who: number; e: number } {
  const x = (id % ID_N + 0.5) * 4, y = (Math.floor(id / ID_N) + 0.5) * 4, q = Math.min(MORPH_FRAMES - 1e-9, t * MORPH_FRAMES), fa = Math.floor(q);
  const S = morphSeeds(D, t), c = new Set([...ids3(D.morph.frames[fa]!, id), ...ids3(D.morph.frames[fa + 1]!, id)].filter((v) => v <= 1022));
  let best = 1e18, next = 1e18, b = -1, n = -1;
  for (const j of c) { const s = S[j]!, d = (x - s.x) ** 2 + (y - s.y) ** 2 - s.w; if (d < best) { next = best; n = b; best = d; b = j; } else if (d < next) { next = d; n = j; } }
  const e = n < 0 ? 99 : (next - best) / (2 * Math.max(Math.hypot(S[n]!.x - S[b]!.x, S[n]!.y - S[b]!.y), 1e-3));
  return { who: b, e };
}
test('smooth: stepping the state by a slider notch moves 99.9% of cell edges by under 1.5 px (the fastest, a cell being born, under 6; a snap would be tens), and the nearest cell only changes at an edge', () => {
  const pts: number[] = [];
  for (let id = 0; id < ID_N * ID_N; id += 29) { const x = (id % ID_N + 0.5) * 4, y = (Math.floor(id / ID_N) + 0.5) * 4; if (hexFrac(x, y) < 0.9 && D.morph.frames[0]![4 * id]! + (D.morph.frames[0]![4 * id + 1]! & 3) * 256 <= 1022) pts.push(id); }
  assert.ok(pts.length > 1500, `${pts.length} points`);
  let worst = 0, worstAt = '';
  const all: number[] = [];
  for (const id of pts) {
    let prev = edgeAt(0, id);
    for (let k = 1; k <= 200; k++) {
      const t = k / 200, cur = edgeAt(t, id);
      if (cur.who === prev.who) { const dv = Math.abs(Math.min(cur.e, 6) - Math.min(prev.e, 6)); all.push(dv); if (dv > worst) { worst = dv; worstAt = `texel ${id} t ${t}`; } }
      else assert.ok(prev.e < 2.5 && cur.e < 2.5, `texel ${id} t ${t}: the nearest cell changed away from an edge (${prev.e.toFixed(2)}, ${cur.e.toFixed(2)})`);
      prev = cur;
    }
  }
  all.sort((a, b) => a - b);
  const p999 = all[Math.floor(all.length * 0.999)]!;
  console.log('edge move per notch: p99.9', p999.toFixed(2), 'worst', worst.toFixed(2), worstAt);
  // (only edges the ink can show count, within 6 px; a new cell is born from nothing beside its parent, so its first edge may run a pixel or two a notch; everywhere else an edge moves a fraction of a pixel)
  assert.ok(p999 < 1.5, `99.9% of edge moves: ${p999.toFixed(2)} px`);
  assert.ok(worst < 6, `an edge moved ${worst.toFixed(2)} px in one notch at ${worstAt}`);
});
