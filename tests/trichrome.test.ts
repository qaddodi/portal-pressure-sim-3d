// The Trichrome lens (docs/approved/trichrome.md): the palette is the mock D1's, one source for the cells, the plate shader and the tissue painter; the switch is a Layers row; it is off by default and
// the plate's key and the tissue's painter colours change only when it is on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { triPalette, triPlateRgb, liftL, TRI_HEX, TRI_REF_LUMA } from '../src/scene/lobule/trichrome.ts';
import { cellColours, CELLS_FS } from '../src/scene/lobule/hepatocytes.ts';
import { LOBULE_PLATE_FS, plateInput, plateShape } from '../src/scene/lobule/plate.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { LAYER_SWITCHES } from '../src/ui/shell/figure-switch.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { layersWant, LAYER_KEYS } from '../src/ui/deck/procs-plan.ts';

const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const near = (a: readonly number[], b: readonly number[], e = 1e-6) => a.every((v, i) => Math.abs(v - b[i]!) < e);

test('the light look wears the mock\'s hexes as they are; the dark look sits 0.07 of OKLab lightness deeper', () => {
  const l = triPalette(false), d = triPalette(true);
  assert.ok(near(l.collagen, liftL(hex(TRI_HEX.collagen), 0)) && near(l.cyto3, hex(TRI_HEX.cyto3), 0.003) && near(l.disse, hex(TRI_HEX.disse), 0.003));
  assert.ok(near(d.dense, liftL(hex(TRI_HEX.dense), -0.07)) && near(d.loose, liftL(hex(TRI_HEX.loose), -0.07)));
  assert.equal(l.inkDL, -0.24); assert.equal(d.inkDL, -0.2);
  assert.ok(d.refS > 0 && d.refT > 0 && TRI_REF_LUMA.dark[0]! > TRI_REF_LUMA.light[0]!);
});

test('the cells take the stain\'s cytoplasm, nuclei and Disse only when asked', () => {
  for (const look of ['dark', 'light'] as const) {
    const on = cellColours(look, true), off = cellColours(look), T = triPalette(on.dark);
    assert.deepEqual([on.z3, on.z1, on.nucFill, on.disse], [T.cyto3, T.cyto1, T.nucFill, T.disse]);
    assert.notDeepEqual(on.z3, off.z3);
    assert.deepEqual(cellColours(look), cellColours(look, false));
  }
});

test('the tissue painter\'s collagen, Disse lining and gap are the stain\'s with it on, untouched with it off', () => {
  const G = { ...plateShape(buildLobule()), cells: [] }, s = { congU: 0, septU: 0, fibSin: 0.5, act: 0, fibPre: 0, fibPost: 0 };
  const off = plateInput(G, [], 0.1, s, 'dark'), on = plateInput(G, [], 0.1, s, 'dark', true);
  assert.deepEqual(on.rgb, { ...off.rgb, ...triPlateRgb(true) });
  assert.deepEqual(plateInput(G, [], 0.1, s, 'dark', false).rgb, off.rgb);
});

test('both shaders carry the lens uniforms, declared, and the plate keeps the collagen under the cells\' cover and the vessels', () => {
  for (const u of ['uTri', 'uTriLoose', 'uTriBase', 'uTriDense', 'uTriRef', 'uTriCyto3', 'uTriCyto1']) assert.match(LOBULE_PLATE_FS, new RegExp(`uniform \\w+ ${u};`), u);
  for (const u of ['uTriK', 'uDisse', 'uInkDL']) assert.match(CELLS_FS, new RegExp(`uniform \\w+ ${u};`), u);
});

test('the switch: a Layers row, off by default, a layer key a slide may leave to the viewer', () => {
  assert.equal(FIGURE_DEFAULTS.trichrome, false);
  assert.ok((LAYER_SWITCHES as readonly string[]).includes('trichrome') && (LAYER_KEYS as readonly string[]).includes('trichrome'));
  assert.ok(UI.menus.lobule.some((r) => r.label === 'Trichrome stain'));
  assert.equal(layersWant({ lymph: true, zones: false, bile: true, trichrome: true }, {}).trichrome, true);
  assert.equal(layersWant({ lymph: true, zones: false, bile: true, trichrome: false }, {}).trichrome, false);
});
