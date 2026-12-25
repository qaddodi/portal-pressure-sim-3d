#!/usr/bin/env node
// `npm run snapshot:failures`: the failure tests of the snapshot tool, on real pages (docs/snapshot.md). Each scenario is a request that must END IN ITS NAMED FAILURE and write no picture:
// an unknown preset, a request that is not a target, a missing slide, two requests at once, a state that moved after the picture, a late font (which must be WAITED FOR, then the picture is whole),
// a missing asset, a request the watchdog has to end, and a lost WebGL context. The node-side half (stale answers, false loads, timeouts with controlled promises) is tests/snapshot-coordinator.test.ts.
//   npm run snapshot:failures -- [--base http://localhost:5173/]
import { mkdirSync, readdirSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
import { parseArgs, deviceOf } from './snapshot-lib.mjs';
import { launch, openPage, takeShot, call } from './snapshot.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const say = (/** @type {string} */ m) => console.log(`[failures ${new Date().toISOString().slice(11, 19)}] ${m}`);
const BODY = { id: 'f', preset: 'healthy', view: 'anatomic', look: 'light', orbitDeg: 0, panel: 'none', chevrons: false };
const SLIDE = { kind: 'slide', id: 'f', deck: 'circulation', slide: 'ladder', beat: 'rest', hides: [], look: 'light', chevrons: false };

async function main() {
  const o = { ...parseArgs(process.argv.slice(2)), shotCapMs: 120000 };
  const dev = deviceOf('desktop');
  const dir = resolve(tmpdir(), `snapshot-failures-${process.pid}`); mkdirSync(dir, { recursive: true });
  let server = null, base = o.base;
  if (!base) {
    const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href);
    server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false } });
    await server.listen(); base = `http://127.0.0.1:${server.httpServer.address().port}/`;
  }
  const { browser } = await launch(o);
  const results = [];
  const pngs = () => readdirSync(dir).filter((f) => f.endsWith('.png')).length;
  /** One scenario: what it was asked to do, the failure it must end in (or 'ok'), what it did end in, and that no picture was written for a failure. */
  const check = (name, want, got, extra = '') => {
    const ok = got === want; results.push({ name, want, got, ok, extra }); say(`${ok ? 'ok  ' : 'FAIL'} ${name}: wanted ${want}, got ${got}${extra ? ` (${extra})` : ''}`);
  };
  const failing = async (P, name, target, want, opts = o) => {
    const n0 = pngs(), rec = await takeShot(P, target, opts, dir, 'playwright');
    check(name, want, rec.ok ? 'ok' : rec.code, rec.ok ? '' : String(rec.reason).slice(0, 160));
    if (want !== 'ok') check(`${name}: no picture written`, 0, pngs() - n0);
    return rec;
  };
  try {
    say('page 1: requests the page must refuse or end');
    let P = /** @type {import('./snapshot-types').Opened & { failedBoot?: Error }} */ (await openPage(browser, base, dev, BODY, o));
    await failing(P, 'unknown preset', { ...BODY, preset: 'nobody' }, 'unknown-preset');
    await failing(P, 'not a target', null, 'target-shape');
    await failing(P, 'path in the id', { ...BODY, id: '../x' }, 'bad-id');
    await failing(P, 'unknown look', { ...BODY, look: 'neon' }, 'unknown-look');
    await failing(P, 'missing slide', { ...SLIDE, slide: 'nothing' }, 'unknown-slide');
    await failing(P, 'missing talk', { ...SLIDE, deck: 'nowhere' }, 'unknown-deck');
    await failing(P, 'beat past the last', { ...SLIDE, beat: 5 }, 'bad-beat');
    await failing(P, 'microscopy asked as a body view', { ...BODY, view: 'lobule' }, 'view-not-supported');
    // two requests at once: the second is refused as busy and the first still completes and verifies
    const a = await call(P.page, async (x) => { const first = window.__snapshot.prepare(x); const second = await window.__snapshot.prepare({ ...x, id: 'g' }).then(() => 'taken', (e) => e.code); const t = await first; window.__snapshot.release(t); return second; }, BODY);
    check('concurrent request', 'busy', a.ok ? a.v : a.code);
    // the state moves after the picture: the check refuses it
    await failing(P, 'state changed after the picture', BODY, 'verify', { ...o, afterShot: (p) => p.page.evaluate(() => { document.documentElement.dataset.look = 'dark'; }) });
    await P.page.evaluate(() => { document.documentElement.dataset.look = 'light'; });
    // a request that never answers inside the runner's own cap is ended by the watchdog and named
    await failing(P, 'runner watchdog', { ...BODY, id: 'w', orbitDeg: 30 }, 'runner-timeout', { ...o, shotCapMs: 1500 });
    await P.ctx.close().catch(() => undefined);

    say('page 2: a font that arrives late must be waited for, then the picture is whole');
    const woff = readFileSync(resolve(ROOT, 'public/fonts/inter-latin.woff2'));
    P = await openPage(browser, base, dev, BODY, { ...o, routes: (ctx) => ctx.route('**/late-font.woff2', async (r) => { await new Promise((ok) => setTimeout(ok, 8000)); await r.fulfill({ body: woff, contentType: 'font/woff2' }); }) });
    await P.page.evaluate(() => { const f = new FontFace('LateOne', 'url(/late-font.woff2)'); document.fonts.add(f); void f.load(); });
    const status0 = await P.page.evaluate(() => document.fonts.status);
    const rec = await failing(P, 'late font', BODY, 'ok');
    const status1 = await P.page.evaluate(() => document.fonts.status);
    check('late font: it was loading when asked, loaded when the picture was taken', 'loading>loaded', `${status0}>${status1}`);
    check('late font: the request waited for it', true, /** @type {number} */ (rec.timings.prepareMs) > 3000, `${rec.timings.prepareMs} ms`);
    await P.ctx.close().catch(() => undefined);

    say('page 3: a file of the app that is missing');
    P = /** @type {typeof P} */ (await openPage(browser, base, dev, BODY, { ...o, routes: (ctx) => ctx.route('**/fonts/inter-greek-ext.woff2', (/** @type {any} */ r) => r.abort()) })
      .catch((e) => ({ failedBoot: e })));
    if (P.failedBoot) check('missing asset', 'page-error', 'boot-failed', String(P.failedBoot.message).slice(0, 120));
    else { await failing(P, 'missing asset', BODY, 'page-error'); await P.ctx.close().catch(() => undefined); }

    say('page 4: the WebGL context is lost');
    P = await openPage(browser, base, dev, BODY, o);
    await P.page.evaluate(() => { const canvas = /** @type {HTMLCanvasElement} */ (document.querySelector('.stage-root canvas'));
      const gl = /** @type {WebGL2RenderingContext} */ (canvas.getContext('webgl2'));
      /** @type {WEBGL_lose_context} */ (gl.getExtension('WEBGL_lose_context')).loseContext(); });
    await failing(P, 'context loss', BODY, 'context-lost');
    await P.ctx.close().catch(() => undefined);
  } catch (e) { console.error(`failures: ${/** @type {Error} */ (e).stack ?? e}`); results.push({ name: 'the run itself', ok: false, got: String(/** @type {Error} */ (e).message ?? e) }); }
  finally { await browser.close().catch(() => undefined); await server?.close().catch(() => undefined); if (existsSync(dir)) rmSync(dir, { recursive: true, force: true }); }
  const bad = results.filter((r) => !r.ok);
  say(`${results.length - bad.length} of ${results.length} as wanted${bad.length ? `; wrong: ${bad.map((r) => r.name).join(', ')}` : ''}`);
  return bad.length ? 1 : 0;
}
main().then((c) => process.exit(c), (e) => { console.error(e); process.exit(2); });
