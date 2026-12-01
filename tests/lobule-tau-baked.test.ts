// The collagen's arrival times are baked when the site is built (scripts/bake-lobule-tau.mjs, tau-baked.ts), so the plate worker on a phone reads one file instead of working them out
// (20 s and more: the freeze after load, 1 Dec). The file is made from the source every build and must be byte for byte what the worker would work out itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const { encodeTau, decodeTau } = await import('../src/scene/lobule/tau-baked.ts');

test('the file\'s bytes give back the texels, and a file for another size or vein is refused', () => {
  const n = 8, rgba = new Uint8Array(4 * n * n);
  for (let k = 0; k < n * n; k++) { rgba[4 * k] = k % 251; rgba[4 * k + 1] = (k * 7) % 255; rgba[4 * k + 2] = (k * 13) % 256; rgba[4 * k + 3] = 255; }
  const b = encodeTau(rgba, n, 0.07), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  assert.deepEqual(decodeTau(buf, n, 0.07), rgba);
  assert.equal(decodeTau(buf, n, 0.08), null, 'another vein');
  assert.equal(decodeTau(buf, 16, 0.07), null, 'another size');
});

test('the build bakes the times beside the other bakes and hands the page the signature', () => {
  const build = readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8');
  assert.match(build, /'bake-lobule-tau\.mjs'/);
  assert.match(build, /VITE_LOBULE_TAU: tauSig/);
});

const baked = new URL('../public/lobule/collagen-tau.bin', import.meta.url);
test('the baked file is what the worker would work out (same inputs, same bytes)', { skip: !existsSync(baked) && 'no baked file (npm run build or node scripts/bake-lobule-tau.mjs)' }, async () => {
  const { collagenTau, flipRows } = await import('../src/scene/lobule/collagen-tau.ts');
  const { buildLobule } = await import('../src/scene/lobule/geometry.ts');
  const { PLATE_BOX, PLATE_PX, PLATE_S, plateShape } = await import('../src/scene/lobule/plate.ts');
  const { DISC_R } = await import('../src/scene/lobule/widths.ts');
  const raw = gunzipSync(readFileSync(baked)), got = decodeTau(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer, PLATE_PX, DISC_R.cv);
  assert.ok(got, 'a file for this plate and this vein');
  const shape = { ...plateShape(buildLobule()), cells: [] };
  const want = flipRows(collagenTau(shape, DISC_R.cv * PLATE_S, PLATE_PX, PLATE_BOX * PLATE_S), PLATE_PX);
  assert.ok(Buffer.from(got).equals(Buffer.from(want)), 'byte for byte');
});
