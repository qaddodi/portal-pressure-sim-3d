#!/usr/bin/env node
// Bakes the patients a talk's questions open on and its compare buttons make from nothing (src/ui/charts/baked/starts.ts) into public/baked/starts-<engineKey>-<deck>.json at BUILD time. A question that opens a new patient shows that patient as
// it starts (decks/hp/answer-hold.ts): a preset and its days, with none of the slide's changes. Worked out on the second engine that is 1 to 10 seconds a patient (ten times that on a phone), and the
// figure stayed on the old patient meanwhile; the page now reads it from its talk's file. Fifteen patients cover the 68 such slides of the 40 talks, each made once here (engine core on this thread, what the
// worker runs) and written into the files of the talks that ask for it, a few tens of kB each. A file is current when it names the engine and the same patients; a bake that fails only warns, and the page
// then works the patient out live as before. `--check` builds nothing and says whether every file is current. `--none` only clears the files of another engine (the deploy's: the Bake workflow makes them).
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.env.PPS_NO_BAKED = '1';   // (the bake works live: it must never read the files it is about to replace)
const dir = fileURLToPath(new URL('../public/baked/', import.meta.url));
const { allCopiedDecks, nodeEngine } = await import('../src/ui/charts/baked/make.ts');
const { engineKey } = await import('../src/ui/charts/baked/key.ts');
const { patientsOfDeck } = await import('../src/decks/hp/answer-hold.ts');
const { encodeStarts, startKey, startStep, startsFile } = await import('../src/ui/charts/baked/starts.ts');

const t0 = Date.now();
const wanted = [];
for (const d of await allCopiedDecks()) {
  const need = patientsOfDeck(/** @type {Parameters<typeof patientsOfDeck>[0]} */ (d.slides));
  if (need.length) wanted.push({ id: d.id, need, keys: need.map((n) => startKey(n.preset, n.days)) });
}
const path = (id) => `${dir}${startsFile(id).slice('baked/'.length)}`;
const current = (w) => { try { const j = JSON.parse(readFileSync(path(w.id), 'utf8')); return j.key === engineKey() && JSON.stringify(j.keys) === JSON.stringify(w.keys); } catch { return false; } };
const todo = wanted.filter((w) => !current(w));
if (process.argv.includes('--check')) { console.log(todo.length ? `baked starts: ${todo.length} talk(s) missing or for other patients` : 'baked starts: current'); process.exit(todo.length ? 1 : 0); }
mkdirSync(dir, { recursive: true });
// (files of another engine, or of a talk that no longer asks such a question, are of no use any more)
const keep = new Set(wanted.map((w) => path(w.id)));
for (const f of existsSync(dir) ? readdirSync(dir) : []) if (/^starts-/.test(f) && !keep.has(`${dir}${f}`)) rmSync(`${dir}${f}`);
// (`--none`: the Pages deploy asks for the clean-up above and nothing else; the Bake workflow, .github/workflows/bake.yml, makes the files)
if (process.argv.includes('--none')) { console.log(`baked starts: none made here (the Bake workflow's); ${wanted.length - todo.length} of ${wanted.length} talks' files are current`); process.exit(0); }
if (!todo.length) { console.log(`baked starts: current (${wanted.length} talks), skipped`); process.exit(0); }

const eng = nodeEngine(), made = new Map();
let bytes = 0;
for (const w of todo) {
  const entries = /** @type {Parameters<typeof encodeStarts>[0][number][]} */ ([]);
  for (let i = 0; i < w.need.length; i++) {
    const key = w.keys[i];
    if (!made.has(key)) {
      const r = (await eng.sequence([startStep(w.need[i].preset, w.need[i].days)]))[0];
      if (!r?.snap) throw new Error(`no patient for ${key}`);
      made.set(key, { snap: r.snap, params: r.params, fp: r.fp, trail: r.trail });
    }
    entries.push([key, made.get(key)]);
  }
  const text = JSON.stringify(encodeStarts(entries));
  writeFileSync(path(w.id), text);
  bytes += text.length;
}
eng.dispose();
console.log(`baked starts: ${todo.length} of ${wanted.length} talks, ${made.size} patients made, ${(bytes / 1024).toFixed(0)} kB, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(0);
