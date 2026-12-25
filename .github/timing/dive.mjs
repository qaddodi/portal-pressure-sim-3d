import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import path from 'node:path';
const pw = createRequire(import.meta.url)('playwright'), here = path.dirname(new URL(import.meta.url).pathname), src = readFileSync(`${here}/walk.mjs`, 'utf8');
const probe = eval('(' + src.slice(src.indexOf('function probe('), src.indexOf('\nconst browser = ')) + ')');
const [eng, port, dir, q = 'script=hvpg&slide=4', draw = ''] = process.argv.slice(2);
const sv = spawn('python3', ['-m', 'http.server', port, '-d', dir], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 900));
const b = await pw[eng].launch(eng === 'chromium' ? { args: ['--enable-unsafe-swiftshader'] } : {}), ctx = await b.newContext({ viewport: { width: 440, height: 894 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: pw.devices['iPhone 15 Pro Max'].userAgent }), page = await ctx.newPage();
await page.addInitScript(probe, { DRAW: !!draw });
await page.addInitScript(() => { const S = window.__sy = { n: 0, ms: 0, g: [] }, G = WebGL2RenderingContext.prototype, o = G.getSyncParameter; G.getSyncParameter = function (...a) { const t = performance.now(), r = o.apply(this, a); S.n++; S.ms += performance.now() - t; return r; };
  let last = performance.now(); const f = () => { const n = performance.now(); S.g.push(n - last); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
await page.goto(`http://127.0.0.1:${port}/?${q}`); await page.waitForFunction(() => !document.getElementById('boot'), null, { timeout: 90000 }); await page.waitForTimeout(1500);
await page.evaluate(() => window.__tt.find());
const r = await page.evaluate(async () => { const P = window.__tt, S = window.__sy, now = () => performance.now(), t0 = now(), before = { lob: P.cel.lobuleReadyNow, all: P.cel.microPrimedNow }; S.n = S.ms = 0; S.g.length = 0;
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); let lob = null, all = null, view = null;
  while (now() - t0 < 25000 && !(all && now() - t0 > 6000)) { await new Promise((r) => setTimeout(r, 20)); if (!lob && P.cel.lobuleReadyNow) lob = Math.round(now() - t0); if (!all && P.cel.microPrimedNow) all = Math.round(now() - t0); if (!view && P.cel.dive?.visible) view = Math.round(now() - t0); }
  const g = S.g.map(Math.round), big = g.filter((x) => x > 100); return { before, at: document.body.innerText.match(/\d+ \/ \d+/)?.[0], fig: P.cel.figureView, lob, all, view, asks: S.n, askMs: Math.round(S.ms), frames: g.length, longest: Math.max(...g), over100: big.length, lost: big.reduce((a, b) => a + b, 0), took: Math.round(now() - t0) }; });
console.log(path.basename(dir), q, JSON.stringify(r)); await b.close(); sv.kill(); process.exit(0);
