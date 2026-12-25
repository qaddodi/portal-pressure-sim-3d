#!/usr/bin/env node
// Bakes the Anatomy's junction skins (src/scene/vessels/skin) into public/anatomy/skins.bin at BUILD time, so the page plans and remeshes nothing at load (about 6 s of CPU for the 14 skins on a laptop, the cava's alone 2 s):
// it fetches this one file (gzip) next to the fonts and the engine, and the scene lays the skins in. The build runs it before the bundler (scripts/build.mjs); a failure only warns, and the page then builds them live as before.
// `--check` builds nothing and says whether the file on disk is the one for the current figure (its digest).
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { gzipBest } from './gz-best.mjs';
import { fileURLToPath } from 'node:url';

import { SKINS_EXTRAS, SKINS_SKIP, bakeSig, isCurrent, writeSig } from './bake-sig.mjs';

process.env.PPS_NO_BAKED = '1';   // (the bake builds live: it must never lay in the file it is about to replace)
// (the approved placement is the one anatomy since the cut-over: its digests name it (skin/baked.ts), so a file the figure's anatomy baked under these names never passes for it)
const out = fileURLToPath(new URL('../public/anatomy/skins.bin', import.meta.url));
const outCircuit = fileURLToPath(new URL('../public/anatomy/circuit-skins.bin', import.meta.url));
// Plan 50: a bake whose inputs are unchanged does nothing (the signature is in <out>.sig). The skins are the figure's vessels and their joins: what the lobule, the sinusoid, the decks and the UI do
// (and every shader) cannot change them; the one file of those folders the skins read is the weld codec's digest.
const sig = bakeSig(fileURLToPath(import.meta.url), SKINS_EXTRAS, SKINS_SKIP);
if (!process.argv.includes('--check') && !process.argv.includes('--force') && isCurrent([out, outCircuit], sig)) { console.log('baked skins: unchanged since the last bake (signature), skipped'); process.exit(0); }
const { Group } = await import('three');
const { CelScene } = await import('../src/scene/scene.ts');
const { setSmoothJoins } = await import('../src/scene/vessels/join-mode.ts');
const { SkinSet } = await import('../src/scene/vessels/skin/skin-set.ts');
const { joinsPhase } = await import('../src/scene/vessels/skin/joins-mode.ts');
const { encodeSkins, decodeSkins } = await import('../src/scene/vessels/skin/baked.ts');
const { samePrint } = await import('../src/scene/fingerprint.ts');
const { CircuitSkinSet } = await import('../src/scene/circuit/skins.ts');
const { bakeReport } = await import('../src/scene/vessels/skin/bake-report.ts');

// the figure as the page first builds it: smooth joins on, every vessel at rest, the default joins mode's phase
setSmoothJoins(true);
const scene = new CelScene({ joins: 'old' });
const body = new Group();
const set = new SkinSet({
  vessel: (id) => scene.vesselObject(id), stateOf: () => undefined,
  make: (mesh) => ({ mesh, object: new Group(), setArm() {}, setArc() {}, setPres() {}, setArmCopy() {}, setTransparent() {}, dispose() {} }),
  add: (o) => body.add(o), remove: (o) => body.remove(o), warn: () => {},
});
const t = Date.now();
set.build(/** @type {1 | 2} */ (joinsPhase('mesh2')));
const baked = set.bake();
// the Circuit's skins (src/scene/circuit/skins.ts): the same script, the map's frame
const circuit = new CircuitSkinSet({
  vessel: (id) => scene.vesselObject(id),
  make: (mesh) => ({ mesh, object: new Group(), setArm() {}, setArc() {}, setPres() {}, setArmCopy() {}, setTransparent() {}, dispose() {} }),
  add: (o) => body.add(o), remove: (o) => body.remove(o), warn: () => {},
});
circuit.build();
const bakedCircuit = circuit.bake();
const current = (file, want) => existsSync(file) && (() => { const b = gunzipSync(readFileSync(file)); const d = decodeSkins(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))?.digest; return !!d && samePrint(d, want); })();
if (process.argv.includes('--check')) {
  const ok = current(out, baked.digest) && current(outCircuit, bakedCircuit.digest);
  console.log(ok ? 'baked skins: current' : 'baked skins: missing or for another figure');
  process.exit(ok ? 0 : 1);
}
mkdirSync(fileURLToPath(new URL('../public/anatomy/', import.meta.url)), { recursive: true });
const gz = await gzipBest(encodeSkins(baked));
writeFileSync(out, gz);
const gzC = await gzipBest(encodeSkins(bakedCircuit));
writeFileSync(outCircuit, gzC);
writeSig([out, outCircuit], sig);
console.log(`baked circuit skins: ${bakedCircuit.skins.length} skins, ${bakedCircuit.lost.length} left as lines, ${(gzC.length / 1048576).toFixed(2)} MB gzip`);
for (const line of [...bakeReport(baked, 'body skins'), ...bakeReport(bakedCircuit, 'circuit skins')]) console.log(line);
console.log(`baked skins: ${baked.skins.length} skins, ${baked.lost.length} left as joins, ${(gz.length / 1048576).toFixed(2)} MB gzip, ${((Date.now() - t) / 1000).toFixed(1)} s`);
process.exit(0);
