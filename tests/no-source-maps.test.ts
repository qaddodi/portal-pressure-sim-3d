// new-feature: scripts/no-maps.mjs (the published site carries no source map)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findMaps, moveMaps, walk } from '../scripts/no-maps.mjs';

const site = (files: Record<string, string>): string => {
  const d = mkdtempSync(join(tmpdir(), 'nomaps-'));
  for (const [f, text] of Object.entries(files)) { mkdirSync(join(d, f, '..'), { recursive: true }); writeFileSync(join(d, f), text); }
  return d;
};

test('a clean site passes, a map file or a script naming one does not', () => {
  assert.deepEqual(findMaps(site({ 'index.html': '<html>', 'assets/a-1.js': 'x()', 'assets/a-1.css': 'a{}' })), []);
  assert.equal(findMaps(site({ 'assets/a-1.js': 'x()', 'assets/a-1.js.map': '{}' })).length, 1);
  assert.equal(findMaps(site({ 'assets/a-1.js': 'x()\n//# sourceMappingURL=a-1.js.map' })).length, 1);
  assert.equal(findMaps(site({ 'assets/a-1.css': 'a{}\n/*# sourceMappingURL=data:application/json;base64,e30= */' })).length, 1);
});

test('moveMaps takes every map out, keeps its folder in the destination and leaves the rest alone', () => {
  const d = site({ 'index.html': 'x', 'assets/a-1.js': 'x', 'assets/a-1.js.map': '{}', 'assets/deep/b-2.js.map': '{}' });
  const to = mkdtempSync(join(tmpdir(), 'maps-out-'));
  assert.equal(moveMaps(d, to), 2);
  assert.deepEqual(walk(d), ['assets/a-1.js', 'index.html']);
  assert.ok(existsSync(join(to, 'assets/deep/b-2.js.map')));
  assert.deepEqual(findMaps(d), []);
});
