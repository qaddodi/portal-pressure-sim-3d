#!/usr/bin/env node
// The printed notes' pictures (docs/handouts.md): every authored slide of every talk, the app's own 3D figure as the room sees it at that slide, with its labels and key, without the cards.
// Headless Chromium on SwiftShader against a local preview server, a few pages at once; each page opens a talk once and steps through its slides with `window.__look.talk` (src/debug/look-app.ts).
// Without its key (the On screen panel carries the readings). Needs the owner's OK for the headless run (AGENTS.md). Writes public/notes/<deck>/<slide id>.webp (trimmed to the figure, 1200 px wide at most) and the list src/ui/deck/notes-figures.generated.ts (scripts/notes-figures-index.mjs).
//
//   VITE_CHANNEL=preview npx vite --port 5173 --host 127.0.0.1
//   node scripts/capture-notes-figures.mjs [deck,deck,...] [--pages 3] [--url http://127.0.0.1:5173/]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg('--url', 'http://127.0.0.1:5173/'), PAGES = Number(arg('--pages', '3'));
const only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2].split(',') : null;
// (the talks and their authored slides, read from the app's own registry: node runs the .ts sources)
const list = JSON.parse(execFileSync(process.execPath, ['scripts/notes-figure-list.ts'], { encoding: 'utf8' }));
const todo = list.filter((d) => !only || only.includes(d.id));
const OUT = 'public/notes';
mkdirSync(OUT, { recursive: true });

/** Everything but the figure and its labels is hidden (cards, plates, buttons, the key, the bars, the copyright line), so the picture is the figure alone. Written as inline
 *  !important on each element, which outranks the app's own !important rules (glass.css), and taken back after the shot. */
function hideAll(on) {
  const keep = (e) => (e.tagName === 'CANVAS' && e.closest('.stage-root'))
    || (e.closest('.lb-layer') && !e.closest('.lb-key-layer') && !e.closest('.lb-probe-layer'));
  for (const e of document.body.querySelectorAll('*')) {
    if (on) {
      e.dataset.nfPrev = e.getAttribute('style') ?? '\u0000';
      const k = keep(e);
      e.style.setProperty('visibility', k ? 'visible' : 'hidden', 'important');
      // (opacity reaches an element's ::before face too, which visibility on the element does not when the face sets its own: the glass bars)
      if (!k && ![...e.querySelectorAll('canvas, .lb-layer')].some(keep)) e.style.setProperty('opacity', '0', 'important');
      e.style.setProperty('backdrop-filter', 'none', 'important');
      e.style.setProperty('-webkit-backdrop-filter', 'none', 'important');
    } else if (e.dataset.nfPrev !== undefined) {
      const v = e.dataset.nfPrev; delete e.dataset.nfPrev;
      if (v === '\u0000') e.removeAttribute('style'); else e.setAttribute('style', v);
    }
  }
}

const t0 = Date.now(), T = () => `${Math.round((Date.now() - t0) / 1000)} s`;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const queue = [...todo];
const problems = [];
async function worker(n) {
  // (one page per worker, booted once: the boot on software GL takes minutes; each talk then opens over the last)
  // (reduced motion: every move lands at once, so a slide is still the moment it arrives)
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  let deck = '';
  p.on('pageerror', (e) => { problems.push(`${deck}: ${String(e).slice(0, 160)}`); console.log(`[${n}] PAGEERR ${String(e).slice(0, 160)}`); });
  await p.goto(`${URL}?capture&look=light&preset=healthy&view=anatomic&chevrons=0`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__look, null, { timeout: 400000 });
  await p.evaluate(() => window.__look.ready);
  console.log(`[${n}] booted ${T()}`);
  for (let d = queue.shift(); d; d = queue.shift()) {
    deck = d.id;
    console.log(`[${n}] ${d.id}: opening ${T()}`);
    mkdirSync(`${OUT}/${d.id}`, { recursive: true });
    for (const s of d.slides) {
      const r = await p.evaluate(([id, stop]) => window.__look.talk(id, stop), [d.id, s.stop]).catch((e) => ({ error: String(e) }));
      if (String(r.error ?? '').includes('has been closed')) return;
      if (r.error || r.stop !== s.stop) { const why = `${d.id}/${s.id}: ${r.error ?? `landed on ${r.stop}`}`; problems.push(why); console.log(`[${n}] PROBLEM ${why}`); continue; }
      await p.evaluate(hideAll, true);
      const png = `${OUT}/${d.id}/${s.id}.png`;
      // (software GL under load can take a while to hand over a frame: wait longer, once more, then name the slide and go on)
      const shot = () => p.screenshot({ path: png, timeout: 120000 });
      const ok = await shot().then(() => true, () => shot().then(() => true, () => false));
      if (!ok) { await p.evaluate(hideAll, false); problems.push(`${d.id}/${s.id}: no screenshot`); console.log(`[${n}] PROBLEM ${d.id}/${s.id}: no screenshot`); continue; }
      await p.evaluate(hideAll, false);
      execFileSync('python3', ['-I', 'scripts/notes-figure-trim.py', png, `${OUT}/${d.id}/${s.id}.webp`]);
      console.log(`[${n}] ${d.id}/${s.id}${r.settled ? '' : ` (not settled: ${r.why ?? ''})`} settle ${Math.round(r.ms)} ms, ${T()}`);
    }
  }
  await ctx.close();
}
await Promise.all(Array.from({ length: PAGES }, (_, i) => worker(i + 1)));
await b.close();
console.log(`done in ${T()}; ${problems.length} problem(s)`);
for (const x of problems) console.log('  ', x);
// (the page asks only for pictures that exist: the list the notes page reads, written from the files on disk)
execFileSync(process.execPath, ['scripts/notes-figures-index.mjs'], { stdio: 'inherit' });
