#!/usr/bin/env node
// Bakes every deck's chart data (Plan 33) into public/baked/charts-<engineKey>-<deck>.json at BUILD time: the deck's states (fingerprints, parameters, trails), every curve and course, the all-patients series,
// the ladders and the summary tables' own rows, worked out in node with the engine core and the page's own data functions (src/ui/charts/baked/make.ts). A chart then draws its first frame from the file
// (a talk fetches its one file when it opens), never from an empty frame waiting on a sweep in the worker. The key is the pinned engine; the deck's signature is its words: a file for other numbers is never read.
// Decks are worked out on several threads; a deck whose file is current (same key and signature) is left alone. A failure only warns: the page then works the charts out live as before.
// `--check` builds nothing and says whether every deck's file is current. `--only a,b` bakes just those decks; `--shard i/n` bakes the i-th of n balanced shares of the stale ones.
// `--none` bakes nothing: it clears the files of other engines, names what is missing in LEFT_FILE and ends in a moment. The Pages deploy builds with it (PPS_BAKES_ELSEWHERE, scripts/build.mjs): the
// bake is the Bake workflow's (.github/workflows/bake.yml), which a newer push cannot cancel, and the deploy takes its files from the cache (13 Dec: five deploys in a row were cancelled by the pushes
// behind them, each one before its first deck was whole, so the preview stood on 05980cbe with 40 of 49 decks' charts worked out live).
// `--budget <s>`: stop handing out decks after that many seconds (a branch preview's build, scripts/build.mjs BAKE_BUDGET_S). An engine re-pin re-bakes all 40 decks, about 7 minutes on 4
// threads and 8.5 on the deploy's runner, whose whole job has 10 (pages.yml): the deploy ran out of time on 6 Dec (99ee7a1b). A deck is written whole when it is done, so what is baked is kept
// (the cache saves it even on a cancel) and the rest is left for the next build; the script writes LEFT_FILE so the workflow starts that build. Decks are pulled from one queue, longest first.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

process.env.PPS_NO_BAKED = '1';   // (the bake works live: it must never read the files it is about to replace)
const dir = fileURLToPath(new URL('../public/baked/', import.meta.url));
const { allCopiedDecks, encodeDeck } = await import('../src/ui/charts/baked/make.ts');
// (one file a talk: a screen that cuts a slide once more reads it through its own slides, baked/store.ts forScreen; review 16 Dec, lane 23)
const allDecks = allCopiedDecks;
const keyOf = (d) => d.id;
const { deckSig, engineKey } = await import('../src/ui/charts/baked/key.ts');
const { notesKey } = await import('../src/ui/charts/baked/notes.ts');
const file = (id) => `${dir}charts-${engineKey()}-${id}.json`;
const nfile = (id) => `${dir}notes-${notesKey()}-${id}.json`;   // (what only the printed notes read: a file of its own, fetched when Print notes is pressed)

// (named for the workflow, pages.yml 'Bake the rest in the next build')
const LEFT_FILE = fileURLToPath(new URL('../public/baked/LEFT', import.meta.url));

if (!isMainThread) {
  // (one engine and one history engine for the thread's whole life; the decks come one at a time from the main thread's queue)
  const { bakeDeck, nodeEngine } = await import('../src/ui/charts/baked/make.ts');
  const { historyEngine } = await import('../src/ui/charts/baked/notes-make.ts');
  const byId = new Map((await allDecks()).map((d) => [keyOf(d), d]));
  const eng = nodeEngine(), hist = historyEngine();
  const healthy = (await eng.sequence([{ preset: 'healthy' }]))[0]?.fp ?? null;
  const port = /** @type {import('node:worker_threads').MessagePort} */ (parentPort);
  port.on('message', async (id) => {
    if (id === null) { eng.dispose(); hist.dispose(); process.exit(0); }
    const t = Date.now(), d = /** @type {NonNullable<ReturnType<typeof byId.get>>} */ (byId.get(id));
    const b = await bakeDeck(d, eng, healthy, { hist, on: (n) => writeFileSync(nfile(d.id), JSON.stringify(n)) });
    const text = encodeDeck(b);
    writeFileSync(file(keyOf(d)), text);
    port.postMessage({ id, ms: Date.now() - t, bytes: text.length, gz: gzipSync(text, { level: 9 }).length });
  });
  port.postMessage(null);   // (ready)
}

