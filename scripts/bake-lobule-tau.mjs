#!/usr/bin/env node
// Bakes the Lobule's collagen arrival times (src/scene/lobule/collagen-tau.ts) into public/lobule/collagen-tau.bin at BUILD time (tau-baked.ts), so the plate worker on a phone reads one file
// instead of 20 s and more of CPU (the freeze after load, 1 Dec). About 9 s here. Made from the source every build (its signature is the import graph, scripts/bake-sig.mjs), never checked in.
// The old file is deleted first: a bake that fails leaves none, and the build then gives the page no signature (the worker works the times out itself).
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

import { bakeSig, isCurrent, writeSig } from './bake-sig.mjs';

const out = fileURLToPath(new URL('../public/lobule/collagen-tau.bin', import.meta.url));
const sig = bakeSig(fileURLToPath(import.meta.url));
if (!process.argv.includes('--force') && isCurrent([out], sig)) { console.log('baked collagen times: unchanged since the last bake (signature), skipped'); process.exit(0); }
for (const f of [out, `${out}.sig`]) if (existsSync(f)) rmSync(f);
const { collagenTau, flipRows } = await import('../src/scene/lobule/collagen-tau.ts');
const { buildLobule } = await import('../src/scene/lobule/geometry.ts');
const { PLATE_BOX, PLATE_PX, PLATE_S, plateShape } = await import('../src/scene/lobule/plate.ts');
const { DISC_R } = await import('../src/scene/lobule/widths.ts');
const { encodeTau } = await import('../src/scene/lobule/tau-baked.ts');

const t = Date.now();
// (the plate worker's own inputs, plate-worker.ts: the lobule's shape, the vein's radius the Lobule asks with, the plate's size)
const shape = { ...plateShape(buildLobule()), cells: [] }, cvR = DISC_R.cv;
const tau = flipRows(collagenTau(shape, cvR * PLATE_S, PLATE_PX, PLATE_BOX * PLATE_S), PLATE_PX);
mkdirSync(fileURLToPath(new URL('../public/lobule/', import.meta.url)), { recursive: true });
const gz = gzipSync(encodeTau(tau, PLATE_PX, cvR), { level: 9 });
writeFileSync(out, gz);
writeSig([out], sig);
console.log(`baked collagen times: ${(gz.length / 1048576).toFixed(2)} MB gzip, ${((Date.now() - t) / 1000).toFixed(1)} s`);
process.exit(0);
