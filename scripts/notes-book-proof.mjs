#!/usr/bin/env node
// The Complete Book against its talks (menu › Complete Book; tests/notes-book.test.ts checks what each chapter is made from, this checks the pages): each talk's own Print notes PDF and the book
// of those talks are made by the app headless from the same figures, each page drawn at 100 dpi, and the book's pages compared with the talks' pages, one by one, pixel for pixel.
//   node scripts/notes-book-proof.mjs <talk ids...> --figures <dir>/ [--out <dir>/] [--port 5215]
// <dir>/<id>.json is {block: svg} (notes-pages.mjs keeps them in os tmpdir/notes-pages-cache/<commit>/). Needs a browser and poppler's pdftoppm. Exits 1 when any page differs.
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { startServer } from './notes-proof/server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const VALUED = new Set(['--figures', '--out', '--port']);
const ids = argv.filter((a, i) => !a.startsWith('--') && !VALUED.has(argv[i - 1]));
const slash = (d) => (d.endsWith('/') ? d : `${d}/`);
const figDir = opt('figures', ''), out = slash(opt('out', 'notes-book-proof-out'));
if (!ids.length || !figDir) { console.error('usage: node scripts/notes-book-proof.mjs <talk ids...> --figures <dir>/ [--out <dir>/]'); process.exit(2); }
mkdirSync(out, { recursive: true });

const srv = await startServer({ port: Number(opt('port', 5215)) });
const browser = await chromium.launch();
const pdfs = /** @type {Record<string, string>} */ ({});
try {
  const figs = Object.fromEntries(ids.map((id) => [id, JSON.parse(readFileSync(`${slash(figDir)}${id}.json`, 'utf8'))]));
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1, locale: 'en-US', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (/\[notes\] PDF|no PDF made/.test(m.text())) console.log(m.text().slice(0, 300)); });
  await page.goto(`${srv.base}__proof/blank.html`);
  const got = await page.evaluate(async ([talks, shots]) => {
    await import(/** @type {string} */ ('/src/boot/started.ts'));
    const { loadDeck } = await /** @type {Promise<typeof import('../src/ui/deck/deck-of.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/deck-of.ts')));
    const { makeNotesPdf, makePartsPdf } = await /** @type {Promise<typeof import('../src/ui/deck/notes-pdf.ts')>} */ (import(/** @type {string} */ ('/src/ui/deck/notes-pdf.ts')));
    const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
    const res = {};
    for (const t of talks) { const m = await makeNotesPdf(loadDeck(t), window, new Map(Object.entries(shots[t])), { progress() {} }); res[t] = m && b64(m.bytes); }
    const book = await makePartsPdf(talks.map((t) => ({ deck: loadDeck(t), figures: new Map(Object.entries(shots[t])) })), window, { progress() {}, talk: 'book', title: 'book proof' });
    res.book = book && b64(book.bytes);
    return res;
  }, [ids, figs]);
  for (const [k, v] of Object.entries(got)) {
    if (!v) throw new Error(`${k}: no PDF made`);
    pdfs[k] = `${out}${k}.pdf`; writeFileSync(pdfs[k], Buffer.from(v, 'base64'));
  }
} finally { await browser.close(); await srv.close(); }

const raster = (pdf, base) => { if (spawnSync('pdftoppm', ['-png', '-r', '100', pdf, base]).status) throw new Error(`pdftoppm ${pdf}`); return readdirSync(out).filter((f) => f.startsWith(`${base.split('/').pop()}-`) && f.endsWith('.png')).sort().map((f) => `${out}${f}`); };
const talkPages = ids.flatMap((id) => raster(pdfs[id], `${out}talk-${id}`).map((f, i) => ({ id, n: i + 1, f })));
const bookPages = raster(pdfs.book, `${out}book`);
let bad = 0;
console.log(`book: ${bookPages.length} pages; talks: ${talkPages.length} pages (${ids.map((id) => `${id} ${talkPages.filter((p) => p.id === id).length}`).join(', ')})`);
if (bookPages.length !== talkPages.length) { console.log('FAIL: the book has not the talks\' pages'); bad++; }
for (let i = 0; i < Math.min(bookPages.length, talkPages.length); i++) {
  const same = Buffer.compare(readFileSync(bookPages[i]), readFileSync(talkPages[i].f)) === 0;
  if (!same) { bad++; console.log(`DIFF book page ${i + 1} vs ${talkPages[i].id} page ${talkPages[i].n}`); }
}
console.log(bad ? `FAIL: ${bad} page(s) differ` : `PASS: every book page is its talk's page, pixel for pixel`);
writeFileSync(`${out}result.json`, JSON.stringify({ ids, pdfs, book: bookPages.length, talks: talkPages.length, bad }, null, 1));
process.exit(bad ? 1 : 0);
