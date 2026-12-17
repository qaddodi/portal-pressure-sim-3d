// 16 Dec 2026: two checkouts of the app that each baked their own data drew the same patient differently, and the question was whether the bakes themselves are the source. They are not: the organs bake
// (scripts/bake-organs.mjs: the rim, the welds, the smoothed normals) is pure arithmetic on organs.bin, so two bakes in one process, and a bake and the file the build wrote, are the same bytes. This pins it
// (what the bake writes: encodeOrgans of prepareOrgans, gzip left out: its bytes follow the zlib build, not the bake).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const f = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
const { setOrganData, ORGAN_MESHES } = await import('../src/scene/organs/meshes.ts');
const { caudateGeometry } = await import('../src/scene/organs/caudate.ts');
const { prepareOrgans } = await import('../src/scene/organs/prepare.ts');
const { RAW_IDS, encodeOrgans } = await import('../src/scene/organs/baked.ts');
setOrganData(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);

const bake = (): string => {
  const made = prepareOrgans({ ...ORGAN_MESHES, caudate: caudateGeometry });
  const raw = encodeOrgans(made, 'identical-test', RAW_IDS.map((id) => [id, ORGAN_MESHES[id]()]));
  return createHash('sha256').update(new Uint8Array(raw as ArrayBuffer)).digest('hex');
};

test('two organ bakes in one process are byte-identical', () => {
  const a = bake(), b = bake();
  assert.equal(a, b, 'the same inputs bake the same organs, every time');
});
