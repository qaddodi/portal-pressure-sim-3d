#!/usr/bin/env node
// Measures every zoomable card of every talk in real Safari on a Mac, at rest against zoomed, with the real-size swap off and on (cards/card-zoom-settle.ts). No packages: it starts
// `safaridriver` (macOS ships it; `safaridriver --enable` once) and speaks WebDriver over fetch, so it runs from a copy in /tmp and leaves nothing behind.
//   node zoom-measure.mjs [--base https://qaddodi.github.io/portal-pressure-sim-3d/preview] [--sizes mac,mac-short] [--decks lobule,ascites] [--out /tmp/zoom] [--port 4447]
// For each stop of each talk and each live card: zoom with the swap off (window.__laidZoom = false: the scale the glide ends on) and read the card's rect; then on (true) and read it at once and
// 0.6 s later, with body[data-zoom-laid] ('ok', or why the card stayed a scale). A row per card goes to <out>-<size>.jsonl; the summary (<out>-summary.json) counts the cards laid out and the
// others by reason, and gives the largest offset in px between the swapped card and the scale's card (0 is the pass: the swap neither moves nor resizes a card, and nothing slides).
import { spawn } from 'node:child_process';
import { writeFileSync, appendFileSync } from 'node:fs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]]] : a), /** @type {string[][]} */ ([])));
const SIZES = { mac: [1440, 900], 'mac-short': [1440, 780], 'mac-air': [1470, 860], ipad: [1180, 820] };
// (every talk and its stop count, 4 Dec 2026: tests/core-walk.ts ALL_TALKS)
/** @type {[string, number][]} */
const DECKS = [['circulation', 11], ['hvpg', 17], ['stiffness', 19], ['varices', 15], ['carvedilol', 17], ['variceal-bleed', 21], ['next-bleed', 12], ['tips-candidacy', 15],
  ['tips-complete', 25], ['ascites', 25], ['encephalopathy', 15], ['recompensation', 15], ['albumin', 15], ['budd-chiari', 14], ['cause-treated', 16], ['choose-treatment', 14],
  ['circuit', 12], ['day', 9], ['doppler', 14], ['endoscopy', 9], ['gastric-varices', 19], ['hyperdynamic', 12], ['kidney', 12], ['landmark-trials', 19],
  ['lobule', 16], ['masld', 14], ['meso-rex', 12], ['ncph', 15], ['outflow', 12], ['pregnancy', 10], ['prehepatic', 22], ['same-gradient', 9],
  ['sites', 14], ['ten-years', 24], ['tipping', 12], ['tips-doppler', 13], ['treatment', 16], ['two-inflows', 13], ['two-lesions', 11], ['where-resistance', 13]];
