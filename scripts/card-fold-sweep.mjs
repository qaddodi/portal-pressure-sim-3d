#!/usr/bin/env node
// One headless run for the external card review's #2 and #3 (1 Dec 2026): on an upright phone, where every widget card's controls and actions stand against the sheet's stage at its first
// scroll position. No figure is drawn (`?layout`). For each card, face then back (flipped by its own button), it lists each visible control in the card's body that starts below the stage's
// fold (its top under the stage's foot less 8 px), and the card's and stage's heights. Patients: Healthy (the empty faces: no TIPS, no procedure) and one with ascites and a TIPS.
// Prints JSON: [{ size, cards: [{ card, patient, face, cardH, stageH, below: [{ what, top }] }] }]. Usage: node scripts/card-fold-sweep.mjs [se,iphone] [--check]
// --check: the guard. Exits 1 and names each card whose control starts under the fold, or whose controls stand past the card's own edge. A headless run: it needs the owner's OK each time.
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = { se: [375, 667], iphone: [390, 844] };
const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href);
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-webgl', '--disable-webgl2'] });
const out = [];
const patients = (process.env.FOLD_PATIENTS ?? 'healthy,cirr-decomp-tips').split(',').filter(Boolean);
const check = process.argv.includes('--check');
try {
  for (const name of (process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'se,iphone').split(',')) {
    const [w, h] = SIZES[name];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.error('pageerror', String(e.message).slice(0, 200)));
    await page.goto(`${base}/?layout&audit=here&speed=20&depth=quick`, { waitUntil: 'commit', timeout: 60000 });
    await page.waitForFunction(() => window.pps && window.pps.audit, null, { timeout: 120000, polling: 200 });
    const res = await page.evaluate(async (pats) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const { useWidgets } = await import('/src/ui/widgets/store.ts');
      const { CARD_IDS, hasBack } = await import('/src/ui/widgets/catalogue-list.ts');
      const { loadPatient } = await import('/src/ui/patients/index.ts');
      const { UI } = await import('/src/ui/strings.generated.ts');
      const seen = (el) => {
        if (el.closest('[inert]')) return false;
        for (let e = el; e && e !== document.body; e = e.parentElement) {
          const s = getComputedStyle(e);
          if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.05) return false;
        }
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const label = (el) => (el.getAttribute('aria-label') || el.textContent || el.className || el.tagName).trim().slice(0, 40);
      const look = (card, patient, face) => {
        const stage = document.querySelector('.wg-stage'), cur = stage?.querySelector(':scope > .wg-card.cur');
        if (!stage || !cur) return { card, patient, face, missing: true };
        stage.scrollTop = 0;
        const sr = stage.getBoundingClientRect(), body = cur.querySelector('.wg-body');
        const ctls = [...body.querySelectorAll('button, [role="tab"], select, input, .wg-snone > p')].filter(seen);
        const cr = cur.getBoundingClientRect();
        const past = ctls.filter((el) => el.getBoundingClientRect().bottom > cr.bottom + 1).map(label);
        const below = ctls.map((el) => ({ what: label(el), top: Math.round(el.getBoundingClientRect().top - sr.top), h: Math.round(el.getBoundingClientRect().height) }))
          .filter((x) => x.top + Math.min(x.h, 24) > sr.height - 8);
        return { card, patient, face, cardH: Math.round(cr.height), stageH: Math.round(sr.height), below, past };
      };
      const list = pats.length ? pats : ['healthy', ...UI.presets.map((x) => x.id).filter((p) => p !== 'healthy').slice(0, 0)];
      const rows = [];
      for (const p of list) {
        await loadPatient(p); await wait(900);
        for (const id of CARD_IDS) {
          useWidgets.getState().show(id); await wait(1100);
          rows.push(look(id, p, 'front'));
          if (hasBack(id)) {
            document.querySelector('.wg-stage > .wg-card.cur .wg-flip')?.click(); await wait(900);
            rows.push(look(id, p, 'back'));
            document.querySelector('.wg-stage > .wg-card.cur .wg-flip')?.click(); await wait(900);
          }
        }
      }
      return rows;
    }, patients);
    out.push({ size: name, cards: res });
    await ctx.close();
  }
} finally { await browser.close(); await server.close(); }
console.log(JSON.stringify(out));
if (check) {
  const bad = out.flatMap((s) => s.cards.filter((c) => c.missing || c.below?.length || c.past?.length)
    .map((c) => `${s.size} ${c.patient} ${c.card} ${c.face}: ${c.missing ? 'not shown' : [...c.below.map((b) => `${b.what} at ${b.top} px (stage ${c.stageH})`), ...c.past.map((p) => `${p} past the card's edge`)].join('; ')}`));
  for (const b of bad) console.error(`fold: ${b}`);
  console.error(bad.length ? `fold: ${bad.length} card faces fail` : 'fold: every card face and back holds its controls above the fold');
  process.exit(bad.length ? 1 : 0);
}
