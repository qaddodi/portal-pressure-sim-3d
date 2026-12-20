// The Fable review of 30 Nov (items 1, 2, 3, 6, 7, 21): the standing look rules held across every stylesheet, not the one case seen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { TILE } from '../src/ui/charts/tiles.generated.ts';
import { COLS } from '../src/ui/deck/kit/table-marks.js';

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const css = walk('src').filter((p) => p.endsWith('.css'));
const read = (p: string) => readFileSync(p, 'utf8');

test('no stylesheet swaps in one millisecond: Reduce Motion cross-fades (guide section 2)', () => {
  for (const p of css) assert.doesNotMatch(read(p), /transition-duration:\s*1ms/, p);
});

test('a note at the foot fades the credit line by opacity, never by visibility', () => {
  const s = read('src/ui/shell/shell.css');
  const rule = s.split('\n').find((l) => l.startsWith('html.thumb-ui .app .stage-credit[data-note]'))!;
  assert.match(rule, /opacity:\s*0/); assert.doesNotMatch(rule, /visibility/);
});

test('.ib and the one Button and Seg ease the fill, edge and ink a press changes; the Reset mark fades, never display-swaps', () => {
  const s = read('src/ui/styles/app-02-controls.css');
  const block = (css: string, sel: string) => css.match(new RegExp(`^${sel.replace(/[.>]/g, '\\$&')} \\{[^}]*\\}`, 'm'))![0];
  assert.match(block(s, '.ib'), /transition:[^;]*background-color[^;]*color/, '.ib');
  const b = read('src/ui/surface/button.css');
  assert.match(b, /\.ui-b \{[^}]*transition:[^;]*background-color[^;]*color[^;]*border-color/, 'Button');
  assert.match(b, /\.ui-seg > button \{[^}]*transition:[^;]*background-color[^;]*color/, 'Seg');
  assert.doesNotMatch(s, /^\.btn[ .:{[]/m, 'the old .btn is gone from the controls sheet');
  const reset = block(s, '.reset-btn');
  assert.doesNotMatch(reset, /display:\s*none/); assert.match(reset, /opacity:\s*0/); assert.match(reset, /transition:[^;]*opacity/);
  assert.doesNotMatch(s, /\.ctl\.changed \.reset-btn \{ display/);
});

test('the no-WebGL note says it in plain words: no mention of the old app, no link to the retired app', async () => {
  const { NO_WEBGL } = await import('../src/ui/shell/words.ts');
  assert.doesNotMatch(JSON.stringify(NO_WEBGL), /2D|http/);
  assert.doesNotMatch(read('src/ui/shell/NoWebGL.tsx'), /<a /);
  assert.doesNotMatch(read('src/ui/settings/depth-rows.ts'), /as 2D draws/);
});

test('the model HE reading is "HE risk (model)" everywhere, one source, no "/1"', () => {
  assert.equal(TILE.he!.t, 'HE risk (model)'); assert.equal(TILE.he!.n, 'HE risk (model)'); assert.equal(TILE.he!.u, '');
  assert.equal(COLS.he, 'HE risk (model)');
  for (const p of walk('src').filter((q) => /\.(ts|tsx|js)$/.test(q))) assert.doesNotMatch(read(p), /Model HE index/, p);
});
