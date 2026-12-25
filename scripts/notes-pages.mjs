#!/usr/bin/env node
// Photographs printed Lecture-notes pages of chosen talks, with real figures, and prints the path of every picture (for a person or another AI to look at).
//   npm run notes-pages -- --talks <ids|all|random:N> --pages <all|first|last|middle|1,3,5-7|random:N> --device <letter> --out <dir>
//   npm run notes-pages -- --list                       the talk ids
// --talks      ids separated by commas or spaces, `all`, or `random:N` (N talks drawn at random).
// --pages      per talk: `all`, `first`, `last`, `middle`, numbers and ranges (`1,3,5-7`), `random:N` (N pages), or a mix (`first,last,random:2`). Default `all`.
// --random-pages N   instead of --pages: N pages drawn at random across the chosen talks (a talk may get none).
// --device     letter (US Letter, the notes' one sheet). Default letter.
// --out        a folder (default notes-pages-out/ next to the repo, outside git). Gets pdf/<talk>-<device>.pdf (the whole talk, a real print: Chromium's PDF of the notes as Print notes lays them),
//              pages/<talk>-<device>-NN.jpg (the chosen pages cut from that PDF at 200 dpi), contact-<device>[-k].jpg, pages.json, notes-pages.md.
// --seed S     makes `random:` repeatable (the run prints the seed it used). --fresh redraws the figures (otherwise a talk drawn already on this exact code is reused). --figure-s S one figure's time limit.
// Needs nothing but a checkout: it runs `npm ci` when node_modules is missing, restores and bakes the chart data (bake-cache, ensure-baked, bake-charts) when it is missing or stale, installs
// the headless browser when it is missing, and draws the figures with the app itself (scripts/notes-proof/capture.mjs, SwiftShader). It works on one talk at a time (more workers at once make the
// figure frame miss its hello). It never prints a stand-in: a talk whose figures were not all drawn, or whose charts printed their waiting words, FAILS with the reason and no page of it is written;
// the command exits 1 when any talk failed.
// A first talk takes 3-8 minutes (the figures); the same talk on the same code again, seconds. The faults checker is scripts/notes-proof.mjs (this command only photographs).
import { createHash } from 'node:crypto';
import { execSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer as netServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const USAGE = 'usage: npm run notes-pages -- --talks <ids|all|random:N> --pages <all|first|last|middle|1,3,5-7|random:N> --device <letter> --out <dir>\n'
  + '       npm run notes-pages -- --list';

// ---------- arguments (pure: tests/notes-pages.test.ts) ----------

/** A seeded random in [0, 1) (mulberry32), so `--seed` repeats a draw. */
export function rng(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** `n` distinct picks from `list`, in the list's order. */
export function sample(list, n, rand) {
  const idx = list.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, Math.max(0, Math.min(n, list.length))).sort((a, b) => a - b).map((i) => list[i]);
}
/** Which talks: `all`, `random:N`, or ids (commas or spaces). Throws on an id that is not a talk. */
export function chooseTalks(spec, all, rand) {
  const words = String(spec ?? '').split(/[\s,]+/).filter(Boolean);
  if (!words.length) throw new Error('--talks needs talk ids, `all` or `random:N` (npm run notes-pages -- --list prints the ids)');
  const out = [];
  for (const w of words) {
    const r = /^random:(\d+)$/.exec(w);
    if (w === 'all') out.push(...all);
    else if (r) out.push(...sample(all, Number(r[1]), rand));
    else if (all.includes(w)) out.push(w);
    else throw new Error(`no talk "${w}" (npm run notes-pages -- --list prints the ids)`);
  }
  return [...new Set(out)];
}
/** Which sheets of a talk with `total` sheets (1-based, ascending, only ones that exist). `spec` as --pages; a token that matches nothing throws. */
export function choosePages(spec, total, rand) {
  const got = new Set();
  for (const w of String(spec ?? 'all').split(/[\s,]+/).filter(Boolean)) {
    let m;
    if (w === 'all') for (let i = 1; i <= total; i++) got.add(i);
    else if (w === 'first') got.add(1);
    else if (w === 'last') got.add(total);
    else if (w === 'middle') got.add(Math.ceil(total / 2));
    else if ((m = /^random:(\d+)$/.exec(w))) for (const i of sample(Array.from({ length: total }, (_, k) => k + 1), Number(m[1]), rand)) got.add(i);
    else if ((m = /^(\d+)-(\d+)$/.exec(w))) for (let i = Number(m[1]); i <= Math.min(Number(m[2]), total); i++) got.add(i);
    else if (/^\d+$/.test(w)) { if (Number(w) >= 1 && Number(w) <= total) got.add(Number(w)); }
    else throw new Error(`--pages "${w}" is not all, first, last, middle, a number, a range (5-7) or random:N`);
  }
  return [...got].sort((a, b) => a - b);
}
/** The devices: letter, iphone, both (or a comma list). */
export function chooseDevices(spec) {
  const w = String(spec ?? 'letter').split(/[\s,]+/).filter(Boolean);
  const out = w.includes('both') ? ['letter'] : w;
  const bad = out.filter((d) => d !== 'letter');
  if (bad.length || !out.length) throw new Error(`--device is letter (got "${spec}")`);
  return [...new Set(out)];
}
/** @typedef {Partial<Record<'help' | 'list' | 'fresh', boolean>>} Flags */
/** @typedef {Partial<Record<'talks' | 'seed' | 'port' | 'device' | 'pages' | 'out' | 'random-pages' | 'figure-s', string>>} Values */

/** @typedef {{ _: string[] } & Flags & Values} Args */

/** `--random-pages N` across talks: how many pages each talk gets (N draws over the talks; a talk may get 0). */
export function spreadRandomPages(n, talks, rand) {
  const per = Object.fromEntries(talks.map((t) => [t, 0]));
  for (let i = 0; i < n && talks.length; i++) per[talks[Math.floor(rand() * talks.length)]]++;
  return per;
}
export function parseArgs(argv) {
  /** @type {Args} */
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2), nxt = argv[i + 1];
    if (['list', 'fresh', 'help', 'pdf', 'with-pdf'].includes(k)) o[k] = true;
    else if (nxt === undefined || nxt.startsWith('--')) throw new Error(`--${k} needs a value\n${USAGE}`);
    else { o[k] = nxt; i++; }
  }
  // (talk ids written after --talks without quotes: `--talks a b c`)
  if (o.talks && o._.length) { o.talks = `${o.talks} ${o._.join(' ')}`; o._ = []; }
  return o;
}

