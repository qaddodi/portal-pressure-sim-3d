#!/usr/bin/env node
// @ts-check
// `npm run browser-check`: the built app in a real browser with the figure drawn (options and exit codes: docs/browser-check.md).
import { appendFileSync, createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BLANK_UNDER, CLEAR_UNDER, cardFaults, decodePng, figureShares, isNoise } from './browser-lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SIZES = { iphone: { w: 440, h: 956, touch: true, device: 'iPhone 15 Pro Max' }, mac: { w: 1440, h: 900, touch: false, device: 'Desktop Safari' } };
/** Talks that between them dive to the sinusoid, draw tracings and endoscopy, and place a shunt. The iPhone walks all three; the Mac the first. */
export const TALKS = ['hvpg', 'variceal-bleed', 'tips-complete'];
// (generous: a hosted runner draws in software several times slower than a laptop; the cap still ends a real hang)
const BOOT_MS = 240000, STEP_MS = 120000;
/** What a person would see when something broke (shell/AppBoundary, BootCrash, NoWebGL, ErrorNote, LazyBoundary, index.html's cover). */
const BROKEN = ['.sh-nogl', '.sh-errnote', '.sh-lazyfail', '#boot.failed'];

/** Playwright is not a dependency of this repo, so its handles have no types here (scripts/page-globals.d.ts). @typedef {any} Handle */
/** @typedef {{ browser: string, dist: string, url: string | null, sizes: string[], talks: string[], slides: number, cap: number,
 *    lanes: number, shots: string, json: string | null }} Options */
/** @typedef {{ name: string, x: number, y: number, w: number, h: number }} Card */
/** @typedef {{ moving: boolean, cards: Card[], bad: string[], at: string }} Screen */
/** @typedef {{ tag: string, step: string, line: string, shot: string, times: number }} Fault */
/** @typedef {{ tag: string, label: string, at: string, drawn: number, clear: number, cards: number[][] }} Share */
/** @typedef {{ browser: string, faults: Fault[], steps: string[], shares: Share[] }} Result */
/** @typedef {(label: string, how?: { talk?: boolean, figure?: boolean, ms?: number }) => Promise<unknown>} Check */
/** @typedef {{ page: Handle, check: Check, found: (kind: string, text: unknown) => void, go: (query: string) => Promise<unknown> }} Walk */
/** @typedef {{ size: string, name: string, run: (at: Walk) => Promise<void> }} Job */

/** @param {string[]} argv @returns {Options} */
export function parseArgs(argv) {
  const o = /** @type {Options} */ ({ browser: 'chromium', dist: 'dist', url: null, sizes: ['iphone', 'mac'], talks: TALKS,
    slides: 5, cap: 480, lanes: 0, shots: join(tmpdir(), 'browser-check'), json: null });
  for (let i = 0; i < argv.length; i += 2) {
    // (the push check's share: the iPhone, free play and the first talk)
    if (argv[i] === '--quick') { Object.assign(o, { sizes: ['iphone'], talks: o.talks.slice(0, 1), slides: 4 }); i--; continue; }
    const k = argv[i], v = argv[i + 1];
    if (v === undefined) throw new Error(`${k} needs a value`);
    if (k === '--browser') { if (!['chromium', 'webkit'].includes(v)) throw new Error('--browser is chromium or webkit'); o.browser = v; } else if (k === '--dist') o.dist = v;
    else if (k === '--url') o.url = v.replace(/\/+$/, '');
    else if (k === '--sizes') { o.sizes = v.split(','); for (const s of o.sizes) if (!(s in SIZES)) throw new Error(`no size called ${s}`); } else if (k === '--talks') o.talks = v.split(',').filter(Boolean);
    else if (k === '--slides') o.slides = Math.max(1, Number(v) || 5);
    else if (k === '--cap') o.cap = Math.max(30, Number(v) || 480);
    else if (k === '--lanes') o.lanes = Math.max(1, Number(v) || 1);
    else if (k === '--shots') o.shots = v;
    else if (k === '--json') o.json = v;
    else throw new Error(`unknown option ${k}`);
  }
  return o;
}

/** Chart numbers and saved starts are the bake workflow's, and the app works them out live when they are not there: a build without them is not a fault. */
const mayBeMissing = (/** @type {string | undefined} */ url) => /\/baked\/(charts|notes|starts|question)[\w-]*\.json/.test(url ?? '');

