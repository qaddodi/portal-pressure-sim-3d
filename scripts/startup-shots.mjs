// @ts-check
// The cover's first paint at one size, drawn by the browser from index.html itself (the veins still empty, no percent), for scripts/startup-images.py.
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
/** @type {{ file: string; width: number; height: number; scale: number; look: string; bottom: number }[]} */
const jobs = JSON.parse(readFileSync(process.argv[2] ?? '', 'utf8'));

// The page as it stands before any code of the app runs: the look script in the head stays (it paints the saved look), every script after it goes.
let n = 0;
const page = readFileSync(join(ROOT, 'index.html'), 'utf8')
  .replace(/<script[\s\S]*?<\/script>/g, (s) => (n++ === 0 ? s : ''))
  .replace('<div id="boot" ', '<div id="boot" data-name="1" ')
  .replace('</head>', '<style>#boot .boot-row { display: none; } * { transition: none !important; animation: none !important; }</style></head>');
// (served over http: a file page may not load its own fonts)
const TYPES = /** @type {Record<string, string>} */ ({ '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' });
const server = createServer((req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
  if (path === '/') { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(page); return; }
  try { const body = readFileSync(join(ROOT, 'public', join('/', path))); res.setHeader('content-type', TYPES[extname(path)] ?? 'application/octet-stream'); res.end(body); }
  catch { res.statusCode = 404; res.end(); }
});
await new Promise((done) => server.listen(0, '127.0.0.1', () => done(undefined)));
const address = `http://127.0.0.1:${/** @type {import('node:net').AddressInfo} */ (server.address()).port}/`;

const browser = await chromium.launch();
try {
  for (const j of jobs) {
    const context = await browser.newContext({ viewport: { width: j.width, height: j.height }, deviceScaleFactor: j.scale, colorScheme: j.look === 'dark' ? 'dark' : 'light' });
    await context.addInitScript((/** @type {string} */ look) => localStorage.setItem('pps3d.settings.v1', JSON.stringify({ look, lookChosen: true })), j.look);
    const tab = await context.newPage();
    const cdp = await context.newCDPSession(tab);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: j.bottom } });
    await tab.goto(address);
    // (in the faces the cover's own words are set in)
    const faces = await tab.evaluate(() => Promise.all(['.boot-name', '.boot-by'].map((q) => {
      const s = getComputedStyle(/** @type {Element} */ (document.querySelector(q)));
      return document.fonts.load(`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`);
    })).then((l) => l.map((x) => x.length)));
    if (faces.some((/** @type {number} */ n) => !n)) throw new Error(`startup-shots: a face did not load (${faces.join(', ')})`);
    await tab.screenshot({ path: j.file });
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
