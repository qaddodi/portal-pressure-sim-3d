#!/usr/bin/env node
// @ts-check
// Print notes in headless Chromium, for notes.yml. `--stale [--shard i/n]` names the talks to print again; `--shard i/n --have printed --out printed-new` prints them.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, codeKey, talkGroups } from './notes-talks.mjs';

/** @param {string} dir @param {{ id: string, key: string }} talk @param {string} code */
export function isStale(dir, talk, code) {
  try {
    const made = JSON.parse(readFileSync(join(dir, `${talk.id}.json`), 'utf8'));
    // (one printed without a figure is printed again at the next run)
    return made.key !== talk.key || made.code !== code || !!made.missed?.length || !existsSync(join(dir, `${talk.id}.pdf`));
  } catch { return true; }
}

/** The i-th of n shares. @template T @param {T[]} list @param {string | undefined} shard "i/n" */
export const shareOf = (list, shard) => { if (!shard) return list; const [i, n] = shard.split('/').map(Number); return list.filter((_, k) => k % n === i); };

// (the PDF sets each letter where the page laid it, so the page may not round letters to whole pixels, as headless Linux does)
export const TRUE_TYPE = ['--font-render-hinting=none'];
const PORT = 4318;
async function serve() {
  const vite = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 120; i++) {
    await new Promise((ok) => setTimeout(ok, 500));
    if (await fetch(`http://localhost:${PORT}/`).then((r) => r.ok, () => false)) return vite;
  }
  vite.kill();
  throw new Error('the built app was not served');
}

/** One talk's PDF, and the figures it was printed without. @param {any} browser @param {string} id */
async function print(browser, id) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  /** @type {Buffer | null} */ let bytes = null;
  const missed = /** @type {string[]} */ ([]), said = /** @type {string[]} */ ([]);
  try {
    await ctx.exposeBinding('keepPdfBytes', (/** @type {unknown} */ _s, /** @type {string} */ b64) => { bytes = Buffer.from(b64, 'base64'); });
    await ctx.exposeBinding('figureMissed', (/** @type {unknown} */ _s, /** @type {string} */ what) => { missed.push(what); });
    // (the page's own messages say which figures came; the PDF is caught as the page hands it to the browser)
    await ctx.addInitScript(() => {
      const w = /** @type {any} */ (window);
      w.ppsPatience = 8;
      if (window.top !== window) return;
      window.addEventListener('message', (e) => { const m = e.data; if (m && (m.nf === 'miss' || m.nf === 'failed')) w.figureMissed(String(m.block ?? m.why ?? m.i)); });
      const make = URL.createObjectURL;
      URL.createObjectURL = (b) => {
        if (!(b instanceof Blob) || b.type !== 'application/pdf') return make(b);
        const f = new FileReader();
        f.onload = () => w.keepPdfBytes(String(f.result).split(',')[1]);
        f.readAsDataURL(b);
        return '#kept';
      };
    });
    const page = await ctx.newPage();
    // (the walk says in the console why it gave a figure up: printed with the warning, or a miss only a runner makes cannot be traced)
    page.on('console', (/** @type {any} */ m) => { if (m.text().startsWith('[notes]')) said.push(m.text().slice(0, 600)); });
    await page.goto(`http://localhost:${PORT}/?notes=${id}&tab`);
    for (const end = Date.now() + 25 * 60_000; !bytes && Date.now() < end;) {
      await new Promise((ok) => setTimeout(ok, 1000));
      const said = await page.locator('.nf-title').innerText().catch(() => '');
      if (/couldn/.test(said)) throw new Error(await page.locator('.nf-say').innerText());
    }
    if (!bytes) throw new Error('timed out');
    if (missed.length) for (const line of said.slice(-40)) console.log(line);
    return { pdf: /** @type {Buffer} */ (bytes), missed };
  } finally { await ctx.close(); }
}

async function main() {
  const arg = (/** @type {string} */ k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : undefined);
  const code = codeKey(), have = arg('--have') ?? 'printed';
  const talks = (await talkGroups()).flatMap((g) => g.talks).filter((t) => t.key);
  const todo = shareOf(talks.filter((t) => isStale(have, t, code)), arg('--shard'));
  if (process.argv.includes('--stale')) { console.log(todo.map((t) => t.id).join(',')); return; }
  const out = arg('--out') ?? 'printed-new';
  mkdirSync(out, { recursive: true });
  if (!todo.length) return;
  const { chromium } = createRequire(import.meta.url)('playwright');
  const vite = await serve(), queue = [...todo], failed = /** @type {string[]} */ ([]);
  try {
    await Promise.all(Array.from({ length: Number(arg('--parallel') ?? 2) }, async () => {
      const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...TRUE_TYPE] });
      for (let t; (t = queue.shift());) {
        const t0 = Date.now();
        // (a figure can miss on a slow machine: the talk is printed again, and the copy with the most figures is kept)
        /** @type {{ pdf: Buffer, missed: string[] } | null} */ let best = null;
        for (let tries = 1; tries <= 3 && (!best || best.missed.length); tries++) {
          try {
            const made = await print(browser, t.id);
            if (!best || made.missed.length < best.missed.length) best = made;
          } catch (e) {
            console.warn(`${t.id}, try ${tries}: ${/** @type {Error} */ (e).message}`);
          }
        }
        if (!best) { failed.push(t.id); continue; }
        const { pdf, missed } = best;
        writeFileSync(join(out, `${t.id}.pdf`), pdf);
        writeFileSync(join(out, `${t.id}.json`), `${JSON.stringify({ id: t.id, key: t.key, code, bytes: pdf.length, missed })}\n`);
        console.log(`${t.id}: ${Math.round(pdf.length / 1024)} kB, ${Math.round((Date.now() - t0) / 1000)} s`);
        if (missed.length) console.log(`::warning::${t.id} printed without ${missed.join(', ')}`);
      }
      await browser.close();
    }));
  } finally { vite.kill(); }
  // (the talks that printed are kept; the job still says which did not)
  if (failed.length) { console.error(`not printed: ${failed.join(', ')}`); process.exitCode = 1; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