/** The built folder over HTTP, as Pages serves it: a missing file is a real 404. */
async function serve(/** @type {string} */ dir) {
  const types = /** @type {Record<string, string>} */ ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.pdf': 'application/pdf' });
  const server = createServer((req, res) => {
    let p = normalize(decodeURIComponent((req.url ?? '/').split('?')[0]));
    if (p.endsWith(sep)) p += 'index.html';
    const file = join(dir, p);
    let size = -1;
    try { const s = statSync(file); if (s.isFile() && file.startsWith(dir)) size = s.size; } catch { /* a 404 below */ }
    if (size < 0) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'content-length': size });
    createReadStream(file).pipe(res);
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', () => done(undefined)); });
  const { port } = /** @type {import('node:net').AddressInfo} */ (server.address());
  return { base: `http://127.0.0.1:${port}`, close: () => new Promise((done) => { server.closeAllConnections(); server.close(done); }) };
}

/** Runs in the page: is the screen at rest, and what stands on it. @param {{ talk: boolean, broken: string[] }} ask @returns {Screen} */
function look({ talk, broken }) {
  const cover = document.getElementById('boot'), shown = (/** @type {Element} */ e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && Number(s.opacity) > 0.05 && r.width > 2 && r.height > 2; };
  const cards = [...document.querySelectorAll('.dk-card[data-phase="in"]')].filter(shown).map((e) => {
    const r = e.getBoundingClientRect();
    return { name: (e.querySelector('h1, h2, h3, [class*="title"]')?.textContent || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48), x: r.x, y: r.y, w: r.width, h: r.height };
  });
  const bad = broken.flatMap((/** @type {string} */ s) => [...document.querySelectorAll(s)].filter(shown).map((e) => `${s}: ${(e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160)}`));
  const moving = !!cover || !!document.querySelector('.pz-cover, .sh-waitcue.on') || !document.querySelector('canvas') || (talk && (!cards.length || !!document.querySelector('.dk-card[data-phase="out"]')));
  return { moving, cards, bad, at: document.querySelector('.dk-bar')?.textContent?.match(/\d+ \/ \d+/)?.[0] ?? '' };
}

/** Waits until nothing is being prepared and the cards have stopped moving, and reads the screen.
 *  @param {Handle} page @param {boolean} talk @param {number} ms @returns {Promise<Screen & { rest: boolean }>} */
async function settled(page, talk, ms) {
  const end = Date.now() + ms;
  let last = '', now = /** @type {Screen} */ ({ moving: true, cards: [], bad: [], at: '' });
  while (Date.now() < end) {
    now = await page.evaluate(look, { talk, broken: BROKEN });
    if (now.bad.length) return { ...now, rest: true };
    const key = JSON.stringify(now.cards.map((c) => [Math.round(c.x), Math.round(c.y), Math.round(c.w), Math.round(c.h)]));
    if (!now.moving && key === last) return { ...now, rest: true };
    last = now.moving ? '' : key;
    await page.waitForTimeout(600);
  }
  return { ...now, rest: false };
}

/** The screen with everything but the figure's canvas hidden: what the figure itself drew. */
async function figureOnly(/** @type {Handle} */ page) {
  const style = await page.addStyleTag({ content: 'body * { visibility: hidden !important; transition: none !important; } body canvas[data-check-figure] { visibility: visible !important; }' }).catch(() => null);
  if (!style) return null;
  await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]; c?.setAttribute('data-check-figure', ''); });
  try { return await page.screenshot({ scale: 'css', timeout: STEP_MS }); } finally { await style.evaluate((/** @type {Element} */ e) => e.remove()); }
}

/** One journey: a page, the steps it takes, and everything that went wrong on the way.
 *  @param {Handle} browser @param {string} browserName @param {Handle} pw @param {string} base @param {Job} job @param {Options} o @param {Result} result */