// ---------- the run ----------

const t0 = Date.now();
const say = (m) => console.log(`[${String(Math.round((Date.now() - t0) / 1000)).padStart(5)} s] ${m}`);
const sh = (cmd, args, env = {}) => spawnSync(cmd, args, { cwd: REPO, stdio: 'inherit', env: { ...process.env, ...env } }).status === 0;
const freePort = () => new Promise((ok, no) => { const s = netServer(); s.on('error', no); s.listen(0, '127.0.0.1', () => { const p = /** @type {import('node:net').AddressInfo} */ (s.address()).port;
  s.close(() => ok(p)); }); });

/** Everything the figures and charts need, made when missing or stale. */
async function prepare(talks, { listOnly }) {
  if (!existsSync(`${REPO}/node_modules/vite`) || !existsSync(`${REPO}/node_modules/playwright`)) {
    say('node_modules is missing: npm ci');
    if (!sh('npm', ['ci', '--no-audit', '--no-fund'])) throw new Error('npm ci failed');
  }
  if (listOnly) return;
  // (the headless browser the figures are drawn in)
  const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright');
  if (!existsSync(chromium.executablePath())) {
    say('headless Chromium is missing: npx playwright install chromium');
    if (!sh('npx', ['playwright', 'install', '--with-deps', 'chromium']) && !sh('npx', ['playwright', 'install', 'chromium'])) throw new Error('could not install Chromium');
  }
  say('bake: restoring the shared chart cache when there is one');
  sh(process.execPath, ['scripts/bake-cache.mjs', 'restore']);
  // (skins, welds, patients, organs: each skips itself when current; no chart of a talk here, those follow for the talks asked)
  say('bake: skins, welds, patients, organs (each skips itself when current)');
  if (!sh(process.execPath, ['scripts/ensure-baked.mjs'], { PPS_BAKE_DECKS: '' })) throw new Error('scripts/ensure-baked.mjs failed');
  const only = talks.join(',');
  const stale = spawnSync(process.execPath, ['scripts/bake-charts.mjs', '--check', '--only', only], { cwd: REPO, stdio: 'ignore' }).status !== 0;
  if (stale) {
    say(`bake: charts of ${talks.length} talk(s) are stale or missing: baking them (about 30 to 100 s a talk)`);
    if (!sh(process.execPath, ['scripts/bake-charts.mjs', '--only', only])) throw new Error('scripts/bake-charts.mjs failed');
  } else say('bake: charts current');
}

