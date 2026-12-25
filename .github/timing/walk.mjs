#!/usr/bin/env node
// Times talks at iPhone size in one browser engine. node walk.mjs --browser webkit --site dir --talks a,b --out f.json [--draw] [--max n]
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { createReadStream, statSync, writeFileSync } from 'node:fs'; import { join, extname, normalize } from 'node:path';
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; }, has = (k) => process.argv.includes(`--${k}`);
const pw = createRequire(process.env.PW_FROM || import.meta.url)('playwright');
const name = arg('browser', 'chromium'), dir = arg('site', 'site'), talks = arg('talks', 'hvpg').split(','), DRAW = has('draw'), MAX = +arg('max', 90), out = arg('out', 'out.json');
const W = 440, H = 894, DPR = +arg('dpr', 3);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = createServer((q, r) => { let p = normalize(decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; const f = join(dir, p); let s = -1; try { const x = statSync(f); if (x.isFile()) s = x.size; } catch {} if (s < 0) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream', 'content-length': s, 'cache-control': 'max-age=9999' }); createReadStream(f).pipe(r); });
await new Promise((d) => server.listen(0, '127.0.0.1', d)); const base = `http://127.0.0.1:${server.address().port}/`;

function probe({ DRAW }) {
  delete Object.getPrototypeOf(navigator).serviceWorker;
  try { localStorage.setItem('pps3d.settings.v1', JSON.stringify({ lite: false, liteBy: 'person' })); } catch {}
  const P = window.__tt = { fr: [], blocks: [], links: [], up: 0, upBig: [], fig: null, cur: null, c: { fig: [0, 0], other: [0, 0] }, ms: { link: 0, up: 0, draw: 0 } };
  const big = (gl) => { const c = gl.canvas; return !!c && c.isConnected && c.clientWidth >= innerWidth * 0.9 && c.clientHeight >= innerHeight * 0.5; };
  const kind = new WeakMap(); const of = (gl) => { let k = kind.get(gl); if (k !== 'fig') { k = big(gl) ? 'fig' : 'other'; if (k === 'fig') P.gl = gl; kind.set(gl, k); } return k; };
  const X = WebGL2RenderingContext.prototype, wrap = (n, tris) => { const o = X[n]; X[n] = function (...a) { const c = P.c[of(this)]; c[0]++; c[1] += a[0] === 4 ? tris(a) / 3 : a[0] === 5 || a[0] === 6 ? Math.max(0, tris(a) - 2) : 0; if (DRAW || P.draw) return o.apply(this, a); }; };
  wrap('drawElements', (a) => a[1]); wrap('drawArrays', (a) => a[2]); wrap('drawElementsInstanced', (a) => a[1] * a[4]); wrap('drawArraysInstanced', (a) => a[2] * a[3]); wrap('drawRangeElements', (a) => a[3]);
  const gp = X.getParameter; X.getParameter = function (k) { return k === 37446 ? 'Apple GPU' : k === 37445 ? 'Apple Inc.' : gp.call(this, k); };
  const names = new WeakMap(); const ss = X.shaderSource; X.shaderSource = function (s, t) { const m = /#define SHADER_NAME (.+)/.exec(t); names.set(s, m ? m[1] : '?'); return ss.call(this, s, t); };
  const at = new WeakMap(), as = X.attachShader; X.attachShader = function (p, s) { at.set(p, names.get(s)); return as.call(this, p, s); };
  const lp = X.linkProgram; X.linkProgram = function (p) { const t = performance.now(), r = lp.call(this, p); P.links.push([t, at.get(p) ?? '?']); return r; };
  const size = (v) => (typeof v === 'number' ? v : v?.byteLength ?? 0);
  for (const n of ['bufferData', 'bufferSubData']) { const o = X[n]; X[n] = function (...a) { P.up += n === 'bufferData' ? size(a[1]) : size(a[2]); return o.apply(this, a); }; }
  for (const n of ['texImage2D', 'texSubImage2D']) { const o = X[n]; X[n] = function (...a) { const s = a[a.length - 1]; P.up += s && typeof s === 'object' ? s.byteLength ?? (s.width * s.height * 4 || 0) : 0; return o.apply(this, a); }; }
  P.hand = [0, 0]; for (const [C, n] of [[window.OffscreenCanvas, 'transferToImageBitmap'], [window.ImageBitmapRenderingContext, 'transferFromImageBitmap'], [window.CanvasRenderingContext2D, 'drawImage']]) { const o = C?.prototype?.[n]; if (!o) continue; C.prototype[n] = function (...a) { const t = performance.now(), r = o.apply(this, a); P.hand[0]++; P.hand[1] += performance.now() - t; return r; }; }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(), f0 = P.c.fig[0], f1 = P.c.fig[1], o0 = P.c.other[0]; try { cb(t); } finally { if (DRAW && P.c.fig[0] > f0 && P.gl) P.gl.readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); const ms = performance.now() - a; if (ms > 0.3 || P.c.fig[0] > f0) P.fr.push([Math.round(a * 10) / 10, Math.round(ms * 10) / 10, P.c.fig[0] - f0, Math.round(P.c.fig[1] - f1), P.c.other[0] - o0]); } });
  let last = performance.now(); setInterval(() => { const t = performance.now(); if (t - last > 54) P.blocks.push([Math.round(last), Math.round(t - last)]); last = t; }, 4);
  P.find = async () => {
    const urls = [...document.querySelectorAll('link[rel=modulepreload],script[type=module][src]')].map((e) => e.href || e.src);
    for (const u of urls) { const m = await import(u); for (const v of Object.values(m)) { if (typeof v === 'function' && typeof v.getState === 'function') { try { const g = v.getState(); if (typeof g.setLite === 'function') { P.set = v; if (g.lite) { P.wasLite = true; g.setLite(false, 'person'); } } } catch {} } if (!v || typeof v !== 'object') continue; if (typeof v.askedAll === 'function' && typeof v.movingTags === 'function') P.clock = v; else if ('organStill' in v && 'moverFrames' in v) P.cel = v; } }
    return [!!P.clock, !!P.cel, !!P.set, !!P.wasLite, P.clock?.frameFloor];
  };
  P.state = () => {
    const shown = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && +s.opacity > 0.9 && r.width > 2; };
    const cards = [...document.querySelectorAll('.dk-card[data-phase="in"]')];
    return { now: performance.now(), cover: !!document.getElementById('boot'), cards: cards.length, up: cards.length > 0 && cards.every(shown), out: document.querySelectorAll('.dk-card[data-phase="out"]').length, wait: !!document.querySelector('.pz-cover, .sh-waitcue.on'),
      moving: P.clock ? P.clock.movingTags() : [], at: document.querySelector('.dk-bar')?.textContent?.match(/\d+ \/ \d+/)?.[0] ?? '', title: (document.querySelector('.dk-card h1,.dk-card h2,.dk-card h3')?.textContent ?? '').slice(0, 70), key: cards.map((e) => e.textContent).join('|').slice(0, 4000) + document.querySelectorAll('.dk-card *').length };
  };
  P.zero = () => { P.fr = []; P.blocks = []; P.links = []; P.up = 0; P.hand = [0, 0]; P.clock?.resetStats(); P.t0 = performance.now(); P.still0 = P.cel ? { ...P.cel.organStill.stats } : null; P.mv0 = P.cel ? { ...P.cel.moverFrames } : null; };
  P.read = () => {
    const now = performance.now(), secs = (now - P.t0) / 1000, st = P.clock?.stats(), q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
    const F = P.fr.filter((f) => f[2] > 0), all = P.fr, gaps = all.slice(1).map((f, i) => f[0] - all[i][0]), worst = [...all].sort((a, b) => b[1] - a[1])[0];
    const mv = {}; if (P.cel) for (const [k, v] of Object.entries(P.cel.moverFrames)) { const d = v - (P.mv0?.[k] ?? 0); if (d > 0) mv[k] = d; }
    return { s: +secs.toFixed(2), fig: st?.figureDraws, dom: st?.domFrames, figT: F.length, calls50: q(F.map((f) => f[2]), 0.5), tri50: q(F.map((f) => f[3]), 0.5), triMax: Math.max(0, ...F.map((f) => f[3])), triSum: F.reduce((n, f) => n + f[3], 0), js50: q(F.map((f) => f[1]), 0.5), js95: q(all.map((f) => f[1]), 0.95), jsMax: worst?.[1] ?? 0, jsSum: +all.reduce((n, f) => n + f[1], 0).toFixed(0), over8: all.filter((f) => f[1] > 8).length, over16: all.filter((f) => f[1] > 16.7).length, worstAt: worst ? Math.round(worst[0] - P.t0) : 0, gap50: q(gaps, 0.5), gapMax: Math.round(Math.max(0, ...gaps)),
      blocks: P.blocks.map(([t, d]) => [Math.round(t - P.t0), d]).slice(0, 12), links: P.links.map(([t, n]) => [Math.round(t - P.t0), n]), up: P.up, hand: [P.hand[0], Math.round(P.hand[1])], asked: st?.askedBy.slice(0, 8), holds: st?.holds, slow: (st?.slow ?? []).filter((f) => f.ms > 8).sort((a, b) => b.ms - a.ms).slice(0, 3).map((f) => ({ ms: +f.ms.toFixed(1), at: Math.round(f.at - P.t0), top: (f.top ?? []).map(([k, v]) => `${k} ${v.toFixed(1)}`), tags: f.tags.slice(0, 6) })), typical: st?.typical.slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(2)}`),
      still: P.cel && P.still0 ? [P.cel.organStill.stats.drawn - P.still0.drawn, P.cel.organStill.stats.laid - P.still0.laid] : null, movers: mv, moving: P.cel?.movingSystems, view: P.cel?.figureView };
  };
  P.clear = () => { let best = null; for (let y = 90; y < innerHeight - 90; y += 20) for (let x = 40; x < innerWidth - 40; x += 20) { const ok = [0, 30, 60, 90, 120].every((d) => x + d < innerWidth - 10 && document.elementFromPoint(x + d, y)?.tagName === 'CANVAS'); if (ok) { best = [x, y]; return best; } } return best; };
}

const browser = await pw[name].launch(name === 'chromium' ? { args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'] } : {});
const t0 = Date.now(), results = { browser: name, version: browser.version(), draw: DRAW, talks: [] }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const id of talks) {
  const T = { id, steps: [], errors: [] }; results.talks.push(T);
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true, userAgent: pw.devices['iPhone 15 Pro Max'].userAgent });
  const page = await ctx.newPage(); page.setDefaultTimeout(180000);
  page.on('pageerror', (e) => T.errors.push(String(e.message).slice(0, 200))); page.on('console', (m) => { if (m.type() === 'error' || /leaked/.test(m.text())) T.errors.push(m.text().slice(0, 200)); });
  await page.addInitScript(probe, { DRAW });
  try {
    const g0 = Date.now(); const free = id.startsWith('free:') ? id.slice(5) : null; await page.goto(`${base}?${free ? `preset=${free}` : `script=${id}`}`, { waitUntil: 'commit' });
    const calm = async (from, cap, need = 400) => { let cardAt = null, since = null, s; for (;;) { s = await page.evaluate(() => window.__tt.state()); if (s.up && !s.out && !s.wait && !s.cover && cardAt === null) cardAt = s.now; const ok = s.up && !s.out && !s.wait && !s.cover && s.moving.length === 0; if (ok) { since ??= s.now; if (s.now - since >= need) return { s, cardAt, calmAt: since, ok: true }; } else since = null; if (s.now - from > cap) return { s, cardAt, calmAt: null, ok: false }; await sleep(60); } };
    if (free) {
      for (let k = 0; k < 600 && await page.evaluate(() => !!document.getElementById('boot')); k++) await sleep(200);
      await sleep(4000); T.found = await page.evaluate(() => window.__tt.find()); await sleep(6000);
      T.load = await page.evaluate(() => ({ now: performance.now(), links: window.__tt.links.length, spans: (window.ppsSpans ?? []).map((s) => ({ ...s })) }));
      const go = async (label, f, ms) => { await page.evaluate(() => window.__tt.zero()); await f(); if (ms) await sleep(ms); T.steps.push({ at: label, rest: await page.evaluate(() => window.__tt.read()) }); console.log(id, label); };
      for (const view of ['Anatomy', 'Circuit', 'Lobule', 'Sinusoid', 'Anatomy ']) {
        const b = page.getByRole('button', { name: view.trim(), exact: true }).or(page.getByRole('tab', { name: view.trim(), exact: true })).first();
        await go(`${view} dive`, async () => { await b.click(); }, 9000); await go(`${view} rest`, async () => {}, 4000);
        const p = await page.evaluate(() => window.__tt.clear()); if (!p) continue;
        await page.mouse.move(p[0], p[1]); await page.mouse.down();
        await go(`${view} turning`, async () => { const d0 = Date.now(); for (let k = 0; Date.now() - d0 < 3000; k++) { await page.mouse.move(p[0] + 60 + 58 * Math.sin(k / 9 - 1.57), p[1] + 6 * Math.sin(k / 5)); await sleep(12); } });
        await page.mouse.up(); await sleep(5000);
      }
      await Promise.race([ctx.close(), sleep(5000)]); writeFileSync(out, JSON.stringify(results)); continue;
    }
    let c = await calm(0, 150000, 800); T.found = await page.evaluate(() => window.__tt.find());
    T.load = await page.evaluate(() => ({ now: performance.now(), links: window.__tt.links.length, up: window.__tt.up, blocks: window.__tt.blocks, spans: (window.ppsSpans ?? []).map((s) => ({ ...s })), heap: performance.memory?.usedJSHeapSize }));
    T.load.cardAt = c.cardAt; T.load.wall = Date.now() - g0;
    let prevAt = '', prevKey = '', pressT = 0, change = null;
    await page.evaluate(() => window.__tt.zero()); c = await calm(0, 1e9);
    for (let n = 0; n < MAX; n++) {
      const step = { n, at: c.s.at, title: c.s.title, calm: c.ok, movingLeft: c.ok ? undefined : c.s.moving, cardMs: c.cardAt && pressT ? Math.round(c.cardAt - pressT) : null, calmMs: c.calmAt && pressT ? Math.round(c.calmAt - pressT) : null, change };
      await page.evaluate(() => window.__tt.zero()); await sleep(2500); step.rest = await page.evaluate(() => window.__tt.read());
      const rate = (r) => Math.max(r.fig, r.figT, r.dom) / r.s;
      if (rate(step.rest) > 18) { step.long = []; for (let k = 0; k < 9; k++) { await page.evaluate(() => window.__tt.zero()); await sleep(4000); const r = await page.evaluate(() => window.__tt.read()); step.long.push([+(r.fig / r.s).toFixed(1), +(r.dom / r.s).toFixed(1), r.moving?.join('+') ?? '', (r.asked ?? []).slice(0, 4).map(([k2, v]) => `${k2}:${v}`).join(' '), r.still, r.tri50, r.js50]); const amb = (r.asked ?? []).every(([a, v]) => v < 12 || /ambient|flow-marks/.test(a)); if (rate(r) <= 18 || (k >= 1 && amb && r.dom < 8) || (k >= 1 && r.view !== 'body' && rate(r) < 33)) break; } }
      T.steps.push(step); prevAt = c.s.at; const s0 = await page.evaluate(() => window.__tt.state()); prevKey = s0.key;
      await page.evaluate(() => window.__tt.zero()); pressT = await page.evaluate(() => performance.now());
      await page.keyboard.press('ArrowRight'); await sleep(120);
      c = await calm(pressT, 25000); change = await page.evaluate(() => window.__tt.read());
      const [i, N] = (c.s.at || '0 / 0').split(' / ').map(Number);
      if (c.s.key === prevKey && c.s.at === prevAt && i === N) break;
      if (!c.s.at) break;
    }
  } catch (e) { T.errors.push('WALK ' + String(e.message).slice(0, 300)); }
  await Promise.race([ctx.close(), sleep(5000)]);
  console.log(`[${Math.round((Date.now() - t0) / 1000)} s] ${id}: ${T.steps.length} steps, card at load ${Math.round(T.load?.cardAt ?? -1)} ms, ${T.errors.length} errors ${T.errors.slice(0, 2).join(' | ')}`);
  writeFileSync(out, JSON.stringify(results));
}
await Promise.race([browser.close(), sleep(5000)]); process.exit(0);
