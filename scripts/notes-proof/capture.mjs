// The proof's figures, drawn by the app itself (scripts/notes-proof.mjs step a). A talk's figures are drawn the way Print notes draws them: `?notes=<id>` in headless Chromium with
// SwiftShader against a vite dev server of this repo, the app in its 1280 x 800 frame walking the talk (figures/frame-walk.ts, in-app.ts walkInApp), each figure posted back as an SVG.
// A figure that comes back as a miss (in-app.ts FIGURE_MS passed on a busy machine) is drawn again, alone, by the same walk in the app itself, up to `tries` times; one still missing is
// named in the result, never dropped quietly.
import { createRequire } from 'node:module';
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
    window.__shots = {}; window.__miss = []; window.__log = []; window.__extras = {};
    addEventListener('message', (e) => {
      const m = e.data;
      if (!m || !m.nf) return;
      window.__log.push(m.nf + (m.i ?? ''));
      if (m.nf === 'shot') window.__shots[m.i] = m.svg;
      if (m.nf === 'miss') window.__miss.push(m.i);
      if (m.nf === 'extra') window.__extras[m.key] = m.svg;
    });
  }, [KEY, mine]);
  page.on('pageerror', (e) => say(`pageerror ${String(e.message).slice(0, 200)}`));
  page.on('console', (c) => { const t = c.text(); if (/\[notes\]/.test(t)) say(`console.${c.type()} ${t.slice(0, 180)}`); });
  return { ctx, page };
}

/** The asks of a talk (blocks.ts figureAsks), read in the page. */
const asksIn = (page, id) => page.evaluate(async (id) => {
  const { loadDeck } = await import('/src/ui/deck/deck-of.ts');
  const { figureAsks } = await import('/src/ui/deck/figures/blocks.ts');
  const d = await loadDeck(id);
  return d ? figureAsks(d).map((a) => a.block) : null;
}, id);

/** The first pass: the notes page draws every figure in its frame. Resolves with { blocks, shots: {block: svg}, misses: [block] }. */
async function notesPass(browser, base, id, mine, say, capMs, query = '') {
  const { ctx, page } = await newPage(browser, NOTES_VIEW, mine, say);
  try {
    await page.goto(`${base}?notes=${encodeURIComponent(id)}${query}`, { waitUntil: 'commit' });
    const t0 = Date.now();
    let last = '', st = null;
    while (Date.now() - t0 < capMs) {
      await sleep(3000);
      // (the walk ends with its 'done'; the notes page may also give up on its frame (notes-page.ts: no word from it for its FIGURE_MS) and lay the notes out without the rest)
      try { st = await page.evaluate(() => ({ log: window.__log.slice(-3).join(','), n: Object.keys(window.__shots).length, miss: window.__miss.length, done: window.__log.includes('done'),
        failed: window.__log.some((l) => l.startsWith('failed')), gaveUp: document.querySelectorAll('.paged .sheet').length > 0 })); } catch { continue; }
      const s = `${st.n} drawn, ${st.miss} missed, ${st.log}`;
      if (s !== last) { say(s); last = s; }
      if (st.done || st.failed || st.gaveUp) break;
    }
    const blocks = await asksIn(page, id);
    if (!blocks) throw new Error(`no talk ${id}`);
    const got = await page.evaluate(() => window.__shots);
    const extras = await page.evaluate(() => window.__extras);
    const shots = {}, misses = [];
    blocks.forEach((b, i) => { if (got[i]) shots[b] = got[i]; else misses.push(b); });
    if (!blocks.length) say('this talk prints no 3D figure (every slide is a table, a card, or a paper\'s own patients: blocks.ts showsFigure), so nothing is drawn');
    else if (!st?.done) say(`the walk did not finish (${st?.failed ? 'failed' : st?.gaveUp ? 'the notes page let its frame go' : 'time limit'}): ${misses.length} not drawn`);
    return { blocks, shots, misses, extras };
  } finally { await ctx.close(); }
}

/** A retry: the app itself (no frame) walks only the figures still missing, with the same walk and ratio the frame used, after `warm` (one figure already drawn, drawn again and thrown
 *  away: the first figure of a walk also pays for the scene's first draws, which is why the first figure is the one that misses on a busy machine). Resolves with {block: svg}. */
async function walkAgain(browser, base, id, want, warm, mine, say, ratio, pic) {
  const { ctx, page } = await newPage(browser, MAC, mine, say);
  try {
    await page.goto(base, { waitUntil: 'commit' });
    await page.waitForFunction(async () => {
      try {
        const { useEngine } = await import('/src/engine/index.ts');
        const s = useEngine.getState();
        return s.status === 'ready' && s.frames > 0 && document.documentElement.dataset.boot !== 'wait';
      } catch { return false; }
    }, null, { timeout: 180000, polling: 1000 });
    return await page.evaluate(async ([id, want, warm, ratio, pic]) => {
      const { loadDeck } = await import('/src/ui/deck/deck-of.ts');
      const { figureAsks } = await import('/src/ui/deck/figures/blocks.ts');
      const { walkInApp, setPictureType } = await import('/src/ui/deck/figures/in-app.ts');
      if (pic) setPictureType(pic);
      const d = await loadDeck(id);
      const all = figureAsks(d), asks = [...all.filter((a) => a.block === warm), ...all.filter((a) => want.includes(a.block))], out = {};
      await walkInApp(d, asks, { at: () => {}, took: (i, svg) => { if (svg && asks[i].block !== warm) out[asks[i].block] = svg; }, stopped: () => false }, ratio);
      return out;
    }, [id, want, warm, ratio, pic]);
  } finally { await ctx.close(); }
}

/**
 * Draws talk `id`'s figures. `mine`: custom decks to put in the library first (script-library.ts Script objects). Returns { blocks, shots, misses, tries: [{try, asked, drawn}] }:
 * `misses` are the blocks still without a figure after every retry.
 */
export async function captureTalk({ base, id, mine = [], tries = 3, say = console.log, capMs = 1800000, ratio: want = null, pic = null }) {
  const browser = await chromium.launch({ args: GL });
  try {
    // (`ratio` and `pic`: the bake's own size and file type, figures/baked.ts; the notes page then draws every figure (`&draw`), reading none it kept)
    const query = want ? `&draw&ratio=${want}${pic ? `&pic=${pic}` : ''}` : '';
    const first = await notesPass(browser, base, id, mine, say, capMs, query);
    const shots = { ...first.shots }, log = [{ try: 0, asked: first.blocks.length, drawn: Object.keys(first.shots).length }];
    // (the frame's ratio for this window: notes-page.ts frameRatio(1280, 900, 1))
    const ratio = want ?? Math.round(Math.min(2, Math.max(1, Math.sqrt((NOTES_VIEW.width * NOTES_VIEW.height) / (MAC.width * MAC.height)))) * 100) / 100;
    for (let t = 1; t <= tries; t++) {
      const missing = first.blocks.filter((b) => !shots[b]);
      if (!missing.length) break;
      say(`retry ${t}: ${missing.join(', ')}`);
      let got = {};
      const warm = first.blocks.find((b) => shots[b]) ?? null;
      try { got = await walkAgain(browser, base, id, missing, warm, mine, say, ratio, pic); } catch (e) { say(`retry ${t} failed: ${String(e?.message ?? e).slice(0, 200)}`); }
      Object.assign(shots, got);
      log.push({ try: t, asked: missing.length, drawn: Object.keys(got).length });
    }
    return { blocks: first.blocks, shots, extras: first.extras ?? {}, misses: first.blocks.filter((b) => !shots[b]), tries: log };
  } finally { await browser.close(); }
}
