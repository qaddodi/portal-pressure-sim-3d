// Text on glass, measured on the real render (19 Dec review G-2, R6): boot the capture page, hide every word, photograph the glass, and read the true backdrop under each word.
// `node scripts/glass-contrast.mjs [--url http://127.0.0.1:5199/] [--device iphone|mac] [--look dark] [--contrast-more]`. Needs a served app and a headless browser: the owner's OK, never a CI job. Exit 1 when a word is under 4.5:1.
import { createRequire } from 'node:module';
import { decodePng } from './png-lite.mjs';
const require = createRequire(new URL('../package.json', import.meta.url));
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const base = arg('url', 'http://127.0.0.1:5199/'), device = arg('device', 'iphone'), looks = arg('look', 'light,dark').split(',');
const D = { iphone: [402, 874, 3, true], mac: [1440, 900, 1, false] }[device];
const NEED = 4.5;
const TARGETS = [{ id: 'body-pressure', preset: 'healthy', view: 'anatomic', orbitDeg: 0, panel: 'pressure', chevrons: false }];

const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const Y = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// every word inside glass, its box and ink (HTML text only: chart words in SVG carry their own halo)
const COLLECT = `(() => { const out = [], seen = new Set();
  // (a chart's halo words are drawn in the page's own surface colours: they are outlines, not words to read)
  const skip = ['--surface', '--bg'].map((v) => { const p = document.createElement('i'); p.style.color = 'var(' + v + ')'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; });
  for (const g of document.querySelectorAll('[data-glass],.dk-bar,.vdock')) { const w = document.createTreeWalker(g, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (!n.textContent.trim() || seen.has(n) || n.parentElement instanceof SVGElement) continue; seen.add(n);
      const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width < 4 || b.height < 4 || b.bottom < 0 || b.top > innerHeight) continue;
      let vis = true, a = n.parentElement; while (a && a !== document.body) { const c = getComputedStyle(a); if (c.visibility === 'hidden' || +c.opacity < 0.5 || c.display === 'none') { vis = false; break; } a = a.parentElement; }
      if (vis && !skip.includes(getComputedStyle(n.parentElement).color)) out.push({ t: n.textContent.trim().slice(0, 24), x: b.x, y: b.y, w: b.width, h: b.height, c: getComputedStyle(n.parentElement).color }); } }
  return out; })()`;
const HIDE = '*{color:transparent !important;text-shadow:none !important;-webkit-text-fill-color:transparent !important;-webkit-text-stroke:0 !important;paint-order:normal !important} svg text,svg tspan{fill:transparent !important;stroke:transparent !important}';

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader', '--no-sandbox'] });
let worst = 99; const bad = [];
for (const look of looks) {
  const page = await (await browser.newContext({ viewport: { width: D[0], height: D[1] }, deviceScaleFactor: D[2], serviceWorkers: 'block', hasTouch: D[3], isMobile: D[3] })).newPage();
  if (process.argv.includes('--contrast-more')) await page.emulateMedia({ contrast: 'more' });
  await page.goto(`${base}?capture&snapshot&look=${look}&preset=healthy&chevrons=0`, { waitUntil: 'load', timeout: 300000 });
  await page.waitForFunction(() => !!window.__snapshot, null, { timeout: 300000, polling: 500 });
  await page.evaluate(() => window.__snapshot.ready);
  for (const t of TARGETS) {
    const ticket = await page.evaluate(([x, lk]) => window.__snapshot.prepare({ ...x, look: lk }), [t, look]);
    const words = await page.evaluate(COLLECT);
    await page.addStyleTag({ content: HIDE });
    const shot = await page.screenshot({ scale: 'device' }); if (process.env.SHOT) (await import('node:fs')).writeFileSync(process.env.SHOT, shot); const img = decodePng(shot);
    for (const w of words) {
      const m = w.c.match(/rgba?\(([^)]+)\)/); if (!m) continue;
      const [r, g, b] = m[1].split(/[ ,/]+/).map(Number), ink = Y(r, g, b), ys = [];
      const x0 = Math.max(0, Math.round(w.x * D[2])), x1 = Math.min(img.w - 1, Math.round((w.x + w.w) * D[2])), y0 = Math.max(0, Math.round(w.y * D[2])), y1 = Math.min(img.h - 1, Math.round((w.y + w.h) * D[2]));
      for (let y = y0; y <= y1; y += 2) for (let x = x0; x <= x1; x += 2) { const i = (y * img.w + x) * 4; ys.push(Y(img.data[i], img.data[i + 1], img.data[i + 2])); }
      if (!ys.length) continue; ys.sort((a, b) => a - b);
      // the backdrop pixel with the least contrast to the ink: the brightest tenth for light ink, the darkest for dark
      const c = cr(ink, ink > 0.3 ? ys[Math.floor(ys.length * 0.9)] : ys[Math.floor(ys.length * 0.1)]);
      worst = Math.min(worst, c); if (c < NEED) bad.push(`${look} ${t.id} "${w.t}" ${c.toFixed(2)}`);
    }
    await page.evaluate((k) => window.__snapshot.release(k), ticket);
  }
}
await browser.close();
console.log(`lowest text contrast on glass: ${worst.toFixed(2)}:1 (need ${NEED})`);
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
