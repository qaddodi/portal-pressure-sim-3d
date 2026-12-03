// Review 3 Dec, item 3: a night on a machine that lacks a tool stops at once with one line each, instead of skipping 97 tests and recording a red night that blames the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { preflight } from '../scripts/nightly-preflight.mjs';

const root = new URL('..', import.meta.url).pathname;

test('this machine has everything the night needs (the WebAssembly glslang really compiles)', async () => {
  assert.deepEqual(await preflight({ root }), []);
});

test('a missing tool stops the night with a plain line for each', async () => {
  const m = await preflight({ root, nodeVersion: '20.1.0', has: { nodeModules: false, git: false, glslang: false } });
  assert.equal(m.length, 4);
  assert.match(m.join('\n'), /node 20\.1\.0 is too old/);
  assert.match(m.join('\n'), /npm ci/);
  assert.match(m.join('\n'), /git is not installed/);
  assert.match(m.join('\n'), /WebAssembly glslang/);
});

test('`nightly-check --preflight` prints one line and exits 0 here, before any check runs', () => {
  const r = spawnSync(process.execPath, ['scripts/nightly-check.mjs', '--preflight'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /preflight: every tool the night needs is here/);
});
