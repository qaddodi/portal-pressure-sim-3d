#!/usr/bin/env node
// How long a slide's cards take to come in after the press, with a slow face (16 Dec 2026, "slide cards arrive late on iPhone").
// Opens a talk in the no-GPU layout page at a phone size, reads slide 1, presses to the named slide and prints the layer's own arrival line (?perf's "slide changes", cards/arrival-timing.ts):
// ms to the cards on the page, ms to the cards let in, and which gate held them or whether a give-up let them in. One face file can be made slow, as it is on a poor link.
//   node scripts/arrival-probe.mjs <talk> <slide id> [--font stix-two-math] [--delay 9000] [--read 11000] [--ahead] [--budget 1500] [--size 440x736]
//   --delay   ms the named font file is held before it is served (default 0)      --read    ms the first slide is read before the press (default 3000)
//   --ahead   run the background face loader (src/boot/fonts-ahead.ts) at once    --budget  exit 1 when the cards are let in later than this (ms)
// The circulation talk's sinusoid wall slide draws an equation in STIX Two Math: `circulation wall --delay 9000` takes 8.7 s, with `--ahead --read 11000` 0.4 s.
// A headless run, layout only, no GPU, no pictures (the owner's OK of 13 Dec stands: "Don't ask me to run something just do it if you have to").
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, dflt) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : dflt);
const [talk, slide] = args;
if (!talk || !slide || talk.startsWith('--')) { console.error('usage: node scripts/arrival-probe.mjs <talk> <slide id> [--font name --delay ms --read ms --ahead --budget ms --size WxH]'); process.exit(2); }
const font = opt('font', 'stix-two-math'), delay = Number(opt('delay', '0')), readMs = Number(opt('read', '3000')), budget = Number(opt('budget', '0'));
const [w, h] = opt('size', '440x736').split('x').map(Number);

const { chromium } = createRequire(resolve(ROOT, 'package.json'))('playwright');
const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href);
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-webgl', '--disable-webgl2'] });
let result = null;
try {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true });
  const p = await ctx.newPage();
  const asked = [], t00 = Date.now();
  await p.route(/\/fonts\/.*\.woff2/, async (r) => {
    const name = r.request().url().split('/').pop();
    asked.push(`${name}@${Date.now() - t00}`);
    if (name.includes(font) && delay > 0) await new Promise((f) => setTimeout(f, delay));
    await r.continue();
  });
  p.on('pageerror', (e) => console.error('page error', String(e.message).slice(0, 160)));
  await p.goto(`${base}/?layout&script=${talk}&slide=1`, { waitUntil: 'commit', timeout: 90000 });
  await p.waitForFunction(() => document.querySelectorAll('.dk-card[data-phase="in"]').length > 0, null, { timeout: 180000, polling: 200 });
  if (args.includes('--ahead')) await p.evaluate(() => /** @type {Promise<typeof import('../src/boot/fonts-ahead.ts')>} */ (import(/** @type {string} */ ('/src/boot/fonts-ahead.ts'))).then((m) => {
    m.fontsAhead(); }));
  await p.waitForTimeout(readMs);
  result = await p.evaluate(async (slideId) => {
    const { useUi } = await /** @type {Promise<typeof import('../src/ui/ui-store.ts')>} */ (import(/** @type {string} */ ('/src/ui/ui-store.ts'))), s = useUi.getState();
    const k = s.stops.findIndex((x) => x.kind === 'slide' && x.slide.id === slideId);
    if (k < 0) return { error: `no slide ${slideId} in the talk` };
    const t0 = performance.now();
    s.go(k);
    let landed = null;
    for (let i = 0; i < 400 && landed === null; i++) {
      await new Promise((f) => setTimeout(f, 50));
      const cards = [...document.querySelectorAll('.dk-card[data-card]')];
      if (cards.length && cards.every((c) => c.getAttribute('data-phase') === 'in')) landed = Math.round(performance.now() - t0);
    }
    const { arrivalLines } = await /** @type {Promise<typeof import('../src/ui/cards/arrival-timing.ts')>} */ (import(/** @type {string} */ ('/src/ui/cards/arrival-timing.ts')));
    return { landed, lines: arrivalLines().filter((l) => l.includes(slideId)), fonts: document.fonts.status };
  }, slide);
  console.log(`${talk}/${slide} ${w}x${h}, ${font} held ${delay} ms, slide 1 read ${readMs} ms${args.includes('--ahead') ? ', faces read ahead' : ''}`);
  console.log(result.error ?? `cards in ${result.landed} ms after the press\n${result.lines.join('\n')}\nfont requests: ${asked.join(', ')}`);
} finally { await browser.close(); await server.close(); }
if (result?.error || (budget && (result?.landed ?? Infinity) > budget)) { console.error(result?.error ?? `over the budget of ${budget} ms`); process.exit(1); }
