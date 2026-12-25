#!/usr/bin/env node
// One command for every family: re-records where this app's engine departs from the recorded numbers (see tests/engine-departures.ts). Run it when the engine pin moves (npm run sync:engine)
// and a parity test (tests/decks-hp-numbers, decks-rw-numbers, decks-ag, tiles, advanced) fails on a small shift; then read the printed tokens and the diff before committing.
// A big shift is not a recording job: tests/engine-departures.test.ts bounds every departure, and one over the bound is a model change to look at, not to record.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const pin = () => JSON.parse(readFileSync(here('../src/engine/PINNED.json'), 'utf8')).engine.commit;
const pinned = pin();
// Wait for every independent writer even on error, so none races a retry or stamps a partial run.
const scripts = ['gen-ag-numbers-3d.mjs', 'gen-hp-numbers-3d.mjs', 'gen-rw-numbers-3d.mjs', 'gen-advanced-numbers-3d.mjs'];
const results = await Promise.allSettled(scripts.map(async (s) => {
  const child = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', here(s)], { stdio: 'inherit' });
  const [code, signal] = await once(child, 'close');
  if (code !== 0) throw new Error(`${s} failed (${signal ?? code})`);
}));
const failed = results.filter((r) => r.status === 'rejected');
if (failed.length) throw new AggregateError(failed.map((r) => r.reason), 'Could not record all engine departures');
if (pin() !== pinned) throw new Error('The engine pin changed during generation. Rerun npm run repin.');

// Stamp the engine pin the departures were recorded at: tests/engine-departures.test.ts fails when the pin moves and this was not run, so a model change never lands with stale parity records.
writeFileSync(here('../tests/fixtures/departures-pin.json'), `${JSON.stringify({ note: 'Written by scripts/gen-engine-departures.mjs: the engine commit the *-3d.json departure records were taken from.', engine: pinned }, null, 2)}\n`);
console.log(`departures recorded at engine ${pinned.slice(0, 8)}`);
