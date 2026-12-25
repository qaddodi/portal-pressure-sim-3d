#!/usr/bin/env node
// One still of every slide of one build, by the snapshot tool (docs/before-after.md): --base <url> or --serve, --root <tree>, --out <dir>.
// Runs after a push, beside it: no push or gate calls this.
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { launch, openPage, takeShot } from '../snapshot.mjs';
import { deviceOf } from '../snapshot-lib.mjs';
import { READING_ROOTS } from '../../src/ui/debug/audit/capture-still.ts';

const HERE = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
/** @typedef {import('../snapshot-types.d.ts').Opened} Opened */
const say = (m) => console.log(`[before-after ${new Date().toISOString().slice(11, 19)}] ${m}`);
export const FORMAT = 3;   // (how a picture's words are recorded: main is taken again when this moves)
export const keyOf = (deck, slide) => `${deck}__${slide}`;

/** @typedef {{ talks: string[] | null, only: Set<string> | null, shard: number[], serve: boolean, device: string, dpr: number } & Record<'base' | 'out' | 'root', string>} Args */

/** The command line as plain choices. */
export function parseArgs(argv) {
  /** @type {Args} */
  const o = { base: '', out: '', root: HERE, talks: null, only: null, shard: [1, 1], serve: false, device: 'iphone', dpr: 2 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--base') o.base = next();
    else if (a === '--out') o.out = resolve(next());
    else if (a === '--root') o.root = resolve(next());
    else if (a === '--talks') o.talks = next().split(',').filter(Boolean);
    else if (a === '--only') o.only = new Set(next().split(',').filter(Boolean));
    else if (a === '--shard') o.shard = next().split('/').map(Number);
    else if (a === '--serve') o.serve = true;
    else throw new Error(`unknown option ${a}`);
  }
  if (!o.out || (!o.base && !o.serve)) throw new Error('--out and one of --base or --serve are needed');
  return o;
}

/** Every slide of every built-in talk of the tree, in the menu's order. `stop` is the number a link uses (?script=deck&slide=n). */
export async function slidesOf(root, talks = /** @type {string[] | null} */ (null)) {
  const at = (p) => pathToFileURL(join(root, p)).href;
  const reg = await import(at('src/decks/registry.ts'));
  const { stopsOf } = await import(at('src/ui/deck/presenter-machine.ts'));
  const out = [];
  for (const deck of reg.deckOrder()) {
    if (talks && !talks.includes(deck)) continue;
    const d = await reg.loadBuiltin(deck);
    for (const [stop, st] of stopsOf(d).entries()) {
      if (st.kind === 'slide') out.push({ deck, talk: d.title, slide: st.slide.id, title: st.slide.title ?? st.slide.id, stop });
    }
  }
  return out;
}

