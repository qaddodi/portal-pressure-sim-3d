// what the main thread does while WebKit shows no frame going into the lobule and the sinusoid: node stall2.mjs webkit <site>
import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import path from 'node:path';
const pw = createRequire(import.meta.url)('playwright'), here = path.dirname(new URL(import.meta.url).pathname), src = readFileSync(`${here}/walk.mjs`, 'utf8');
const probe = eval('(' + src.slice(src.indexOf('function probe('), src.indexOf('\nconst browser = ')) + ')'), [eng, dir] = process.argv.slice(2);
const sv = spawn('python3', ['-m', 'http.server', '8899', '-d', dir], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 900));
for (const [q, v] of [['script=hvpg&slide=4', 'as is'], ['script=hvpg&slide=4', 'no canvas'], ['script=hvpg&slide=4', 'dpr 1'], ['script=lobule&slide=1', 'as is'], ['script=lobule&slide=1', 'no canvas'], ['script=hvpg&slide=2', 'as is']]) {
  const b = await pw[eng].launch(), ctx = await b.newContext({ viewport: { width: 440, height: 894 }, deviceScaleFactor: v === 'dpr 1' ? 1 : 3, hasTouch: true, isMobile: true, userAgent: pw.devices['iPhone 15 Pro Max'].userAgent }), page = await ctx.newPage(); await page.addInitScript(probe, { DRAW: false });
  await page.addInitScript(() => {
    const S = window.__st = { on: false, js: [], after: [], beat: [], raf: [], gl: {} }, now = () => performance.now(), R = window.requestAnimationFrame.bind(window);
    // each frame's callbacks, and the time from their end to the next task (style, layout, paint on this thread)
    let end = 0, start = 0, open = false; const mc = new MessageChannel(); mc.port1.onmessage = () => { open = false; const d = now() - end; if (S.on && d > 40) S.after.push([Math.round(end - S.t0), Math.round(d)]); };
    window.requestAnimationFrame = (cb) => R((t) => { const a = now(); if (!open) { open = true; start = a; mc.port2.postMessage(0); } cb(t); end = now(); if (S.on && end - a > 30) S.js.push([Math.round(a - S.t0), Math.round(end - a)]); });
    let last = now(); setInterval(() => { const n = now(); if (S.on && n - last > 80) S.beat.push([Math.round(last - S.t0), Math.round(n - last)]); last = n; }, 5);
    let lr = 0; const f = () => { const n = now(); if (S.on && n - lr > 150) S.raf.push([Math.round(lr - S.t0), Math.round(n - lr)]); lr = n; R(f); }; R(f);
    // the time each kind of call takes: a call that waits on the graphics process or lays out the page shows here
    const wrap = (o, n, tag) => { const d = Object.getOwnPropertyDescriptor(o, n); if (!d) return; const k = d.value ? 'value' : 'get', g = d[k]; if (typeof g !== 'function') return; d[k] = function (...a) { if (!S.on) return g.apply(this, a); const t = now(); try { return g.apply(this, a); } finally { const e = now() - t, x = S.gl[tag] ??= [0, 0, 0]; x[0]++; x[1] += e; x[2] = Math.max(x[2], e); } }; Object.defineProperty(o, n, d); };
    const G = WebGL2RenderingContext.prototype;
    for (const n of Object.getOwnPropertyNames(G)) { const d = Object.getOwnPropertyDescriptor(G, n); if (d && typeof d.value === 'function') wrap(G, n, n); }
    for (const [o, n] of [[Element.prototype, 'getBoundingClientRect'], [HTMLElement.prototype, 'offsetWidth'], [HTMLElement.prototype, 'offsetHeight'], [Element.prototype, 'scrollHeight'], [Element.prototype, 'clientHeight'], [CanvasRenderingContext2D.prototype, 'drawImage'], [CanvasRenderingContext2D.prototype, 'getImageData'], [CanvasRenderingContext2D.prototype, 'measureText'], [HTMLCanvasElement.prototype, 'toDataURL']]) wrap(o, n, n);
    wrap(window, 'getComputedStyle', 'getComputedStyle');
    if (window.OffscreenCanvas) wrap(OffscreenCanvas.prototype, 'transferToImageBitmap', 'transferToImageBitmap');
  });
  await page.goto(`http://127.0.0.1:8899/?${q}`); await page.waitForFunction(() => !document.getElementById('boot'), null, { timeout: 90000 }); await page.waitForTimeout(9000);
  for (let press = 0; press < (q.includes('slide=1') ? 3 : 1); press++) {
    if (v === 'no canvas') await page.addStyleTag({ content: 'canvas{visibility:hidden!important}' });
    await page.evaluate(() => { const S = window.__st; S.js = []; S.after = []; S.beat = []; S.raf = []; S.gl = {}; S.t0 = performance.now(); S.on = true; });
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(8000);
    console.log(q, '|', v, '|', JSON.stringify(await page.evaluate(() => { const S = window.__st; S.on = false; const top = Object.entries(S.gl).map(([k, x]) => [k, x[0], Math.round(x[1]), Math.round(x[2])]).sort((a, b) => b[2] - a[2]).slice(0, 8);
      return { at: document.body.innerText.match(/\d+ \/ \d+/)?.[0], raf: S.raf, js: S.js, after: S.after, beat: S.beat, calls: top }; })));
  }
  await b.close();
}
sv.kill(); process.exit(0);