const sizes = (args.sizes ?? 'mac').split(','), base = (args.base ?? 'https://qaddodi.github.io/portal-pressure-sim-3d/preview').replace(/\/$/, '');
const out = args.out ?? '/tmp/zoom', port = +(args.port ?? 4447), wanted = args.decks ? args.decks.split(',') : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const driver = spawn('safaridriver', ['-p', String(port)], { stdio: 'ignore' });
// (every call has a time limit: a Safari that waits on Allow Remote Automation never answers the new-session call, 4 Dec)
const wd = async (method, path, body, ms = 120000) => {
  const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(ms) });
  const j = await r.json();
  if (j.value && j.value.error) throw new Error(`${j.value.error}: ${j.value.message}`);
  return j.value;
};
let sid = null;
for (let i = 0; i < 8 && !sid; i++) { try { sid = (await wd('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } }, 30000)).sessionId; } catch { await sleep(250); } }
if (!sid) { driver.kill(); console.error('safaridriver did not start a session (Safari > Develop > Allow Remote Automation, or `safaridriver --enable`)'); process.exit(2); }
const js = (src, ...a) => wd('POST', `/session/${sid}/execute/sync`, { script: src, args: a });
const until = async (src, ms) => { const t = Date.now() + ms; while (Date.now() < t) { if (await js(src)) return true; await sleep(100); } return false; };
const SEL = ".dk-card[data-card]:not([data-phase='out'])";
const RECT = `const c=[...document.querySelectorAll(arguments[0])][arguments[1]]; if(!c) return null; const b=c.getBoundingClientRect(); return [b.left,b.top,b.width,b.height].map(x=>Math.round(x*10)/10)`;
const CLICK = `const c=[...document.querySelectorAll(arguments[0])][arguments[1]]; if(!c) return false; c.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})); return true`;
/** @typedef {number[] | null} Box */
/** @typedef {{ size: string, deck: string, stop?: number, card?: string, result?: string, error?: string, offset: number, homeOffset: number }} Measured */

/** @typedef {Measured & { rest?: Box, scale?: number[], laid?: number[], laid2?: number[], home?: number[] }} Row */
const rows = /** @type {Row[]} */ ([]);
try {
  for (const size of sizes) {
    const [w, h] = SIZES[size];
    await wd('POST', `/session/${sid}/window/rect`, { width: w, height: h });
    // (the window's rect includes Safari's own bars: grow it until the page itself is w x h)
    for (let i = 0; i < 3; i++) { const [iw, ih] = await js('return [innerWidth, innerHeight]'); if (iw === w && ih === h) break; await wd('POST', `/session/${sid}/window/rect`, { width: w + (w - iw), height: h + (h - ih) }); }
    for (const [deck, n] of DECKS) {
      if (wanted && !wanted.includes(deck)) continue;
      try {
        await wd('POST', `/session/${sid}/url`, { url: `${base}/?layout&script=${deck}&slide=1` });
        await until("return document.querySelectorAll('.dk-card[data-card]').length > 0", 90000); await sleep(1500);
        for (let k = 0; k < n + 2; k++) {
          const ctr = await js("const t=document.body.innerText.match(/(\\d+) \\/ (\\d+)/); return t?[+t[1],+t[2]]:null");
          await until("return ![...document.querySelectorAll('.dk-card[data-card]')].some(c => c.getAttribute('data-phase'))", 8000); await sleep(350);
          const cards = await js('return [...document.querySelectorAll(arguments[0])].map((c,i)=>[i,c.getAttribute("data-card")])', SEL);
          for (const [i, kind] of cards) {
            const r = /** @type {Row} */ ({ size, deck, stop: ctr?.[0] ?? k + 1, card: kind });
            r.rest = await js(RECT, SEL, i);
            for (const laid of [false, true]) {
              await js('window.__laidZoom = arguments[0]', laid);
              await js(CLICK, SEL, i);
              if (!(await until("return document.body.dataset.cardZoom === 'up'", 4000))) { r.result = 'nozoom'; break; }
              await sleep(150);
              const why = await js('return document.body.dataset.zoomLaid ?? null'), a = await js(RECT, SEL, i);
              if (laid) { await sleep(600); r.laid = a; r.laid2 = await js(RECT, SEL, i); r.result = why; } else r.scale = a;
              await js(CLICK, SEL, i); await until('return document.body.dataset.cardZoom === undefined', 4000); await sleep(150);
            }
            r.home = await js(RECT, SEL, i);
            if (r.laid && r.scale) r.offset = Math.max(...[r.laid, r.laid2].flatMap((b) => /** @type {number[]} */ (b).map((v, j) => Math.abs(v - /** @type {number[]} */ (r.scale)[j]))));
            if (r.rest && r.home) r.homeOffset = Math.max(...r.home.map((v, j) => Math.abs(v - /** @type {number[]} */ (r.rest)[j])));
            rows.push(r); appendFileSync(`${out}-${size}.jsonl`, JSON.stringify(r) + '\n');
          }
          if (ctr && ctr[0] >= ctr[1]) break;
          await js("window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',code:'ArrowRight',bubbles:true,cancelable:true}))"); await sleep(400);
        }
      } catch (e) { const r = /** @type {Row} */ ({ size, deck, error: String(/** @type {Error} */ (e).message ?? e).slice(0, 200) }); rows.push(r);
        appendFileSync(`${out}-${size}.jsonl`, JSON.stringify(r) + '\n'); }
    }
  }
} finally {
  await wd('DELETE', `/session/${sid}`).catch(() => {}); driver.kill();
}
const tally = {}; let worst = 0, worstOk = 0, worstHome = 0;
for (const r of rows) {
  const k = r.error ? 'error' : (r.result ?? 'none').split(':')[0]; tally[`${r.size} ${k}`] = (tally[`${r.size} ${k}`] ?? 0) + 1;
  if (r.offset > worst) worst = r.offset; if (r.result === 'ok' && r.offset > worstOk) worstOk = r.offset; if (r.homeOffset > worstHome) worstHome = r.homeOffset;
}
const summary = { cards: rows.length, tally, worstOffsetPx: worst, worstLaidOffsetPx: worstOk, worstHomeOffsetPx: worstHome };
writeFileSync(`${out}-summary.json`, JSON.stringify(summary, null, 1)); console.log(JSON.stringify(summary, null, 1));
