// new-feature: scripts/gz-best.mjs (the baked geometry is gzipped by Zopfli: smaller, and read by the same gunzip)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync, gzipSync } from 'node:zlib';
import { gzipBest } from '../scripts/gz-best.mjs';

test('gzipBest unzips to the same bytes with a stock gunzip and is never larger than zlib level 9', async () => {
  const bytes = new Uint8Array(40000);
  let s = 12345;
  for (let i = 0; i < bytes.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; bytes[i] = i % 7 === 0 ? s >> 16 & 255 : (i >> 3) & 63; }
  const z = await gzipBest(bytes, 5);
  assert.deepEqual(new Uint8Array(gunzipSync(z)), bytes);
  assert.ok(z.length <= gzipSync(bytes, { level: 9 }).length, 'no larger than the zlib answer');
});
