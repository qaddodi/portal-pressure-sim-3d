// Hidden source maps (13 Dec 2026): the build writes a map beside each chunk (vite.config.ts `sourcemap: 'hidden'`), the offline worker does not hold it (pwa.mjs listFiles), and hash-data.mjs, which
// rewrites the data files' names inside a chunk after the bundler wrote the map, moves the map's columns by the same amount, so a tester's stack trace names the place it was thrown from.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodeSegment, encodeSegment, shiftMappings, editsOf, shiftOf } from '../scripts/map-shift.mjs';
import { hashData } from '../scripts/hash-data.mjs';

/** The generated columns of a map's lines, from its `mappings` string. */
const columns = (mappings: string): number[][] => mappings.split(';').map((l) => { let c = 0; return l ? l.split(',').map((s) => (c += decodeSegment(s)[0]!)) : []; });

test('a VLQ segment decodes to its numbers and encodes back (negative, multi-digit and single)', () => {
  for (const nums of [[0], [0, 0, 0, 0], [16, 1, -1, 0, 3], [-5000, 123456, 0, -1, 31, 32, 33]]) assert.deepEqual(decodeSegment(encodeSegment(nums)), nums);
  assert.equal(encodeSegment([0, 0, 16, 1]), 'AAgBC');
  assert.deepEqual(decodeSegment('AAgBC'), [0, 0, 16, 1]);
});

test('shiftMappings moves only the columns after an edit on the same line, and keeps every other field', () => {
  const mappings = [[0, 0, 0, 0], [10, 0, 0, 10], [30, 0, 1, 2]].map(encodeSegment).join(',') + ';' + [[3, 0, 0, 0], [27, 0, 0, 5]].map(encodeSegment).join(',');
  // line 0 has a 17-character name at column 20 that becomes 25 characters: places at or after column 37 move by 8; line 1 is not touched
  const moved = shiftMappings(mappings, (line, col) => (line === 0 && col >= 37 ? 8 : 0));
  assert.deepEqual(columns(moved), [[0, 10, 48], [3, 30]]);
  const fields = (m: string) => m.split(';').flatMap((l) => l.split(',').map((s) => decodeSegment(s).slice(1)));
  assert.deepEqual(fields(moved), fields(mappings));
});

test('editsOf finds every place a name stands, by line and column, and shiftOf counts the edits before a column', () => {
  const text = 'a("anatomy/skins.bin");b()\nc("anatomy/skins.bin","anatomy/skins.bin")';
  const edits = editsOf(text, { 'anatomy/skins.bin': 'assets/skins-12345678.bin' });
  assert.deepEqual(edits.map((e) => [e.line, e.col]), [[0, 3], [1, 3], [1, 23]]);
  const at = shiftOf(edits);
  assert.equal(at(0, 3), 0); assert.equal(at(0, 3 + 17), 8); assert.equal(at(1, 30), 8); assert.equal(at(1, 100), 16);
});

test('hashData moves a chunk\'s map with its text: a place after the renamed data file is where the text now has it', () => {
  const dist = mkdtempSync(join(tmpdir(), 'dist-'));
  mkdirSync(join(dist, 'assets')); mkdirSync(join(dist, 'anatomy'));
  const text = 'f("anatomy/skins.bin");g()';
  writeFileSync(join(dist, 'assets/main-abc.js'), text); writeFileSync(join(dist, 'index.html'), '<html><head><template id="pps-figure-data"></template></head></html>');
  writeFileSync(join(dist, 'anatomy/skins.bin'), 'S');
  const g = text.indexOf('g()');
  const mappings = [[0, 0, 0, 0], [g, 0, 0, 30]].map(encodeSegment).join(',');
  writeFileSync(join(dist, 'assets/main-abc.js.map'), JSON.stringify({ version: 3, sources: ['a.ts'], mappings, names: [] }));
  hashData(dist);
  const now = readFileSync(join(dist, 'assets/main-abc.js'), 'utf8');
  const map = JSON.parse(readFileSync(join(dist, 'assets/main-abc.js.map'), 'utf8'));
  assert.deepEqual(columns(map.mappings), [[0, now.indexOf('g()')]]);
});