/** A key for the code the figures were drawn from: the commit, plus the working tree's changes when there are any. */
function codeKey() {
  const git = (a) => { try { return execSync(`git ${a}`, { cwd: REPO, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return ''; } };
  const head = git('rev-parse --short HEAD').trim() || 'nogit', dirty = git('status --porcelain --untracked-files=no').trim() ? createHash('sha1').update(git('diff HEAD')).digest('hex').slice(0, 8) : '';
  return { head, key: dirty ? `${head}-${dirty}` : head };
}

/** Page `n` of a PDF as a 200 dpi JPEG: poppler's pdftoppm, else mutool, else ghostscript (poppler is installed here when it can be: apt on Linux as root, brew on a Mac). */
function rasterize(pdf, n, file) {
  const base = file.replace(/\.jpg$/, '');
  const has = (c) => spawnSync('sh', ['-c', `command -v ${c}`]).status === 0;
  if (!has('pdftoppm') && !has('mutool') && !has('gs')) {
    say('no PDF rasterizer found: installing poppler');
    if (has('apt-get')) spawnSync('sh', ['-c', 'apt-get install -y poppler-utils || (apt-get update && apt-get install -y poppler-utils)'], { stdio: 'inherit' });
    else if (has('brew')) spawnSync('brew', ['install', 'poppler'], { stdio: 'inherit' });
  }
  let ok = false;
  if (has('pdftoppm')) { ok = spawnSync('pdftoppm', ['-jpeg', '-jpegopt', 'quality=88', '-r', '200', '-f', String(n), '-l', String(n), '-singlefile', pdf, base]).status === 0; }
  else if (has('mutool')) ok = spawnSync('mutool', ['draw', '-r', '200', '-o', file, pdf, String(n)]).status === 0;
  else if (has('gs')) ok = spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=jpeg', '-dJPEGQ=88', '-r200', `-dFirstPage=${n}`, `-dLastPage=${n}`, `-sOutputFile=${file}`, pdf]).status === 0;
  else throw new Error('no PDF rasterizer: install poppler (apt-get install poppler-utils, or brew install poppler)');
  if (!ok || !existsSync(file)) throw new Error(`could not cut page ${n} from ${pdf}`);
  return file;
}

/** A contact sheet: the pages of one device, labelled, 4 across. */
async function contactSheets(items, dir, device, chromium) {
  const per = 12, files = [];
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  try {
    for (let k = 0; k * per < items.length; k++) {
      const part = items.slice(k * per, (k + 1) * per), cols = Math.min(4, part.length), w = 360;
      const cells = part.map((it) => `<figure><img src="data:image/jpeg;base64,${readFileSync(it.file).toString('base64')}"><figcaption>${it.talk} · page ${it.n} of ${it.of}</figcaption></figure>`).join('');
      const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:14px;background:#e9e9ec;font:12px/1.3 system-ui,sans-serif;width:${cols * (w + 14) + 14}px;box-sizing:border-box}`
        + `main{display:grid;grid-template-columns:repeat(${cols},${w}px);gap:14px;align-items:start}figure{margin:0}img{width:${w}px;display:block;box-shadow:0 1px 4px #0004;background:#fff}figcaption{padding-top:4px;color:#222}</style><main>${cells}</main>`;
      const page = await browser.newPage({ viewport: { width: cols * (w + 14) + 14, height: 800 }, deviceScaleFactor: 1 });
      await page.setContent(html);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete));
      const file = `${dir}contact-${device}${items.length > per ? `-${k + 1}` : ''}.jpg`;
      await page.screenshot({ path: file, type: 'jpeg', quality: 85, fullPage: true });
      files.push(file);
      await page.close();
    }
  } finally { await browser.close(); }
  return files;
}

