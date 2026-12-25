#!/usr/bin/env node
// Records a talk's tightest printed-notes layout (src/ui/deck/notes-recipes.json): the page maker searches it here for minutes, so the app lays it in one pass (docs/decisions.md, 22 Dec).
//   node scripts/notes-recipes.mjs <talk ids...> [--lays 90] [--weight 1] [--margin 1] [--alts 12] [--figures <dir>/] [--port 5231] [--out <dir>/]   (then measure with notes-proof; both need a browser), or <ids|all> --own [--anew] [--figures <dir>/] (the app's own layout and page 1 for the loading sheet, docs/notes-layout-handoff.md)
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { REPO, startServer } from './notes-proof/server.mjs';
import { captureTalk } from './notes-proof/capture.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const VALUED = new Set(['--lays', '--weight', '--margin', '--alts', '--figures', '--port', '--out', '--walk', '--top', '--rule', '--finish']);
const asked = argv.filter((a, i) => !a.startsWith('--') && !VALUED.has(argv[i - 1])), own = argv.includes('--own');
const ids = own && asked[0] === 'all' ? (await import('../src/decks/registry.ts')).deckOrder() : asked;
if (!ids.length) { console.error('usage: node scripts/notes-recipes.mjs <talk ids...> [--lays 90] [--weight 1] [--margin 1] [--alts 12] [--figures <dir>/] [--port 5231] [--out <dir>/]'); process.exit(2); }
const lays = Number(opt('lays', 90)), weight = Number(opt('weight', 1)), margin = Number(opt('margin', 1)), alts = Number(opt('alts', 12)), port = Number(opt('port', 5231)), reuse = opt('figures', ''), out = opt('out', '');
// (--walk N: the whole-talk search of notes-proof/walk.ts, N ways kept at each sheet; --wide every version, --combos each two knobs together too; --rule a JSON of the rule's knobs and `flat` to search under)
const beam = Number(opt('walk', 0)), top = Number(opt('top', 10)), wide = argv.includes('--wide'), ruleAs = JSON.parse(opt('rule', '{}'));
const file = `${REPO}/src/ui/deck/notes-recipes.json`;
const limits = JSON.parse(readFileSync(`${REPO}/tests/notes-hole-ceiling.json`, 'utf8')).talks;

/** @typedef {{ of: Required<import('../src/ui/deck/notes-lay-base.ts').SheetsOf>, flat: boolean }} Chosen */

/** In the page: writes the notes of `id` and searches their layout against `limit`; returns the recipe and what its pages hold. */
async function search([id, figs, limit, lays, weight, margin, alts]) {
  await import(/** @type {string} */ ('/src/boot/started.ts'));
  const { loadDeck } = await /** @type {Promise<typeof import('../src/ui/deck/deck-of.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/deck-of.ts')));
  const h = await /** @type {Promise<typeof import('../src/ui/deck/handout.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/handout.ts')));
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
    .sort((a, b) => /** @type {number} */ (/** @type {unknown} */ (largest(o.holes[b]) > room.mm2)) - /** @type {number} */ (/** @type {unknown} */ (largest(o.holes[a]) > room.mm2)) ||
      o.holes[b].length * 1500 + largest(o.holes[b]) - o.holes[a].length * 1500 - largest(o.holes[a]));
  // (the app's first laying, which the search starts beside: its figure sizes are the ones every version is held to)
  const own = { spare: () => false };
  /** @type {import('../src/ui/deck/notes-recipe.ts').Search} */
  const s = { lays, weight, alts, back: 5, cost, spots, own };
  // (laid in turns, so the tab can throw away the layings it is done with: in one go a long search runs out of memory)
  let turn = performance.now();
  const rest = () => (performance.now() - turn < 500 ? undefined : new Promise((r) => setTimeout(r)).then(() => { turn = performance.now(); }));
  await h.layOutSheets(window, { search: s, rest, watch: { laying: (k) => { if (k % 10 === 0) console.log(`[recipe] laying ${k}`); } } });
  return { recipe: s.found, found };
}

/** In the page: lays the notes of `id` as the app does with no record, with time for each of `OWN_LAYS` layings (15 s on a slow device to a quick Mac), then from the record of that; `same` when both print
 *  the same pages, every column with the same words (`exact`: to the last measure; a figure tried at another size beside it can leave a column a millimetre or so apart). `kept`: the record the talk has (it stands, if the talk is still laid by it). */
