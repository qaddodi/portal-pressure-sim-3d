#!/usr/bin/env node
// Records a talk's tightest printed-notes layout (src/ui/deck/notes-recipes.json): the page maker searches it here for minutes, so the app lays it in one pass (docs/decisions.md, 22 Dec).
//   node scripts/notes-recipes.mjs <talk ids...> [--lays 90] [--weight 1] [--margin 1] [--alts 12] [--figures <dir>/] [--port 5231] [--out <dir>/]   (then measure with notes-proof; both need a browser)
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { REPO, startServer } from './notes-proof/server.mjs';
import { captureTalk } from './notes-proof/capture.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const VALUED = new Set(['--lays', '--weight', '--margin', '--alts', '--figures', '--port', '--out']);
const ids = argv.filter((a, i) => !a.startsWith('--') && !VALUED.has(argv[i - 1]));
if (!ids.length) { console.error('usage: node scripts/notes-recipes.mjs <talk ids...> [--lays 90] [--weight 1] [--margin 1] [--alts 12] [--figures <dir>/] [--port 5231] [--out <dir>/]'); process.exit(2); }
const lays = Number(opt('lays', 90)), weight = Number(opt('weight', 1)), margin = Number(opt('margin', 1)), alts = Number(opt('alts', 12)), port = Number(opt('port', 5231)), reuse = opt('figures', ''), out = opt('out', '');
const file = `${REPO}/src/ui/deck/notes-recipes.json`;
const limits = JSON.parse(readFileSync(`${REPO}/tests/notes-hole-ceiling.json`, 'utf8')).talks;

/** In the page: writes the notes of `id` and searches their layout against `limit`; returns the recipe and what its pages hold. */
async function search([id, figs, limit, lays, weight, margin, alts]) {
  await import('/src/boot/started.ts');
  const { loadDeck } = await import('/src/ui/deck/deck-of.ts');
  const h = await import('/src/ui/deck/handout.ts');
  const html = await h.handoutPage(loadDeck(id), new Map(Object.entries(figs)));
  document.open(); document.write(html); document.close();
  const area = (r) => (r.x1 - r.x0) * (r.y1 - r.y0), largest = (hs) => Math.max(0, ...hs.map(area));
  // (a margin under the limits: the proof measures the painted page, a little apart from the laid boxes)
  const room = { holes: limit.holes - margin, mm2: limit.largestMm2 * 0.93 };
  let best = Infinity, found = null;
  const cost = (o) => {
    const hs = o.holes.flat();
    const c = 40 * Math.max(0, hs.length - room.holes) + hs.reduce((a, r) => a + Math.max(0, area(r) - room.mm2) / 20 + Math.max(0, area(r) - 2500) / 2000 + Math.max(0, area(r) - 3500) / 200, 0) + hs.length + o.holes.length * 8 + 80 * (o.small ?? 0);
    if (c < best) { best = c; found = { pages: o.holes.length, holes: hs.length, largest: Math.round(largest(hs)) }; console.log(`[recipe] ${JSON.stringify(found)}`); }
    return c;
  };
  // (the sheets with the largest holes are taken apart first)
  const spots = (o) => o.holes.map((hs, i) => i).filter((i) => o.holes[i].length)
    .sort((a, b) => (largest(o.holes[b]) > room.mm2) - (largest(o.holes[a]) > room.mm2) || o.holes[b].length * 1500 + largest(o.holes[b]) - o.holes[a].length * 1500 - largest(o.holes[a]));
  // (the app's own laying, which the search starts beside, is given longer than the app gives it)
  const t0 = performance.now(), own = { spare: () => performance.now() - t0 < 120000 };
  const s = { lays, weight, alts, back: 5, cost, spots, own };
  // (laid in turns, so the tab can throw away the layings it is done with: in one go a long search runs out of memory)
  let turn = performance.now();
  const rest = () => (performance.now() - turn < 500 ? undefined : new Promise((r) => setTimeout(r)).then(() => { turn = performance.now(); }));
  await h.layOutSheets(window, { search: s, rest, watch: { laying: (k) => { if (k % 10 === 0) console.log(`[recipe] laying ${k}`); } } });
  return { recipe: s.found, found };
}

const srv = await startServer({ port, figureMs: 240000 });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let failed = false;
try {
  for (const id of ids) {
    const t0 = Date.now(), say = (m) => console.log(`[${String(Math.round((Date.now() - t0) / 1000)).padStart(5)} s] ${id}: ${m}`);
    const kept = reuse && `${reuse.replace(/\/?$/, '/')}${id}.json`;
    const figs = kept && existsSync(kept) ? JSON.parse(readFileSync(kept, 'utf8')) : (await captureTalk({ base: srv.base, id, mine: [], tries: 3, say })).shots;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.text().startsWith('[recipe]')) say(m.text().slice(9)); });
    try {
      await page.goto(`${srv.base}__proof/blank.html`);
      const res = await page.evaluate(search, [id, figs, limits[id] ?? { holes: 1, largestMm2: 2500 }, lays, weight, margin, alts]);
      if (!res.recipe) throw new Error('no layout that replays was found');
      // (read just before it is written: several talks may be searched at once)
      const to = out ? `${out.replace(/\/?$/, '/')}${id}.recipe.json` : file;
      if (out) mkdirSync(out, { recursive: true });
      const all = out ? res.recipe : JSON.parse(readFileSync(file, 'utf8'));
      if (!out) all.talks[id] = res.recipe;
      writeFileSync(to, `${JSON.stringify(all)}\n`);
      say(`recorded; ${JSON.stringify(res.found)} against ${JSON.stringify(limits[id])}`);
    } catch (e) { failed = true; say(`FAILED ${String(e?.message ?? e).slice(0, 300)}`); } finally { await ctx.close(); }
  }
} finally { await browser.close(); await srv.close(); }
process.exit(failed ? 1 : 0);