if (isMainThread) {
  const t0 = Date.now();
  const decks = await allDecks();
  const fresh = (f, d, key) => { try { const j = JSON.parse(readFileSync(f, 'utf8')); return j.key === key && j.sig === deckSig(d); } catch { return false; } };
  const current = (d) => fresh(file(keyOf(d)), d, engineKey()) && fresh(nfile(d.id), d, notesKey());
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
  const todo = decks.filter((d) => (!only || only.includes(d.id)) && !current(d)).map(keyOf);
  if (process.argv.includes('--check')) { console.log(todo.length ? `baked charts: ${todo.length} deck(s) missing or for other numbers` : 'baked charts: current'); process.exit(todo.length ? 1 : 0); }
  mkdirSync(dir, { recursive: true });
  // (files of another engine key are of no use any more)
  for (const f of existsSync(dir) ? readdirSync(dir) : []) if ((/^charts-/.test(f) && !f.startsWith(`charts-${engineKey()}-`)) || (/^notes-/.test(f) && !f.startsWith(`notes-${notesKey()}-`))) rmSync(`${dir}${f}`);
  const none = process.argv.includes('--none');
  const n = Math.max(1, Math.min(todo.length, cpus().length, 4));
  // (one queue, the longest first: a thread takes the next deck when it is free, so the threads end together; a deck's time follows its slide count)
  const weight = new Map(decks.map((d) => [keyOf(d), d.slides.length]));
  const queue = todo.sort((a, b) => /** @type {number} */ (weight.get(b)) - /** @type {number} */ (weight.get(a)));
  // `--shard i/n`: this machine's share of the stale decks (the Bake workflow runs n of them at once); every shard sees the same list, so the shares are the same on all of them
  const shard = process.argv.includes('--shard') ? process.argv[process.argv.indexOf('--shard') + 1].split('/').map(Number) : null;
  if (shard) {
    const load = Array(shard[1]).fill(0), mine = [];
    for (const id of [...queue]) { const k = load.indexOf(Math.min(...load)); load[k] += weight.get(id); if (k === shard[0]) mine.push(id); }
    queue.splice(0, queue.length, ...mine);
  }
  const budgetAt = process.argv.includes('--budget') ? Number(process.argv[process.argv.indexOf('--budget') + 1]) : NaN;
  const deadline = Number.isFinite(budgetAt) && budgetAt > 0 ? t0 + budgetAt * 1000 : Infinity;
  const all = {};
  // (`--none`: no thread starts, so nothing is baked and the whole queue is what is left)
  await Promise.all(Array.from({ length: none ? 0 : Math.min(n, queue.length) }, () => /** @type {Promise<void>} */ (new Promise((ok, no) => {
    const w = new Worker(fileURLToPath(import.meta.url), { execArgv: process.execArgv, env: process.env });
    // (every thread bakes at least its first deck, whatever the clock says, so every build makes progress)
    let first = true;
    const next = () => { const id = first || Date.now() < deadline ? queue.shift() : undefined; first = false; w.postMessage(id ?? null); };
    w.on('message', (m) => { if (m) all[m.id] = m; next(); });
    w.once('error', no);
    w.once('exit', (c) => (c ? no(new Error(`bake thread exited ${c}`)) : ok()));
  }))));
  const ids = Object.keys(all);
  const sum = (k) => ids.reduce((s, id) => s + all[id][k], 0);
  // (the slowest decks by name, so a bake that grows says where: the deploy's whole build has 10 minutes, pages.yml)
  if (ids.length) console.log(`slowest: ${ids.sort((a, b) => all[b].ms - all[a].ms).slice(0, 8).map((id) => `${id} ${(all[id].ms / 1000).toFixed(1)} s`).join(', ')}`);
  console.log(none ? `baked charts: none baked here (the Bake workflow's); ${decks.length - queue.length} of ${decks.length} decks' files are current` : `baked charts: ${ids.length} of ${decks.length} decks (the rest current), ${(sum('bytes') / 1048576).toFixed(2)} MB, ${(sum('gz') / 1048576).toFixed(2)} MB gzip (largest ${(Math.max(0, ...ids.map((id) => all[id].gz)) / 1024).toFixed(0)} kB), ${n} thread(s), ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  // (what the budget left: named in LEFT_FILE for the workflow, which starts the next build to bake them; none left, no file)
  if (queue.length) { writeFileSync(LEFT_FILE, `${queue.join('\n')}\n`); console.log(`baked charts: ${queue.length} deck(s) left for the next build (${none ? 'baked by the Bake workflow, not here' : `budget ${budgetAt} s`}): ${queue.join(', ')}`); }
  else rmSync(LEFT_FILE, { force: true });
  process.exit(0);
}