async function journey(browser, browserName, pw, base, job, o, result) {
  const size = SIZES[/** @type {keyof typeof SIZES} */ (job.size)], tag = `${job.size} ${job.name}`;
  const ua = browserName === 'webkit' || job.size === 'iphone' ? pw.devices[size.device].userAgent : undefined;
  const ctx = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 1, hasTouch: size.touch, ...(ua ? { userAgent: ua } : {}) });
  const page = await ctx.newPage();
  page.setDefaultTimeout(STEP_MS);
  let step = 'opening', loads = 0, pictures = 0;
  const taking = /** @type {Promise<unknown>[]} */ ([]);
  const found = (/** @type {string} */ kind, /** @type {unknown} */ text) => {
    const line = `${kind}: ${String(text).replace(/\s+/g, ' ').slice(0, 300)}`;
    // (one broken shader or one missing file says itself many times: the first, with a count)
    const same = result.faults.find((f) => f.tag === tag && f.line.slice(0, 60) === line.slice(0, 60));
    if (same) { same.times++; return; }
    const f = { tag, step, line, shot: '', times: 1 };
    result.faults.push(f);
    if (pictures++ < 4) { f.shot = join(o.shots, `${browserName}-${result.faults.length}.png`); taking.push(page.screenshot({ path: f.shot }).catch(() => { f.shot = ''; })); }
  };
  page.on('pageerror', (/** @type {Error} */ e) => found('uncaught error', e.stack || e.message));
  page.on('crash', () => found('crash', 'the page crashed'));
  page.on('console', (/** @type {Handle} */ m) => { if (m.type() === 'error' && !isNoise(m.text()) && !mayBeMissing(m.location().url)) found('console error', m.text()); });
  page.on('requestfailed', (/** @type {Handle} */ r) => { const why = r.failure()?.errorText ?? ''; if (!/ERR_ABORTED|cancelled/i.test(why)) found('request failed', `${r.url().replace(base, '')} ${why}`); });
  page.on('response', (/** @type {Handle} */ r) => { if (r.status() >= 400 && !mayBeMissing(r.url())) found('request failed', `${r.url().replace(base, '')} answered ${r.status()}`); });
  // (a request for the page itself: history changes inside the app are not one)
  page.on('request', (/** @type {Handle} */ r) => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) loads++; });
  await page.addInitScript(() => {
    window.print = () => {}; window.open = () => null;
    // (as a browser with no offline worker: the walk reads the build's own files. Playwright's own block hands the app a registration of nothing)
    delete Object.getPrototypeOf(navigator).serviceWorker;
    addEventListener('webglcontextlost', () => { if (document.querySelector('canvas')) console.error('the figure lost its graphics context'); }, true);
  });

  /** Is the figure drawn, and clear of the cards? Null, or what is wrong.
   *  @param {string} label @param {Screen} s @returns {Promise<[string, string] | null>} */
  const figureFault = async (label, s) => {
    const png = await figureOnly(page);
    if (!png) return null;
    const share = figureShares(decodePng(png), s.cards);
    result.shares.push({ tag, label, at: s.at, drawn: +share.drawn.toFixed(4), clear: +share.clear.toFixed(4), cards: s.cards.map((c) => [Math.round(c.x), Math.round(c.y), Math.round(c.w), Math.round(c.h)]) });
    // (a card set in the middle of the screen, a title, a case or a question, is meant to stand over the figure)
    const middle = s.cards.length === 1 && Math.abs(s.cards[0].x + s.cards[0].w / 2 - size.w / 2) < 40 && Math.abs(s.cards[0].y + s.cards[0].h / 2 - size.h / 2) < size.h * 0.12;
    if (share.drawn < BLANK_UNDER) return ['blank figure', `${label}: only ${(share.drawn * 100).toFixed(1)}% of the screen is drawn`];
    if (s.cards.length && !middle && share.clear < CLEAR_UNDER) return ['cards', `the cards cover the figure: ${(share.clear * 100).toFixed(1)}% of the screen shows figure clear of them`];
    return null;
  };
  const faulted = (/** @type {string} */ kind) => result.faults.some((f) => f.tag === tag && f.line.startsWith(kind));
  /** Reads the screen at rest and judges it. `figure`: the figure must be drawn and clear of the cards.
   *  @param {string} label @param {{ talk?: boolean, figure?: boolean, ms?: number }} [how] */
  const check = async (label, { talk = false, figure = true, ms = STEP_MS } = {}) => {
    step = label;
    const t = Date.now();
    let s = await settled(page, talk, ms);
    result.steps.push(`${tag}: ${label}${s.at ? ` (${s.at})` : ''} ${((Date.now() - t) / 1000).toFixed(1)} s`);
    for (const b of s.bad ?? []) found('the app says it broke', b);
    if (!s.rest) { found('stuck', `${label} never came to rest in ${ms / 1000} s${s.cards?.length ? '' : ' (no card up)'}`); return s; }
    for (const c of cardFaults(s.cards, size)) found('cards', c);
    if (!figure || s.bad.length) return s;
    let why = await figureFault(label, s);
    // (a dive or a view still being made reads blank for a moment: only what stays is a fault; once it has, the walk no longer waits on it)
    for (let again = 0; why && again < 6 && !faulted(why[0]); again++) {
      await page.waitForTimeout(3000);
      s = await settled(page, talk, ms);
      why = await figureFault(label, s);
    }
    if (why) found(...why);
    return s;
  };
  const go = (/** @type {string} */ q) => page.goto(`${base}/${q}`, { waitUntil: 'commit', timeout: BOOT_MS });
  try { await job.run({ page, check, found, go }); if (loads > 1) found('reloaded', `the page loaded ${loads} times on its own`); } catch (e) {
    found('stuck', `${step}: ${/** @type {Error} */ (e).message.split('\n')[0]}`);
  } finally {
    await Promise.race([Promise.all(taking), new Promise((r) => setTimeout(r, 10000))]);
    await Promise.race([ctx.close(), new Promise((r) => setTimeout(r, 5000))]);
  }
}

