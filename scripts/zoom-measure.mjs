#!/usr/bin/env node
// Measures every zoomable card of every deck, at rest against zoomed with the real-size swap on (card-zoom-settle.ts), in WebKit (Playwright's WebKit on a Mac, or Safari through safaridriver when asked).
//   node scripts/zoom-measure.mjs --base http://127.0.0.1:5173 [--sizes mac,ipad] [--decks lobule,prehepatic] [--out /tmp/zoom] [--browser webkit|safari]
// For each stop of each talk and each card: zoom with the swap OFF (window.__laidZoom = false: the scale the glide ends on), then ON (true). Writes one JSON line per card and a summary: how many cards the swap
// laid out ('ok'), why the others stayed a scale (body[data-zoom-laid]), and the largest offset between the swapped card's rect and the scale's rect, at once and 0.5 s later.
import { createRequire } from 'node:module';
import { writeFileSync, appendFileSync, readFileSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]]] : a), []));
const SIZES = { mac: [1440, 900], 'mac-short': [1440, 780], ipad: [1180, 820] };
const sizes = (args.sizes ?? 'mac,mac-short,ipad').split(','), base = args.base ?? 'http://127.0.0.1:5173', out = args.out ?? '/tmp/zoom';
const require = createRequire(import.meta.url);
const { webkit } = require('playwright');
const decks = JSON.parse(readFileSync(new URL('./zoom-decks.json', import.meta.url), 'utf8'));
const wanted = args.decks ? args.decks.split(',') : null;
const CARDS = ".dk-card[data-card]:not([data-phase='out'])";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(page, fn, ms) { const t = Date.now() + ms; while (Date.now() < t) { if (await page.evaluate(fn)) return true; await sleep(100); } return false; }
const rect = (page, i) => page.evaluate(([sel, k]) => { const c = [...document.querySelectorAll(sel)][k]; if (!c) return null; const b = c.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map((x) => Math.round(x * 10) / 10); }, [CARDS, i]);
const click = (page, i) => page.evaluate(([sel, k]) => { const c = [...document.querySelectorAll(sel)][k]; c?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }, [CARDS, i]);
const rows = [];
const browser = await webkit.launch();
for (const size of sizes) {
  const [w, h] = SIZES[size];
  const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
  for (const [deck, n] of decks) {
    if (wanted && !wanted.includes(deck)) continue;
    try {
      await page.goto(`${base}/?layout&script=${deck}&slide=1`);
      await until(page, "document.querySelectorAll('.dk-card[data-card]').length > 0", 90000); await sleep(1500);
      for (let k = 0; k < n + 2; k++) {
        const ctr = await page.evaluate(() => { const t = document.body.innerText.match(/(\d+) \/ (\d+)/); return t ? [+t[1], +t[2]] : null; });
        await until(page, "![...document.querySelectorAll('.dk-card[data-card]')].some(c => c.getAttribute('data-phase'))", 8000); await sleep(350);
        const cards = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((c, i) => [i, c.getAttribute('data-card')]), CARDS);
        for (const [i, kind] of cards) {
          const r = { size, deck, stop: ctr?.[0] ?? k + 1, card: kind };
          for (const laid of [false, true]) {
            await page.evaluate((v) => { window.__laidZoom = v; }, laid);
            await click(page, i);
            if (!(await until(page, "document.body.dataset.cardZoom === 'up'", 4000))) { r.result = 'nozoom'; break; }
            await sleep(150); const why = await page.evaluate(() => document.body.dataset.zoomLaid ?? null); const a = await rect(page, i); await sleep(laid ? 500 : 0); const b = await rect(page, i);
            if (laid) { r.laid = a; r.laid2 = b; r.result = why; } else { r.scale = a; }
            await click(page, i); await until(page, 'document.body.dataset.cardZoom === undefined', 4000); await sleep(150);
          }
          if (r.laid && r.scale) r.offset = Math.max(...r.laid.map((v, j) => Math.abs(v - r.scale[j])), ...r.laid2.map((v, j) => Math.abs(v - r.scale[j])));
          rows.push(r); appendFileSync(`${out}-${size}.jsonl`, JSON.stringify(r) + '\n');
        }
        if (ctr && ctr[0] >= ctr[1]) break;
        await page.keyboard.press('ArrowRight'); await sleep(400);
      }
    } catch (e) { const r = { size, deck, error: String(e.message ?? e).slice(0, 200) }; rows.push(r); appendFileSync(`${out}-${size}.jsonl`, JSON.stringify(r) + '\n'); }
  }
  await page.close();
}
await browser.close();
const tally = {}; let worst = 0;
for (const r of rows) { const k = r.error ? 'error' : (r.result ?? 'none').split(':').slice(0, 1)[0]; tally[`${r.size} ${k}`] = (tally[`${r.size} ${k}`] ?? 0) + 1; if (r.offset > worst) worst = r.offset; }
const summary = { cards: rows.length, tally, worstOffsetPx: worst };
writeFileSync(`${out}-summary.json`, JSON.stringify(summary, null, 1)); console.log(JSON.stringify(summary, null, 1));