const OWN_LAYS = [1, 2, 4, 8];
async function ownLayout([id, figs, kept, OWN_LAYS, limit, anew]) {
  await import(/** @type {string} */ ('/src/boot/started.ts'));
  const { loadDeck } = await /** @type {Promise<typeof import('../src/ui/deck/deck-of.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/deck-of.ts'))),
    h = await /** @type {Promise<typeof import('../src/ui/deck/handout.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/handout.ts'))), {
    recipeFrom } = await /** @type {Promise<typeof import('../src/ui/deck/notes-recipe.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-recipe.ts')));
  const { blocksOf } = await /** @type {Promise<typeof import('../src/ui/deck/notes-model.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-model.ts'))), {
    BLANK_AIM } = await /** @type {Promise<typeof import('../src/ui/deck/notes-pages.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-pages.ts'))), {
    bare, talkSig } = await /** @type {Promise<typeof import('../src/ui/deck/figures/first-page.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/figures/first-page.ts')));
  const d = /** @type {import('../src/decks/schema.ts').Deck} */ (await loadDeck(id)), html = await h.handoutPage(d, new Map(Object.entries(figs)));
  const { sheetHoles } = await /** @type {Promise<typeof import('../src/ui/deck/notes-holes.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-holes.ts'))), {
    HOLE_MM } = await /** @type {Promise<typeof import('../src/ui/deck/notes-lay-base.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-lay-base.ts')));
  const lay = async (as, most = 1) => {
    const f = document.body.appendChild(document.createElement('iframe')); f.style.cssText = 'position:fixed;left:-10000px;top:0;width:2000px;height:1400px;border:0;visibility:hidden';
    const w = /** @type {Window} */ (f.contentWindow); w.document.open(); w.document.write(html); w.document.close(); await w.document.fonts.ready;
    let k = 0; const t = performance.now();
    await h.layOutSheets(w, { watch: { laying: () => { k++; }, spare: () => k < most }, ...as });
    const sheets = /** @type {HTMLElement[]} */ ([...w.document.querySelectorAll('.sheet')]), text = sheets.map((x) => x.outerHTML.replace(/data:image[^"]+/g, '')
      // (one style may be written two ways: "--wide: 558;" and "--wide:558")
      .replace(/style="([^"]*)"/g, (_, c) => `style="${c.replace(/\s*([:;])\s*/g, '$1').replace(/;$/, '')}"`)).join('\n');
    const out = { ms: Math.round(performance.now() - t), lays: k, pages: sheets.length, text, cols: sheets.map((x) => [...x.querySelectorAll('.col, .plate-band')].map((c) => c.textContent).join('|')).join('\n'), holes: sheets.flatMap((x, i) => sheetHoles(x, HOLE_MM, i === sheets.length - 1) ?? []),
      heads: [...sheets[0].querySelectorAll('h2 .hn')].map((x) => Number(/\d+/.exec(x.textContent)?.[0])) };
    f.remove();
    return out;
  };
  // (what the blank gate counts, tests/notes-hole-ceiling.json: holes over the limit first, then the size of the largest, then how many)
  const costOf = (x) => { const big = Math.max(0, ...x.holes.map((r) => (r.x1 - r.x0) * (r.y1 - r.y0))); return 40 * Math.max(0, x.holes.length - limit.holes) + Math.max(0, big - limit.largestMm2) / 20 + x.holes.length + 8 * x.pages; };
  const again1 = kept && await lay({ recipe: kept }, 2), stands = again1 && again1.lays === 1;
  let recipe = kept, first = again1, blanks = null;
  if (!stands || anew) {
    let least = stands ? costOf(again1) : Infinity;
    // (a slow device stops after a laying or two, a quick one after eight: each is a layout the app prints today, and the one with the least blank paper is kept)
    for (const most of stands ? OWN_LAYS.slice(0, -1) : OWN_LAYS) {
      const found = /** @type {Chosen} */ ({}), x = await lay({ recipe: null, chosen: found }, most), c = costOf(x);
      console.log(`[recipe] ${id}, ${x.lays} layings: ${x.pages} pages, ${x.holes.length} holes, cost ${c.toFixed(1)}`);
      if (c < least - 1e-9) { least = c; first = x; recipe = recipeFrom(found.of.rule, found.flat, found.of.plan); blanks = found.of.blanks; }
      if (x.lays < most) break;
    }
  }
  // (searched beside others, a version can break a line apart from the same one laid alone: the next sheet is recorded where the pass starts it. `over`: how many pages may pass the blank aim)
  /** @type {Chosen | undefined} */
  let chosen;
  for (let i = 0; i < 4; i++) {
    chosen = /** @type {Chosen} */ ({}); await lay({ recipe: { ...recipe, over: undefined }, chosen, watch: { spare: () => false } });
    if (!chosen.of.missed) break;
    recipe = recipeFrom(chosen.of.rule, chosen.flat, chosen.of.plan);
  }
  recipe = { ...recipe, over: /** @type {Chosen} */ (chosen).of.blanks.slice(0, -1).filter((b) => b > BLANK_AIM).length };
  const again = await lay({ recipe }), one = again.cols === first.cols && again.pages === first.pages,
    // (or a column of a sheet breaks elsewhere, and no sheet is emptier)
    same = one || (again.pages === first.pages && !!blanks && /** @type {Chosen} */ (chosen).of.blanks.every((b, i) => b <= blanks[i] + 0.001)), exact = again.text === first.text;
  // (a block is numbered by its first slide: "4–5" is block 4)
  const open = new Set(blocksOf(d).filter((b) => again.heads.includes(b.at + 1)).map((b) => b.parts[0].id));
  const page = { words: talkSig(d), pages: again.pages, figs: Object.fromEntries(Object.entries(figs).filter(([k]) => open.has(k.split('#')[0])).map(([k, v]) => [k, bare(v)])) };
  return { recipe, page, same, one, exact, searched: blanks === null, ms: [first.ms, again.ms], lays: first.lays, pages: again.pages };
}

/** In the page: searches `id` over the whole talk (notes-proof/walk.ts); returns the best laying's recipe and what the finished pages hold, beside the record the talk has. */
async function walkLayout([id, figs, kept, limit, beam, top, wide, ruleAs, combos, finish]) {
  await import(/** @type {string} */ ('/src/boot/started.ts'));
  const { loadDeck } = await /** @type {Promise<typeof import('../src/ui/deck/deck-of.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/deck-of.ts'))),
    h = await /** @type {Promise<typeof import('../src/ui/deck/handout.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/handout.ts'))), {
    recipeFrom } = await /** @type {Promise<typeof import('../src/ui/deck/notes-recipe.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-recipe.ts'))), {
    walk } = await /** @type {Promise<typeof import('./notes-proof/walk.ts')>} */ (import(/** @type {string} */ ('/scripts/notes-proof/walk.ts'))), {
    sheetHoles } = await /** @type {Promise<typeof import('../src/ui/deck/notes-holes.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-holes.ts'))), {
    HOLE_MM } = await /** @type {Promise<typeof import('../src/ui/deck/notes-lay-base.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-lay-base.ts'))), {
    figWidths } = await /** @type {Promise<typeof import('../src/ui/deck/notes-recipe.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-recipe.ts')));
  const d = /** @type {import('../src/decks/schema.ts').Deck} */ (await loadDeck(id)), html = await h.handoutPage(d, new Map(Object.entries(figs)));
  const lay = async (as) => {
    const f = document.body.appendChild(document.createElement('iframe')); f.style.cssText = 'position:fixed;left:-10000px;top:0;width:2000px;height:1400px;border:0;visibility:hidden';
    const w = /** @type {Window} */ (f.contentWindow); w.document.open(); w.document.write(html); w.document.close(); await w.document.fonts.ready;
    const chosen = /** @type {Chosen} */ ({});
    // (laid in turns, so the tab can throw away what it is done with: in one go a long search runs out of memory)
    let turn = performance.now();
    const rest = () => (performance.now() - turn < 500 ? undefined : new Promise((r) => setTimeout(r)).then(() => { turn = performance.now(); }));
    await h.layOutSheets(w, { chosen, rest, watch: { spare: () => false }, ...as });
    const sheets = /** @type {HTMLElement[]} */ ([...w.document.querySelectorAll('.sheet')]);
    const holes = sheets.flatMap((x, i) => sheetHoles(x, HOLE_MM, i === sheets.length - 1) ?? []).map((r) => (r.x1 - r.x0) * (r.y1 - r.y0));
    const by = sheets.map((x, i) => sheetHoles(x, HOLE_MM, i === sheets.length - 1)?.length ?? 0).join(' ');
    const out = { by, pages: sheets.length, holes: holes.length, large: Math.round(Math.max(0, ...holes)), widths: figWidths(w.document.documentElement), of: chosen.of };
    f.remove();
    return out;
  };
  // (what the blank gate counts first: over either limit, then by how much)
  const costOf = (x) => 1000 * (Number(x.holes > limit.holes) + Number(x.large > limit.largestMm2)) + 10 * Math.max(0, x.holes - limit.holes) + Math.max(0, x.large - limit.largestMm2) / 100 + x.holes / 10 + x.pages;
  const now = await lay({ recipe: kept }), say = (x) => `${x.pages} pages, ${x.holes} holes (${x.by}), largest ${x.large}`;
  console.log(`[recipe] the record now: ${say(now)} (limit ${limit.holes}, ${limit.largestMm2})`);
  const rule = { twoLine: true, ...kept?.rule, ...ruleAs }, flat = ruleAs.flat ?? kept?.flat ?? false, paths = [];
  delete rule.flat;
  const blank = { rule, flat, sheets: [], over: 999 };
  await lay({ recipe: blank, walk: walk({ beam, wide, combos, finish, limit, base: now.widths, pages: now.pages, top, say: (m) => console.log(`[recipe] ${m}`) }, paths) });
  let best = { x: now, recipe: kept };
  for (const [n, path] of paths.entries()) {
    const first = await lay({ recipe: blank, walk: function* () { return path; } });
    let recipe = recipeFrom(first.of.rule, flat, first.of.plan), x = await lay({ recipe });
    for (let i = 0; i < 3 && x.of?.missed; i++) { recipe = recipeFrom(x.of.rule, flat, x.of.plan); x = await lay({ recipe }); }
    if (x.of?.missed) { console.log(`[recipe] laying ${n + 1} does not replay`); continue; }
    recipe = { ...recipe, over: x.of.blanks.slice(0, -1).filter((b) => b > 0.12).length };
    console.log(`[recipe] laying ${n + 1}: ${say(x)}`);
    // (no figure under three quarters of the width it prints at today)
    const small = [...x.widths].filter(([k, v]) => v < 0.75 * (now.widths.get(k) ?? 0)).length;
    // (and never a page more: a blank moved onto new paper is no gain)
    if (!small && x.pages <= now.pages && costOf(x) < costOf(best.x) - 1e-9) best = { x, recipe };
  }
  return { recipe: best.recipe, was: say(now), is: say(best.x), better: best.x !== now };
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
    let broken = '';
    page.on('console', (m) => { if (m.text().startsWith('[recipe]')) say(m.text().slice(9)); else if (/^Invalid hook call|could not be drawn/.test(m.text())) broken ||= m.text(); });
    try {
      await page.goto(`${srv.base}__proof/blank.html`);
      if (own) {
        const all = JSON.parse(readFileSync(file, 'utf8')), r = await page.evaluate(ownLayout, [id, figs, all.talks[id] ?? null, OWN_LAYS, limits[id] ?? { holes: 1, largestMm2: 2500 }, argv.includes('--anew')]);
        const say2 = `${r.pages} pages; ${r.lays} layings ${r.ms[0]} ms, recorded ${r.ms[1]} ms`;
        // (a chart that failed to draw would leave a layout of a talk without it)
        if (broken) throw new Error(`the page reported: ${broken.slice(0, 200)}`);
        if (!r.same) throw new Error(`the record does not print the same pages (${say2})`);
        // (read just before it is written: several talks may be recorded at once)
        const now = JSON.parse(readFileSync(file, 'utf8'));
        now.talks[id] = r.recipe;
        writeFileSync(file, `${JSON.stringify(now)}\n`);
        mkdirSync(`${REPO}/src/ui/deck/first-pages`, { recursive: true });
        writeFileSync(`${REPO}/src/ui/deck/first-pages/${id}.json`, `${JSON.stringify(r.page)}\n`);
        say(`${r.searched ? 'kept its record' : 'recorded'}, ${r.exact ? 'the same pages' : r.one ? 'the same words in every column, a spacing apart' : 'as many pages, each as full, a column breaking elsewhere'}: ${say2}`);
        continue;
      }
      if (beam) {
        const all = JSON.parse(readFileSync(file, 'utf8')), r = await page.evaluate(walkLayout, [id, figs, all.talks[id] ?? null, limits[id] ?? { holes: 1, largestMm2: 2500 }, beam, top, wide, ruleAs, argv.includes('--combos'), Number(opt('finish', 2))]);
        if (broken) throw new Error(`the page reported: ${broken.slice(0, 200)}`);
        if (r.better) {
          const now = JSON.parse(readFileSync(file, 'utf8'));
          now.talks[id] = r.recipe;
          writeFileSync(file, `${JSON.stringify(now)}\n`);
        }
        say(`${r.better ? 'recorded' : 'kept its record'}: was ${r.was}; is ${r.is}`);
        continue;
      }
      const res = await page.evaluate(search, [id, figs, limits[id] ?? { holes: 1, largestMm2: 2500 }, lays, weight, margin, alts]);
      if (!res.recipe) throw new Error('no layout that replays was found');
      // (read just before it is written: several talks may be searched at once)
      const to = out ? `${out.replace(/\/?$/, '/')}${id}.recipe.json` : file;
      if (out) mkdirSync(out, { recursive: true });
      const all = out ? res.recipe : JSON.parse(readFileSync(file, 'utf8'));
      if (!out) all.talks[id] = res.recipe;
      writeFileSync(to, `${JSON.stringify(all)}\n`);
      say(`recorded; ${JSON.stringify(res.found)} against ${JSON.stringify(limits[id])}`);
    } catch (e) { failed = true; say(`FAILED ${String(/** @type {Error} */ (e)?.message ?? e).slice(0, 300)}`); } finally { await ctx.close(); }
  }
} finally { await browser.close(); await srv.close(); }
process.exit(failed ? 1 : 0);