/** `capture=1` draws the full figure a graphics chip would (main.tsx bootLite). @param {Options} o @returns {Job[]} */
export function jobs(o) {
  const free = (/** @type {string} */ size) => async (/** @type {Walk} */ { page, check, go }) => {
    await go('?capture=1');
    await check('first screen', { ms: BOOT_MS });
    for (const view of size === 'iphone' ? ['Circuit', 'Lobule', 'Sinusoid', 'Anatomy'] : []) {
      await page.getByRole('button', { name: view, exact: true }).or(page.getByRole('tab', { name: view, exact: true })).first().click();
      await page.waitForTimeout(1500);
      await check(`${view} view`, { ms: BOOT_MS });
    }
    for (const sheet of ['Tests', 'Treat', 'Search', 'Settings']) {
      await page.getByRole('button', { name: sheet }).first().click();
      await page.waitForTimeout(1200);
      await check(`${sheet} open`, { figure: false });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(600);
    }
  };
  const talk = (/** @type {string} */ id) => async (/** @type {Walk} */ { page, check, go }) => {
    await go(`?script=${id}&capture=1`);
    await check('slide 1', { talk: true, ms: BOOT_MS });
    for (let i = 2; i <= o.slides; i++) {
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(900);
      await check(`press ${i - 1} of Next`, { talk: true });
    }
  };
  return o.sizes.flatMap((size) => [{ size, name: 'free play', run: free(size) }, ...(size === 'iphone' ? o.talks : o.talks.slice(0, 1)).map((id) => ({ size, name: id, run: talk(id) }))]);
}

async function main() {
  const o = parseArgs(process.argv.slice(2)), t0 = Date.now();
  let pw;
  try { pw = createRequire(import.meta.url)('playwright'); } catch { console.error('browser-check: playwright is not installed here (the cloud container has it; elsewhere: npm i -g playwright)'); return 2; }
  const dist = resolve(ROOT, o.dist);
  if (!o.url && !existsSync(join(dist, 'index.html'))) { console.error(`browser-check: no built app at ${dist} (npm run build makes it)`); return 2; }
  const server = o.url ? { base: o.url, close: async () => {} } : await serve(dist);
  mkdirSync(o.shots, { recursive: true });
  const result = /** @type {Result} */ ({ browser: o.browser, faults: [], steps: [], shares: [] });
  const queue = jobs(o), total = queue.length, lanes = o.lanes || Math.max(1, Math.min(3, availableParallelism() - 1));
  const browsers = /** @type {Handle[]} */ ([]);
  let done = 0;
  const cap = setTimeout(() => { console.error(`browser-check: FAILED: still running after ${o.cap} s (--cap), ${done} of ${total} walks finished, ${result.faults.length} fault(s) so far`); for (const f of result.faults) console.error(`  ${f.tag} [${f.step}] ${f.line}`); process.exit(1); }, o.cap * 1000);
  try {
    await Promise.all(Array.from({ length: Math.min(lanes, total) }, async () => {
      let browser;
      try { browser = await pw[o.browser].launch(o.browser === 'chromium' ? { args: ['--enable-unsafe-swiftshader'] } : {}); } catch (e) { throw new Error(`${o.browser} did not start: ${/** @type {Error} */ (e).message.split('\n')[0]}`); }
      browsers.push(browser);
      for (let job = queue.shift(); job; job = queue.shift()) {
        const at = Date.now();
        await journey(browser, o.browser, pw, server.base, job, o, result);
        done++;
        console.log(`[${String(Math.round((Date.now() - t0) / 1000)).padStart(3)} s] ${job.size} ${job.name}: ${((Date.now() - at) / 1000).toFixed(0)} s, ${result.faults.filter((f) => f.tag === `${job.size} ${job.name}`).length} fault(s)`);
      }
    }));
  } catch (e) { console.error(`browser-check: ${/** @type {Error} */ (e).message}`); return 2; } finally {
    clearTimeout(cap);
    await Promise.all(browsers.map((b) => b.close().catch(() => undefined)));
    await server.close();
    if (o.json) writeFileSync(o.json, `${JSON.stringify(result, null, 1)}\n`);
  }
  const lines = result.faults.map((f) => `FAULT ${f.tag} [${f.step}] ${f.line}${f.times > 1 ? ` (x${f.times})` : ''}`);
  for (const [i, line] of lines.entries()) console.log(`${line}${result.faults[i].shot ? `\n      picture: ${result.faults[i].shot}` : ''}`);
  const tally = `browser-check (${o.browser}): ${total} walks, ${result.steps.length} screens judged, ${result.faults.length} fault(s), ${((Date.now() - t0) / 1000).toFixed(0)} s`;
  console.log(tally);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${tally}\n\n${lines.map((l) => `- ${l}`).join('\n')}\n`);
  return result.faults.length ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main().then((c) => process.exit(c), (e) => { console.error(e); process.exit(2); });