const targetOf = (s, extra = {}) => ({ kind: 'slide', id: keyOf(s.deck, s.slide).toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 64), deck: s.deck, slide: s.slide, beat: 'rest', hides: [], look: 'light', chevrons: false, ...extra });
/** What the slide's cards, charts and figure labels say, a line a block, and where the two things every slide shares stand (the card's title, the bottom bar), as parts of the screen. */
export const readScreen = (/** @type {string} */ roots) => {
  const lines = new Map(), places = {};
  for (const root of document.querySelectorAll(roots)) {
    if (root.parentElement?.closest(roots)) continue;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      const el = /** @type {HTMLElement} */ (t.parentElement), words = /** @type {string} */ (t.textContent).replace(/\s+/g, ' ');
      if (!words.trim() || el.closest('.sr-only, .pz-probe, [hidden]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const block = el.closest('p, h1, h2, h3, li, td, th, text, div') ?? el;
      // (a chart's label is often drawn twice, outline under fill: said once)
      const said = lines.get(block) ?? [];
      if (said.at(-1) !== words.trim()) lines.set(block, [...said, words.trim()]);
    }
  }
  for (const [name, selector] of [['title', '.dk-card .pz-h'], ['bar', '.dk-bar']]) {
    const r = document.querySelector(selector)?.getBoundingClientRect();
    if (r?.width) places[name] = [r.left / innerWidth, r.top / innerHeight, r.right / innerWidth, r.bottom / innerHeight].map((v) => Math.round(v * 10000) / 10000);
  }
  return { words: [...lines.values()].map((l) => l.join(' ')).join('\n'), places };
};
const wordsOf = (page) => page.evaluate(readScreen, `${READING_ROOTS}`);

/** A slide the snapshot tool refuses (a moving trace): opened by its link and photographed after a wait. Its words are compared, not its pixels. */
async function plain(browser, base, dev, s, png) {
  const ctx = await browser.newContext({ viewport: { width: dev.w, height: dev.h }, deviceScaleFactor: dev.dpr, serviceWorkers: 'block', hasTouch: true, isMobile: true });
  try {
    const page = await ctx.newPage();
    // (the slide, not its question's card: a link asks a question this tab has not answered, src/ui/deck/answered.ts)
    const { prefixFor } = await import('../../src/state/storage-scope.ts');
    await page.addInitScript(([k, id]) => sessionStorage.setItem(k, JSON.stringify([id])), [`${prefixFor(new URL(base).pathname)}answered`, `${s.deck}/${s.slide}`]);
    await page.goto(`${base}?script=${s.deck}&slide=${s.stop}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!document.querySelector('.dk-card[data-phase="in"], .dk-plate[data-phase="in"]'), null, { timeout: 120000, polling: 500 });
    await page.waitForTimeout(8000);
    await page.screenshot({ path: png });
    return await wordsOf(page);
  } finally { await ctx.close().catch(() => undefined); }
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const [part, parts] = o.shard;
  let slides = await slidesOf(o.root, o.talks);
  if (o.only) slides = slides.filter((s) => /** @type {Set<string>} */ (o.only).has(`${s.deck}/${s.slide}`));
  // (a talk stays on one worker: opening a talk is the slow part)
  const decks = [...new Set(slides.map((s) => s.deck))];
  slides = slides.filter((s) => decks.indexOf(s.deck) % parts === part - 1);
  mkdirSync(o.out, { recursive: true });
  const manifest = join(o.out, `manifest-${part}.json`);
  const done = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : {};
  const todo = slides.filter((s) => !done[keyOf(s.deck, s.slide)]?.ok);
  say(`${todo.length} of ${slides.length} slide(s) to take`);
  if (!todo.length) return 0;

  let server = null, base = o.base;
  if (o.serve) {
    const { createServer } = await import(pathToFileURL(join(o.root, 'node_modules/vite/dist/node/index.js')).href);
    server = await createServer({ root: o.root, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
    await server.listen();
    base = `http://127.0.0.1:${server.httpServer.address().port}/`;
  }
  if (!base.endsWith('/')) base += '/';
  const dev = { ...deviceOf(o.device), dpr: o.dpr };
  const opts = { startCapMs: 300000, shotCapMs: 120000, microCapMs: 17 * 60 * 1000 };
  const { browser } = await launch(opts);
  let P = /** @type {import('../snapshot-types.d.ts').Opened | null} */ (null);
  const scratch = join(o.out, `scratch-${part}`);
  mkdirSync(scratch, { recursive: true });
  const fresh = async (s) => { await P?.ctx.close().catch(() => undefined); P = await openPage(browser, base, dev, targetOf(s), opts); await P.page.evaluate(() => window.__snapshot.faces?.()); };
  const shoot = async (s) => {
    if (!P || P.page.isClosed()) await fresh(s);
    let t = targetOf(s), r = await takeShot(/** @type {Opened} */ (P), t, opts, scratch, 'playwright');
    // (a slide that plays days is asked for at their end)
    if (!r.ok && r.code === 'unsupported-moving' && /time-lapse/.test(r.reason)) { t = targetOf(s, { lapse: 'end' }); r = await takeShot(/** @type {Opened} */ (P), t, opts, scratch, 'playwright'); }
    return { r, png: join(scratch, `${t.id}.png`) };
  };
  let n = 0;
  try {
    for (const s of todo) {
      const key = keyOf(s.deck, s.slide), png = join(o.out, `${key}.png`);
      let rec = { ...s, ok: false, moving: false, words: '', places: {}, reason: '' };
      for (let attempt = 1; attempt <= 2 && !rec.ok; attempt++) {
        try {
          const shot = await shoot(s);
          if (shot.r.ok) { writeFileSync(png, readFileSync(shot.png)); rmSync(shot.png); rec = { ...rec, ok: true, ...(await wordsOf(/** @type {Opened} */ (P).page)) }; }
          else if (/unsupported-moving|perpetual-motion/.test(shot.r.code ?? '')) rec = { ...rec, ok: true, moving: true, ...(await plain(browser, base, dev, s, png)) };
          else { rec.reason = shot.r.reason; if (attempt === 1) await fresh(s); }
        } catch (/** @type {any} */ e) { rec.reason = String(e.message ?? e).slice(0, 300); await P?.ctx.close().catch(() => undefined); P = null; }
      }
      // (still no vouched still: opened by its link and compared by its words, so no slide goes unwatched)
      if (!rec.ok) try { rec = { ...rec, ok: true, moving: true, ...(await plain(browser, base, dev, s, png)) };
        } catch (/** @type {any} */ e) { rec.reason += ` | by link: ${String(e.message ?? e).slice(0, 160)}`; }
      done[key] = rec;
      writeFileSync(manifest, JSON.stringify(done));
      n++;
      if (!rec.ok) say(`${key}: not taken (${rec.reason.slice(0, 160)})`);
      if (n % 20 === 0) say(`${n} of ${todo.length}`);
    }
  } finally { await browser.close().catch(() => undefined); await server?.close().catch(() => undefined); }
  const missed = Object.values(done).filter((x) => !x.ok).length;
  say(`done: ${n} taken in this run, ${missed} not taken`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main().then((c) => process.exit(c), (e) => { console.error(e); process.exit(2); });
