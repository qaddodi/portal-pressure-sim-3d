#!/usr/bin/env node
// The baked patients must be READ, not only made (7 Dec 2026: the bake shipped and a worker asked for it at the wrong address, so Decompensated still took 8 to 10 s). After vite, with the
// bake's signature in the build: the worker chunk carries the signature, and the address it works out for itself is a file in dist whose patients are the ones the worker looks for
// (every preset with years of disease, under the engine's own keptKey). Run by the build; stops it, on a branch too. Without a signature (a failed bake) there is nothing to check.
//   node scripts/check-patients-dist.mjs <dist> <signature>
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [dist, sig] = [process.argv[2], process.argv[3]];
if (!dist || !sig) { console.log('patients dist check: no bake signature, nothing to check'); process.exit(0); }
const { bakedPatientsUrl } = await import('../src/engine/baked-url.ts');
const { keptKey } = await import('../src/engine/hales/host/worker-core.js');
const { PRESETS } = await import('../src/engine/hales/portal/scenario.js');
const fail = (why) => { console.error(`patients dist check failed: ${why}`); process.exit(1); };

const workers = readdirSync(join(dist, 'assets')).filter((f) => /^worker-[^.]*\.js$/.test(f));
if (workers.length !== 1) fail(`expected one simulation worker chunk in assets/, found ${workers.length}`);
if (!readFileSync(join(dist, 'assets', workers[0]), 'utf8').includes(sig)) fail(`the worker chunk ${workers[0]} does not carry the bake's signature (VITE_PATIENTS not replaced)`);
const url = new URL(bakedPatientsUrl(`https://site.test/base/assets/${workers[0]}`, sig));
const file = join(dist, url.pathname.replace(/^\/base\//, ''));
if (!existsSync(file)) fail(`the worker asks for ${url.pathname}, and ${file} is not in the build`);
const keys = new Set(JSON.parse(readFileSync(file, 'utf8')).map((p) => p[0]));
for (const p of PRESETS) if (p.days > 0 && !keys.has(keptKey(p.id, undefined, 1))) fail(`${p.id} is not in the baked file under the worker's key`);
console.log(`patients dist check: ok (${keys.size} patients at ${url.pathname.replace(/^\/base\//, '')}, read by ${workers[0]})`);
