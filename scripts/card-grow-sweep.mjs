#!/usr/bin/env node
// One headless run for rec 75 (Opus first-principles review, 1 Dec 2026): which widget cards outgrow their locked height when the patient changes. No figure is drawn (`?layout`).
// It opens the gallery on each group, visits every card so it is measured, then loads every preset in turn and reads the card-grew-live log (ui/cards/box-lock.ts) after each one.
// Prints JSON: { size, grew: [{ card, preset, px }] }. Usage: node scripts/card-grow-sweep.mjs [mac|iphone,...]
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = { mac: [1440, 900], iphone: [390, 844] };
const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href);
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-webgl', '--disable-webgl2'] });
const out = [];
try {
  for (const name of (process.argv[2] ?? 'mac,iphone').split(',')) {
    const [w, h] = SIZES[name];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') console.error('console', m.text().slice(0, 200)); });
    page.on('pageerror', (e) => console.error('pageerror', String(e.message).slice(0, 200)));
    await page.goto(`${base}/?layout&audit=here&speed=20&depth=quick`, { waitUntil: 'commit', timeout: 60000 });
    await page.waitForFunction(() => window.pps && window.pps.audit, null, { timeout: 120000, polling: 200 });
    const res = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const { useWidgets } = await import('/src/ui/widgets/store.ts');
      const { CARD_IDS } = await import('/src/ui/widgets/catalogue-list.ts');
      const { grewFindings, clearGrew } = await import('/src/ui/cards/box-lock.ts');
      const { loadPatient } = await import('/src/ui/patients/index.ts');
      const { UI } = await import('/src/ui/strings.generated.ts');
      const grew = [];
      const visit = async (ms) => { for (const id of CARD_IDS) { useWidgets.getState().show(id); await wait(ms); } };
      await visit(900);
      for (const p of UI.presets.map((x) => x.id)) {
        clearGrew();
        await loadPatient(p); await wait(700);
        await visit(450);
        for (const f of grewFindings()) grew.push({ preset: p, what: f.what, where: f.where });
      }
      return grew;
    });
    out.push({ size: name, grew: res });
    await ctx.close();
  }
} finally { await browser.close(); await server.close(); }
console.log(JSON.stringify(out));
