// The hepatocytes, look V1 "Granular zones" (Mohammad 29 Nov 2026, 11:07 PM ET: "let's implement V1; make sure we can revert if needed"; docs/approved/hepatocytes.md).
// Pins what he asked of the mocks: cells never cross a vessel ("borders should end at vessels"), even when congestion widens the sinusoids; plates one to two cells thick in
// health, smaller and more crowded cells in cirrhosis; about a fifth binucleate; and today's tiles one constant away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { GAP, HEPATOCYTE_LOOK, SD_N, cellDataSteps, lobuleWalls, sdAt, seedTable, type CellData } from '../src/scene/lobule/hepatocytes.ts';

const net = buildLobule();
const box: { data?: CellData } = {};
let steps = 0;
for (const _ of cellDataSteps(net, box)) steps++;
const data = box.data!;

test('no cell is drawn inside a vessel or its space of Disse: at every wall the distance field says the cell has ended', () => {
  // (CELLS_FS: alpha is 0 once the membrane distance min(e, sd - GAP) is under -0.3 px; a point just inside the gap must read sd < GAP - 0.3)
  let checked = 0, bad = 0, worst = 0;
  for (const w of lobuleWalls(net)) {
    for (let i = 0; i < w.pts.length; i++) {
      const [x, y] = w.pts[i]!, r = w.rad[i]! + GAP * 0.4;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2, s = sdAt(data.sdPx, x + Math.cos(a) * r, y + Math.sin(a) * r);
        checked++;
        if (s > GAP - 0.3) { bad++; worst = Math.max(worst, s); }
      }
    }
  }
  assert.ok(checked > 20000, `${checked} points checked`);
  assert.equal(bad, 0, `${bad} points inside a vessel's gap read as tissue (worst sd ${worst.toFixed(2)} px)`);
});

test('a congested sinusoid pushes the cells back with its wall: the field carries its radius and its share of the widening', () => {
  // (the shader's sdNow = sd - radius x (whole + share x place's share); a wall sample at its rest radius plus the widening must still read as no tissue)
  let n = 0, bad = 0;
  const whole = 0, share = 1.5;
  for (const w of lobuleWalls(net)) for (let i = 0; i < w.pts.length; i += 3) {
    if (!w.swellR[i]) continue;
    const grow = w.swellR[i]! * (whole + share * w.share[i]!);
    if (grow < 2) continue;
    const [x, y] = w.pts[i]!, r = w.rad[i]! + grow * 0.7;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      const ix = Math.min(SD_N - 1, Math.max(0, Math.round(px / 2 - 0.5))), iy = Math.min(SD_N - 1, Math.max(0, Math.round(py / 2 - 0.5))), t = 4 * (iy * SD_N + ix);
      const sd = data.sd[t]! / 4, gr = data.sd[t + 1]! / 8, sh = data.sd[t + 2]! / 255, now = sd - gr * (whole + share * sh);
      n++; if (now > GAP) bad++;
    }
  }
  assert.ok(n > 500, `${n} points on widened sinusoids`);
  assert.ok(bad / n < 0.01, `${bad} of ${n} points inside a widened sinusoid read as tissue`);
});

