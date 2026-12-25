// The organs' second level is a file the page reads after its first picture (organs/meshes.ts fetchOrganLod, boot/warm.ts rung 'organs-lod'), so the boot carries 0.5 MB less.
// A figure that is built before it arrives draws each organ at the level the boot file holds (A-5: the coarse one of those every fit draws coarse) and takes the other the moment it comes, with no
// rebuild. These pin: built first, the layer has no second level; on arrival each organ that has one (and the gut) can wear it; a layer built after arrival has them at once;
// a layer that was disposed is not touched by the arrival.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const { setOrganData, setBakedOrgans, setOrganLod, organLods } = await import('../src/scene/organs/meshes.ts');
const { decodeOrgans } = await import('../src/scene/organs/baked.ts');
const { createShared } = await import('../src/scene/materials/cel.ts');
const { OrganLayer } = await import('../src/scene/organs/layer.ts');
const f = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
setOrganData(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
const read = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/anatomy/${n}`, import.meta.url))); return decodeOrgans(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)!; };
const first = read('organs-baked.bin'), second = read('organs-lod.bin');
const IDS = ['stomach', 'spleen', 'kidney-l', 'heart-ra', 'duodenum', 'bowel', 'colon'], COARSE_FIRST = IDS;   // (every one: the gut joined on his yes, 19 Dec)

test('a figure built before the late file arrives draws each organ at its first level, then takes the other level on arrival', () => {
  setBakedOrgans(first);
  assert.deepEqual(Object.keys(organLods()).sort(), [...COARSE_FIRST].sort(), 'only the boot file\'s coarse levels so far');
  const early = new OrganLayer(createShared()), gone = new OrganLayer(createShared());
  early.build(); gone.build();
  assert.deepEqual(early.detail, Object.fromEntries(COARSE_FIRST.map((id) => [id, 1])), 'the organs every fit draws coarse are built coarse');
  gone.dispose();
  setOrganLod(second.lod, second.fine, second.raw);
  assert.deepEqual(Object.keys(early.detail).sort(), [...IDS].sort(), 'each organ with a second level, and the gut\'s tubes, now has one');
  for (const [id, lv] of Object.entries(early.detail)) assert.equal(lv, COARSE_FIRST.includes(id) ? 1 : 0, `${id} keeps the level it was built at until a frame asks`);
  assert.deepEqual(Object.keys(gone.detail).sort(), [...COARSE_FIRST].sort(), 'a disposed layer is left alone: nothing arrives in it');
  const late = new OrganLayer(createShared());
  late.build();
  assert.deepEqual(Object.keys(late.detail).sort(), [...IDS].sort(), 'a figure built after the arrival has them at once');
});
