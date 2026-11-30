import test from 'node:test';
import assert from 'node:assert/strict';
import { type Mesh, type Object3D } from 'three';
import { createShared } from '../src/scene/materials/cel.ts';
import { SinusoidView } from '../src/scene/sinusoid/view.ts';
import { Sinusoid3D } from '../src/scene/micro3d/sinusoid3d.ts';
import { GRAIN, WOBBLE, hepatocyteLook, nucleusWobble } from '../src/scene/sinusoid/lens.ts';
import { toOklab } from '../src/scene/lenses/oklab.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';

const L = (c: readonly number[]) => toOklab(c as [number, number, number])[0];
const meshes = (root: Object3D): Mesh[] => { const out: Mesh[] = []; root.traverse((o) => { if ((o as Mesh).isMesh) out.push(o as Mesh); }); return out; };

test('the cytoplasm is the Lobule\'s, mid-lobule: dark on palette A (OKLab L 0.40 to 0.47), a thin deeper line of its own colour', () => {
  const d = hepatocyteLook('dark');
  assert.ok(Math.abs(L(d.cell) - 0.435) < 0.01, `dark cell L ${L(d.cell)}`);
  assert.ok(L(d.line) < L(d.cell) - 0.2, 'the line is deeper than the cell');
  assert.equal(GRAIN.amp, 0.055, 'D: half the Lobule\'s granule strength (0.11)');
});

test('N5: a mauve ball standing off the cell in every look, its nucleolus deeper', () => {
  for (const look of LOOK_IDS) {
    const h = hepatocyteLook(look);
    assert.ok(L(h.nucleus) !== L(h.cell), `${look}: the nucleus stands off the cell`);
    assert.ok(L(h.nucleolus) < L(h.nucleus) - 0.2, `${look}: the nucleolus is much deeper than the nucleus`);
    for (const c of [h.cell, h.line, h.nucleus, h.nucleolus]) for (const v of c) assert.ok(v >= 0 && v <= 1);
  }
});

test('N5: nearly round, a slight wobble that differs from cell to cell and never passes WOBBLE', () => {
  const seen = new Set<string>();
  for (let j = -40; j < 40; j++) for (const sd of [29, 71]) {
    const w = nucleusWobble(j, sd);
    assert.ok(Math.abs(w.rx - 1) <= WOBBLE + 1e-9 && Math.abs(w.ry - 1) <= WOBBLE + 1e-9);
    seen.add(`${w.rx.toFixed(3)}|${w.ry.toFixed(3)}|${w.turn.toFixed(2)}`);
  }
  assert.ok(seen.size > 120, 'each cell has its own');
});

test('only the hepatocytes\' fill, line and nuclei took the look: every other part keeps the palette\'s own tint and ink', () => {
  for (const look of ['light', 'dark'] as const) {
    const shared = createShared();
    const flat = new SinusoidView(shared, { look });
    const s3 = new Sinusoid3D(flat, shared);
    flat.group.add(s3.group); flat.setVisible(true); flat.update(1000); flat.update(1016);
    s3.update(true);
    const H = hepatocyteLook(look);
    const tint = (n: string) => { const m = meshes(s3.group).find((x) => x.name === `sinusoid3d/${n}`); return m ? (m.material as { uniforms?: Record<string, { value: { r: number; g: number; b: number } }> }).uniforms?.tint?.value : undefined; };
    const near = (c: { r: number; g: number; b: number } | undefined, want: readonly number[]) => c && Math.abs(c.r - want[0]!) + Math.abs(c.g - want[1]!) + Math.abs(c.b - want[2]!) < 0.02;
    // (names are the scene's own: the cells and nuclei carry the look; the microvilli are the old cell colour, so they differ from the new cytoplasm)
    const cells = tint('hepatocytes'), nuc = tint('nuclei'), villi = tint('microvilli');
    if (cells) assert.ok(near(cells, H.cell), `${look}: cells`);
    if (nuc) assert.ok(near(nuc, H.nucleus), `${look}: nuclei`);
    const P = (flat as unknown as { pal: { palette(d: boolean): { cCell: number[]; cLymph: number[] } } }).pal.palette(look === 'dark');
    assert.ok(villi, 'microvilli part found');
    assert.ok(near(villi, P.cCell), `${look}: the microvilli keep the palette's cell colour`);
    assert.ok(near(tint('disse'), P.cLymph), `${look}: the space of Disse keeps its colour`);
  }
});

test('the nucleolus stands clear of the nucleus\'s dome where it sits (it was hidden under it) and sits well inside the ball', async () => {
  const { NUCLEOLUS, NUC_DOME, NUC_LIFT, Z, nucleolusZ } = await import('../src/scene/micro3d/sinusoid3d.ts');
  const dome = Z.cell + NUC_LIFT + NUC_DOME * Math.sqrt(1 - NUCLEOLUS.off ** 2);
  assert.ok(nucleolusZ() + NUCLEOLUS.rz > dome + 0.05, 'its top clears the dome');
  assert.ok(nucleolusZ() < dome, 'its centre is on the surface, so it reads as set in it');
  assert.ok(NUCLEOLUS.off + NUCLEOLUS.r < 0.6, 'wholly inside the nucleus, off its middle');
});

test('the bile canaliculus is a cylinder running through the plate, not a dome: a flat top, a round wall down to the cells\' floor, wholly inside its round gap', async () => {
  const { canaliculus, CANAL_R, CANAL_UP, CANAL_HOLE, Z } = await import('../src/scene/micro3d/sinusoid3d.ts');
  const { MeshBuilder } = await import('../src/scene/micro3d/cel3d.ts');
  const b = new MeshBuilder(); canaliculus(b, 10, -4);
  let zmin = Infinity, zmax = -Infinity, rmax = 0, flat = 0, walled = 0;
  for (let i = 0; i < b.count; i++) {
    const x = b.p[3 * i]! - 10, y = b.p[3 * i + 1]! + 4, z = b.p[3 * i + 2]!, nz = b.n[3 * i + 2]!;
    zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); rmax = Math.max(rmax, Math.hypot(x, y));
    if (Math.abs(nz - 1) < 1e-9 && Math.abs(z - (Z.cell + CANAL_UP)) < 1e-9) flat++;
    if (Math.abs(nz) < 1e-9 && Math.hypot(x, y) > CANAL_R - 1e-9) walled++;
  }
  assert.ok(Math.abs(zmax - (Z.cell + CANAL_UP)) < 1e-9 && Math.abs(zmin - Z.cellBot) < 1e-9, 'from a hair over the cells\' tops down to their floor');
  assert.ok(rmax <= CANAL_R + 1e-9 && CANAL_R < CANAL_HOLE, 'wholly inside the round gap');
  assert.ok(flat >= 2 * 25 && walled >= 25, 'a flat top and a vertical wall');
});