test('healthy plates are one to two cells thick; cirrhosis has smaller, more crowded cells; about a fifth of the cells are binucleate', () => {
  const H = data.healthy.seeds.filter((s) => s.area > 0), C = data.cirrhosis.seeds.filter((s) => s.area > 0);
  const med = (a: number[]) => a.sort((p, q) => p - q)[a.length >> 1]!;
  assert.ok(H.length > 150 && H.length < 700, `healthy ${H.length} cells`);
  assert.ok(C.length > H.length * 1.5, `cirrhosis ${C.length} cells against ${H.length}`);
  assert.ok(med(C.map((s) => s.area)) < med(H.map((s) => s.area)) * 0.8, 'cirrhotic cells are smaller');
  // (a cell's in-radius against the plate's half width where it sits: one or two cells across, never three)
  const across = H.map((s) => { let hw = 0; for (let k = -30; k <= 30; k += 5) for (let j = -30; j <= 30; j += 5) hw = Math.max(hw, sdAt(data.sdPx, s.x + k, s.y + j)); return (hw - GAP) / Math.max(1, s.inr); });
  assert.ok(med(across) < 2.6, `median plate half width ${med(across).toFixed(2)} in-radii`);
  const bi = H.filter((s) => s.bi).length / H.length;
  assert.ok(bi > 0.12 && bi < 0.3, `binucleate share ${(bi * 100).toFixed(0)}%`);
  assert.ok(H.every((s) => s.rn === 0 || (s.rn >= 4 && s.rn <= s.inr * 0.5 + 1e-6)), 'every nucleus fits its cell');
});

test('the build is stepped (no one step lays the whole field), and the seed table holds both layouts', () => {
  assert.ok(steps > 150, `${steps} steps`);
  const t = seedTable(data);
  assert.equal(t.length, 5 * 2048 * 4);
  const x0 = (t[0]! * 256 + t[1]!) / 16;
  assert.ok(Math.abs(x0 - data.healthy.seeds[0]!.x) < 0.07, 'the first seed\'s x, 16-bit');
});

test('today\'s tiles are one constant away: HEPATOCYTE_LOOK = \'tiles\' builds no cell plate and leaves the tiles shown', () => {
  assert.equal(HEPATOCYTE_LOOK, 'granular-zones');
  const src = readFileSync(new URL('../src/scene/micro3d/lobule3d.ts', import.meta.url), 'utf8');
  assert.match(src, /if \(this\.disposed \|\| m\.HEPATOCYTE_LOOK !== 'granular-zones'\) return;\n\s+\/\/[^\n]*\n\s+const h = new m\.CellPlate\(/, 'the plate is made only with the switch on');
  assert.match(src, /if \(!h\) return this\.hepState === 1;/, 'no plate, nothing stepped');
  assert.match(src, /if \(h\.opacity >= 1\) \{ this\.cells\.group\.visible = false; this\.nuclei\.group\.visible = false; \}/, 'the tiles hide only under a whole plate');
});

test('in the lobule: the plate loads on first use, builds in steps, fades in, then the tiles hide under it', async () => {
  const { createShared } = await import('../src/scene/materials/cel.ts');
  const { LobuleView } = await import('../src/scene/lobule/view.ts');
  const { Lobule3D } = await import('../src/scene/micro3d/lobule3d.ts');
  const m = {
    zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 9, post: 18 }, oxy: [0.85, 0.85, 0.75], P1: 11, P2: 8, P3: 5, P4: 4, flow: 1, portal: 1, art: 1,
    rev: { pre: false, sin: false, post: false }, lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0, fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0, septU: 0, act: 0,
  } as never;
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.snapModel(m); flat.setVisible(true);
  l3.buildForTest('light');
  let t = 1000;
  flat.update(t); l3.update(true, 0, t, 1, false);
  for (let i = 0; i < 20 && !l3.hep; i++) await new Promise((r) => setImmediate(r));
  assert.ok(l3.hep, 'the module loaded and the plate was made');
  const tiles = l3.partsForTest.find((p) => p.toonMesh.name === 'lobule3d/hepatocytes')!;
  for (let i = 0; i < 3000 && l3.hep!.opacity < 1; i++) { t += 16; flat.update(t); l3.update(true, 0, t, 1, false); }
  assert.ok(l3.hep!.ready && l3.hep!.opacity >= 1, 'built and whole');
  assert.equal(tiles.group.visible, false, 'the tiles are hidden under it');
  assert.ok(l3.hep!.mesh.visible && l3.group.children.includes(l3.hep!.mesh), 'the plate is in the lobule and shown');
});
