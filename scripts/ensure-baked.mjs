#!/usr/bin/env node
// `npm test` runs this first (pretest): when the baked skin files are missing, bake them once (about 35 s), so every `new CelScene()` in the tests lays them in instead of remeshing (baked.ts reads them under node).
// A file older than the skin code is baked again (a git checkout stamps every file alike, so a fresh clone with files present is also rebaked once). Set PPS_NO_BAKED=1 to test the live path.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// (the finished organs: about 3 s; the digest names their inputs, so a file for other code or data is baked again)
if (spawnSync(process.execPath, [fileURLToPath(new URL('./bake-organs.mjs', import.meta.url)), '--check'], { stdio: 'ignore' }).status !== 0) spawnSync(process.execPath, [fileURLToPath(new URL('./bake-organs.mjs', import.meta.url))], { stdio: 'inherit' });
// (every deck's chart data, Plan 33: only the decks whose file is missing or for other numbers are worked out again; a first run is minutes on a few threads)
// PPS_BAKE_DECKS (the snapshot runner, scripts/snapshot.mjs): only the talks a run opens, comma-separated; empty bakes no talk's charts. A talk with no file works its charts out live, as the page
// always could. All 40 talks were baked to take 8 slides of 3 (12 Dec: about 8 minutes on a fresh 4-core container before the browser opened).
const decksOnly = process.env.PPS_BAKE_DECKS;
const chartArgs = decksOnly === undefined ? [] : ['--only', decksOnly];
const charts = fileURLToPath(new URL('./bake-charts.mjs', import.meta.url));
if (decksOnly !== '' && spawnSync(process.execPath, [charts, '--check', ...chartArgs], { stdio: 'ignore' }).status !== 0) spawnSync(process.execPath, [charts, ...chartArgs], { stdio: 'inherit' });
// (the Lobule's weld plan and its collagen arrival times, about 10 s each the first time and 0 s after: each skips itself when its signature is unchanged.
// Without them six tests skip and the full run by hand turns red on skips (4 Dec, full-run a54e433b); the build bakes them for the deploy, and npm test / the full run by hand need them too.)
for (const b of ['bake-welds.mjs', 'bake-patients.mjs']) spawnSync(process.execPath, [fileURLToPath(new URL(`./${b}`, import.meta.url))], { stdio: 'inherit' });
// (the Anatomy's skins and the Circuit's)
const files = ['skins.bin', 'circuit-skins.bin'].map((n) => fileURLToPath(new URL(`../public/anatomy/${n}`, import.meta.url)));
// (the digest only covers what the tubes are made FROM, not the mesher: a file older than the skin code or the circuit's skins was made by other code, so it is baked again)
const srcDir = fileURLToPath(new URL('../src/scene/vessels/skin/', import.meta.url)), circuitSkins = fileURLToPath(new URL('../src/scene/circuit/skins.ts', import.meta.url));
const newest = Math.max(statSync(circuitSkins).mtimeMs, ...readdirSync(srcDir).filter((f) => f.endsWith('.ts')).map((f) => statSync(srcDir + f).mtimeMs));
if (files.every(existsSync) && files.every((f) => statSync(f).mtimeMs >= newest)) process.exit(0);
console.log('baked skins missing or older than the skin code: baking once so the tests do not remesh every scene');
const r = spawnSync(process.execPath, [fileURLToPath(new URL('./bake-skins.mjs', import.meta.url))], { stdio: 'inherit' });
if (r.status !== 0) console.warn('warning: bake failed; the tests will build skins live (slow)');
process.exit(0);