/** @typedef {{ talk: string, n: number, of: number, file: string, pdf: string }} Item */
/** @typedef {Record<'talks' | 'failed' | 'pdfs', Record<string, any>> & { commit: string, seed: string, command: string, contact?: Record<string, string[]> }} Manifest */

async function main() {
  const o = parseArgs(process.argv.slice(2));
  if (o.help) { console.log(USAGE); return 0; }
  if (!o.list && !o.talks) { console.error(USAGE); return 2; }
  const seed = o.seed ?? String(Math.floor(Math.random() * 1e9)), rand = rng(Number(seed) || [...String(seed)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7));
  await prepare([], { listOnly: true });
  const { startServer } = await import('./notes-proof/server.mjs');
  const port = o.port ? Number(o.port) : await freePort();
  let talks = [];
  let srv = await startServer({ port, figureMs: 0 });
  const all = (await srv.server.ssrLoadModule(`${REPO}/src/decks/registry.ts`)).deckOrder();
  if (o.list) { console.log(all.join('\n')); await srv.close(); return 0; }
  await srv.close();
  const devices = chooseDevices(o.device), pageSpec = o.pages ?? 'all';
  talks = chooseTalks(o.talks, all, rand);
  const perTalk = o['random-pages'] ? spreadRandomPages(Number(o['random-pages']), talks, rand) : null;
  const out = (o.out ? resolve(o.out) : resolve(REPO, '..', 'notes-pages-out')).replace(/\/?$/, '/');
  mkdirSync(`${out}pages`, { recursive: true });
  say(`talks (${talks.length}): ${talks.join(', ')}; pages ${perTalk ? `${o['random-pages']} random across the talks` : pageSpec}; devices ${devices.join(', ')}; seed ${seed}`);
  await prepare(talks, { listOnly: false });

  const { captureTalk } = await import('./notes-proof/capture.mjs');
  const { renderTalk } = await import('./notes-proof/render.mjs');
  const { key, head } = codeKey();
  const cacheDir = `${tmpdir()}/notes-pages-cache/${key}/`;
  mkdirSync(cacheDir, { recursive: true });
  const figureS = Number(o['figure-s'] ?? 120);
  srv = await startServer({ port, figureMs: figureS * 1000 });
  /** @type {Manifest} */
  const manifest = { commit: key, seed, command: `npm run notes-pages -- ${process.argv.slice(2).join(' ')}`, talks: {}, failed: {}, pdfs: {} };
  const items = /** @type {Record<string, Item[]>} */ (Object.fromEntries(devices.map((d) => [d, []])));
  try {
    for (const id of talks) {
      try {
        let figs, drew = 'drawn now';
        const cached = `${cacheDir}${id}.json`;
        if (!o.fresh && existsSync(cached)) { figs = JSON.parse(readFileSync(cached, 'utf8')); drew = `reused (drawn earlier on code ${key})`; say(`${id}: figures ${drew}`); }
        else {
          say(`${id}: drawing the figures (a few minutes)`);
          const c = await captureTalk({ base: srv.base, id, tries: 3, say: (m) => say(`${id}: ${m}`) });
          // (never a stand-in: a talk missing any figure is not printed at all)
          if (c.misses.length) throw new Error(`${c.misses.length} of ${c.blocks.length} figures were not drawn (${c.misses.slice(0, 6).join(', ')}${c.misses.length > 6 ? ', …' : ''}); the machine is too busy or too slow: run this talk alone, or raise --figure-s`);
          figs = c.shots;
          writeFileSync(cached, JSON.stringify(figs));
        }
        if (perTalk && !perTalk[id]) { say(`${id}: no page drawn for it by the random draw`); manifest.talks[id] = { figures: drew, pages: {} }; continue; }
        // (the one device pass picks pages per device from its own page count: iPhone sheets are smaller, so a talk has more of them)
        const res = await renderTalk({ base: srv.base, id, figs, out, say, only: devices, light: true });
        manifest.talks[id] = { figures: drew, pages: {} };
        for (const d of devices) {
          const r = res[d];
          if (!r || r.error) throw new Error(`${d}: ${r?.error ?? 'no result'}`);
          const waiting = r.sheets.flatMap((s, i) => (s.pending?.length ? [i + 1] : []));
          if (waiting.length) throw new Error(`${d}: charts on page(s) ${waiting.join(', ')} printed their waiting words (the chart data is not baked for this talk): run again, or \`node scripts/bake-charts.mjs --only ${id}\``);
          // (the pages asked for, cut from the PDF at 200 dpi: the pictures are the file's own pages)
          const want = perTalk ? sample(Array.from({ length: r.total }, (_, k) => k + 1), perTalk[id], rand) : choosePages(pageSpec, r.total, rand);
          if (!want.length) throw new Error(`${d}: --pages "${pageSpec}" names no page of this talk (it has ${r.total})`);
          const files = want.map((n) => rasterize(r.pdf, n, `${out}pages/${id}-${d}-${String(n).padStart(2, '0')}.jpg`));
          manifest.talks[id].pages[d] = { of: r.total, pdf: r.pdf, files };
          manifest.pdfs[`${id}-${d}`] = r.pdf;
          want.forEach((n, i) => items[d].push({ talk: id, n, of: r.total, file: files[i], pdf: r.pdf }));
        }
      } catch (e) {
        manifest.failed[id] = String(/** @type {Error} */ (e)?.message ?? e);
        say(`${id}: FAILED, nothing printed for it: ${manifest.failed[id]}`);
        // (what this talk did write before the failure is removed, so no half-checked page is looked at)
        for (const d of devices) items[d] = items[d].filter((it) => it.talk !== id);
        spawnSync('sh', ['-c', `rm -f ${out}pages/${id}-*.jpg ${out}pdf/${id}-*.pdf`]);
        for (const k of Object.keys(manifest.pdfs)) if (k.startsWith(`${id}-`)) delete manifest.pdfs[k];
        delete manifest.talks[id];
      }
    }
  } finally { await srv.close(); }

  const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright');
  manifest.contact = {};
  for (const d of devices) if (items[d].length) manifest.contact[d] = await contactSheets(items[d], out, d, chromium);
  writeFileSync(`${out}pages.json`, JSON.stringify(manifest, null, 1));
  const md = [`# Notes pages (code ${key})`, '', `\`${manifest.command}\``, ''];
  for (const d of devices) {
    md.push(`## ${d}`, '', ...(manifest.contact[d] ?? []).map((f) => `- contact sheet: ${f}`), '');
    for (const it of items[d]) md.push(`- ${it.talk} page ${it.n} of ${it.of}: ${it.file}`);
    md.push('');
  }
  md.push('## PDFs (the whole talk, as Print notes prints it)', '', ...Object.values(manifest.pdfs).map((f) => `- ${f}`), '');
  for (const [id, why] of Object.entries(manifest.failed)) md.push(`FAILED ${id}: ${why}`);
  writeFileSync(`${out}notes-pages.md`, `${md.join('\n')}\n`);

  console.log('\n==== notes-pages result ====');
  for (const d of devices) {
    console.log(`${d}:`);
    for (const f of manifest.contact[d] ?? []) console.log(`  contact sheet  ${f}`);
    for (const it of items[d]) console.log(`  ${it.talk} page ${it.n}/${it.of}  ${it.file}`);
  }
  for (const [id, why] of Object.entries(manifest.failed)) console.log(`FAILED ${id}: ${why}`);
  for (const f of Object.values(manifest.pdfs)) console.log(`  pdf (whole talk)  ${f}`);
  console.log(`list: ${out}notes-pages.md, ${out}pages.json`);
  return Object.keys(manifest.failed).length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().then((c) => process.exit(c), (e) => { console.error(`notes-pages: ${e?.message ?? e}`); process.exit(1); });
}
