// The organs' second level is a file the page reads after its first picture (organs/meshes.ts fetchOrganLod, boot/warm.ts rung 'organs-lod'), so the boot carries 0.5 MB less.
// A figure that is built before it arrives draws every organ at level 0 (the way it drew before there was a second level) and takes the coarse level the moment it comes, with no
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
const IDS = ['stomach', 'spleen', 'kidney-l', 'heart-ra', 'duodenum', 'bowel', 'colon'];

test('a figure built before the second level arrives draws level 0, then takes the second level on arrival', () => {
  setBakedOrgans(first);
  assert.deepEqual(Object.keys(organLods()), [], 'no second level yet');
  const early = new OrganLayer(createShared()), gone = new OrganLayer(createShared());
  early.build(); gone.build();
  assert.deepEqual(early.detail, {}, 'no organ has a second level before it arrives');
  gone.dispose();
  setOrganLod(second.lod);
  assert.deepEqual(Object.keys(early.detail).sort(), [...IDS].sort(), 'each organ with a second level, and the gut\'s tubes, now has one');
  assert.ok(Object.values(early.detail).every((v) => v === 0), 'and still wears level 0 until a frame asks');
  assert.deepEqual(gone.detail, {}, 'a disposed layer is left alone');
  const late = new OrganLayer(createShared());
  late.build();
  assert.deepEqual(Object.keys(late.detail).sort(), [...IDS].sort(), 'a figure built after the arrival has them at once');
});
