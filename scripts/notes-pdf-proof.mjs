#!/usr/bin/env node
// The PDF the app itself makes for Print notes (src/ui/deck/notes-pdf.ts: every letter set as text in the PDF's own fonts), made headless from figures drawn earlier, so its fonts and glyphs can be read
// (pdffonts, pdftotext) and its pages looked at. scripts/notes-pages.mjs photographs Chromium's own print of the notes; this is the file a reader of the app gets.
//   node scripts/notes-pdf-proof.mjs <talk ids...> --figures <dir>/ [--out <dir>/] [--port 5214]
// <dir>/<id>.json is {block: svg}, as notes-pages.mjs keeps them in its cache (os tmpdir/notes-pages-cache/<commit>/) and notes-proof.mjs in its figures/ folder. Needs a browser: the owner's OK.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { startServer } from './notes-proof/server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const VALUED = new Set(['--figures', '--out', '--port']);
const ids = argv.filter((a, i) => !a.startsWith('--') && !VALUED.has(argv[i - 1]));
const slash = (d) => (d.endsWith('/') ? d : `${d}/`);
const figDir = opt('figures', ''), out = slash(opt('out', 'notes-pdf-proof-out'));
if (!ids.length || !figDir) { console.error('usage: node scripts/notes-pdf-proof.mjs <talk ids...> --figures <dir>/ [--out <dir>/] [--port 5214]'); process.exit(2); }
mkdirSync(out, { recursive: true });

const srv = await startServer({ port: Number(opt('port', 5214)) });
const browser = await chromium.launch();
let failed = 0;
try {
  for (const id of ids) {
    const figs = JSON.parse(readFileSync(`${slash(figDir)}${id}.json`, 'utf8'));
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1, locale: 'en-US', serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (/\[notes\] PDF|no PDF made/.test(m.text())) console.log(`${id}: ${m.text().slice(0, 300)}`); });
    await page.goto(`${srv.base}__proof/blank.html`);
    const b64 = await page.evaluate(async ([deckId, shots]) => {
      await import(/** @type {string} */ ('/src/boot/started.ts'));
      const { loadDeck } = await /** @type {Promise<typeof import('../src/ui/deck/deck-of.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/deck-of.ts')));
      const { makeNotesPdf } = await /** @type {Promise<typeof import('../src/ui/deck/notes-pdf.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-pdf.ts')));
      const made = await makeNotesPdf(loadDeck(deckId), window, new Map(Object.entries(shots)), { progress() {} });
      if (!made) return null;
      let s = ''; const u = made.bytes;
      for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
      return btoa(s);
    }, [id, figs]);
    if (!b64) { console.log(`${id}: no PDF made`); failed++; } else { writeFileSync(`${out}${id}-app-letter.pdf`, Buffer.from(b64, 'base64')); console.log(`${id}: ${out}${id}-app-letter.pdf`); }
    await ctx.close();
  }
} finally { await browser.close(); await srv.close(); }
process.exit(failed ? 1 : 0);
