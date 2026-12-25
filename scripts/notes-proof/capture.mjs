// The proof's figures, drawn by the app itself (scripts/notes-proof.mjs step a). A talk's figures are drawn the way Print notes draws them: `?notes=<id>` in headless Chromium with
// SwiftShader against a vite dev server of this repo, the app in its 1280 x 800 frame walking the talk (figures/frame-walk.ts, in-app.ts walkInApp), each figure posted back as an SVG.
// A figure that comes back as a miss (in-app.ts FIGURE_MS passed on a busy machine) is drawn again, alone, by the same walk in the app itself, up to `tries` times; one still missing is
// named in the result, never dropped quietly.
import { createRequire } from 'node:module';
import { placeShots } from './shot-map.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const GL = ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'];
/** The Mac the figures are framed for (notes-page.ts MAC); the notes page's own window is a little taller, as capture.mjs had it. */
const NOTES_VIEW = { width: 1280, height: 900 }, MAC = { width: 1280, height: 800 };
const KEY = 'pps3d.scripts';
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** A page with the custom decks put in this device's library before the app reads it (script-library.ts readMine). */
async function newPage(browser, view, mine, say) {
  const ctx = await browser.newContext({ viewport: view, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.addInitScript(([key, list]) => {
    if (list.length) try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* (a frame that may not write) */ }
    window.__shots = {}; window.__extras = {}; window.__miss = []; window.__log = []; window.__parts = 0; window.__seq = [];
    addEventListener('message', (e) => {
      const m = e.data;
      if (!m || !m.nf) return;
      window.__log.push(m.nf + (m.i ?? ''));
      // (the frame numbers each figure inside the part it is walking (notes-page.ts: the Mac-size ones, then the wide ones), so a message is kept with the part it came in, and mapped back below)
      if (m.nf === 'done') window.__parts++;
      if (m.nf === 'shot') window.__seq.push({ part: window.__parts, i: m.i, block: m.block, svg: m.svg });
      if (m.nf === 'miss') window.__seq.push({ part: window.__parts, i: m.i, block: m.block, svg: null });
      if (m.nf === 'extra' && m.key) window.__extras[m.key] = m.svg;
    });
  }, [KEY, mine]);
  page.on('pageerror', (e) => say(`pageerror ${String(e.message).slice(0, 200)}`));
  page.on('console', (c) => { const t = c.text(); if (/\[notes\]/.test(t)) say(`console.${c.type()} ${t.slice(0, 180)}`); });
  return { ctx, page };
}

/** The asks of a talk (blocks.ts figureAsks), read in the page. */
const asksIn = (page, id) => page.evaluate(async (id) => {
  const { loadDeck } = await /** @type {Promise<typeof import('../../src/ui/deck/deck-of.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/deck-of.ts')));
  const { figureAsks } = await /** @type {Promise<typeof import('../../src/ui/deck/figures/blocks.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/figures/blocks.ts')));
  const d = await loadDeck(id);
  return d ? figureAsks(d).map((a) => ({ block: a.block, wide: !!a.wide })) : null;
}, id);

/** The first pass: the notes page draws every figure in its frame. Resolves with { blocks, shots: {block: svg}, misses: [block] }. */
async function notesPass(browser, base, id, mine, say, capMs) {
  const { ctx, page } = await newPage(browser, NOTES_VIEW, mine, say);
  try {
    await page.goto(`${base}?notes=${encodeURIComponent(id)}`, { waitUntil: 'commit' });
    const t0 = Date.now();
    let last = '', st = null;
    // (the notes page walks the Mac-size figures, then the wide ones, each part's frame numbering its own: the walk is whole when every part has said done)
    let asks0 = null, parts = [];
    while (Date.now() - t0 < capMs) {
      await sleep(3000);
      if (!asks0) { try { asks0 = await asksIn(page, id); } catch { continue; } parts = asks0 ? [asks0.filter((a) => !a.wide), asks0.filter((a) => a.wide)].filter((x) => x.length) : []; }
      // (the walk ends with its 'done'; the notes page may also give up on its frame (notes-page.ts: no word from it for its FIGURE_MS) and lay the notes out without the rest)
      try { st = await page.evaluate((want) => ({ log: window.__log.slice(-3).join(','), n: window.__seq.filter((x) => x.svg).length, miss: window.__seq.filter((x) => !x.svg).length, done: window.__parts >= want,
        failed: window.__log.some((l) => l.startsWith('failed')), gaveUp: document.querySelectorAll('.paged .sheet').length > 0 }), Math.max(1, parts.length)); } catch { continue; }
      const s = `${st.n} drawn, ${st.miss} missed, ${st.log}`;
      if (s !== last) { say(s); last = s; }
      if (st.done || st.failed || st.gaveUp) break;
    }
    asks0 ??= await asksIn(page, id).catch(() => null);
    if (!asks0) throw new Error(`no talk ${id}`);
    if (!parts.length) parts = [asks0.filter((a) => !a.wide), asks0.filter((a) => a.wide)].filter((x) => x.length);
    const blocks = asks0.map((a) => a.block);
    const { seq, extras } = await page.evaluate(() => ({ seq: window.__seq, extras: window.__extras }));
    const shots = { ...extras }, misses = [], got = placeShots(seq, parts);
    for (const b of blocks) { if (got[b]) shots[b] = got[b]; else misses.push(b); }
    if (!blocks.length) say('this talk prints no 3D figure (every slide is a table, a card, or a paper\'s own patients: blocks.ts showsFigure), so nothing is drawn');
    else if (!st?.done) say(`the walk did not finish (${st?.failed ? 'failed' : st?.gaveUp ? 'the notes page let its frame go' : 'time limit'}): ${misses.length} not drawn`);
    return { blocks, shots, misses };
  } finally { await ctx.close(); }
}

/** A retry: the app itself (no frame) walks only the figures still missing, with the same walk and ratio the frame used, after `warm` (one figure already drawn, drawn again and thrown
 *  away: the first figure of a walk also pays for the scene's first draws, which is why the first figure is the one that misses on a busy machine). Resolves with {block: svg}. */
async function walkAgain(browser, base, id, want, warm, mine, say, ratio) {
  const { ctx, page } = await newPage(browser, MAC, mine, say);
  try {
    await page.goto(base, { waitUntil: 'commit' });
    await page.waitForFunction(async () => {
      try {
        const { useEngine } = await /** @type {Promise<typeof import('../../src/engine/index.ts')>} */ (import(/** @type {string} */ ('/src/engine/index.ts')));
        const s = useEngine.getState();
        return s.status === 'ready' && s.frames > 0 && document.documentElement.dataset.boot !== 'wait';
      } catch { return false; }
    }, null, { timeout: 180000, polling: 1000 });
    return await page.evaluate(async ([id, want, warm, ratio]) => {
      const { loadDeck } = await /** @type {Promise<typeof import('../../src/ui/deck/deck-of.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/deck-of.ts')));
      const { figureAsks } = await /** @type {Promise<typeof import('../../src/ui/deck/figures/blocks.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/figures/blocks.ts')));
      const { walkInApp } = await /** @type {Promise<typeof import('../../src/ui/deck/figures/in-app.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/figures/in-app.ts')));
      const d = /** @type {import('../../src/decks/schema.ts').Deck} */ (await loadDeck(id));
      const all = figureAsks(d), asks = [...all.filter((a) => a.block === warm), ...all.filter((a) => want.includes(a.block))], out = {};
      await walkInApp(d, asks, { at: () => {}, took: (i, svg) => { if (svg && asks[i].block !== warm) out[asks[i].block] = svg; }, stopped: () => false }, ratio);
      return out;
    }, [id, want, warm, ratio]);
  } finally { await ctx.close(); }
}

/**
 * Draws talk `id`'s figures. `mine`: custom decks to put in the library first (script-library.ts Script objects). Returns { blocks, shots, misses, tries: [{try, asked, drawn}] }:
 * `misses` are the blocks still without a figure after every retry.
 */
export async function captureTalk({ base, id, mine = /** @type {unknown[]} */ ([]), tries = 3, say = console.log, capMs = 1800000 }) {
  const browser = await chromium.launch({ args: GL });
  try {
    const first = await notesPass(browser, base, id, mine, say, capMs);
    const shots = { ...first.shots }, log = [{ try: 0, asked: first.blocks.length, drawn: Object.keys(first.shots).length }];
    // (the frame's ratio for this window: notes-page.ts frameRatio(1280, 900, 1))
    const ratio = Math.round(Math.min(2, Math.max(1, Math.sqrt((NOTES_VIEW.width * NOTES_VIEW.height) / (MAC.width * MAC.height)))) * 100) / 100;
    for (let t = 1; t <= tries; t++) {
      const want = first.blocks.filter((b) => !shots[b]);
      if (!want.length) break;
      say(`retry ${t}: ${want.join(', ')}`);
      let got = {};
      const warm = first.blocks.find((b) => shots[b]) ?? null;
      try { got = await walkAgain(browser, base, id, want, warm, mine, say, ratio); } catch (e) { say(`retry ${t} failed: ${String(/** @type {Error} */ (e)?.message ?? e).slice(0, 200)}`); }
      Object.assign(shots, got);
      log.push({ try: t, asked: want.length, drawn: Object.keys(got).length });
    }
    return { blocks: first.blocks, shots, misses: first.blocks.filter((b) => !shots[b]), tries: log };
  } finally { await browser.close(); }
}
