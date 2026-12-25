#!/usr/bin/env node
// `npm run snapshot`: a batch of complete browser screenshots (the 3D figure, its labels, the cards, the charts and the glass over them) taken on ONE warm page per screen size, each tied
// to a state the page vouched for (src/debug/snapshot, docs/snapshot.md). Trusted local or preview builds only: the browser runs on the software renderer with its sandbox on where
// it can be (it cannot as root: --no-sandbox then, and said so).
//
//   npm run snapshot -- [--base http://localhost:5173/] [--set smoke] [--device desktop] [--out dir] [--baseline dir]
//   npm run snapshot -- --set smoke --device desktop --dpr 2           (a high pixel-ratio pass)
//   npm run snapshot -- --set smoke --device desktop --benchmark [--shots 20] [--boots 1] [--no-probes]
//
// With no --base a dev server of this checkout is started for the run. Exit 0: every target taken and every check agreed. Exit 1: a target failed or A, B, A disagreed. Exit 2: the run itself failed.
import { createRequire } from 'node:module';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { parseArgs, deviceOf, summary, sha, ms1, writeAtomic, sameStateReasons, contactSheet, runCounts, countsLine } from './snapshot-lib.mjs';
import { setOf } from './snapshot-manifest.ts';
import { checkAll } from '../src/debug/snapshot/targets.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { diffPixels } from '../src/debug/look-diff.ts';
import { decodePng, encodePng } from './png-lite.mjs';

/** @typedef {import('./snapshot-types').SnapshotOpts} Opts */
/** @typedef {import('./snapshot-types').Opened} Opened */

/** @typedef {import('./snapshot-types').Shot} Shot */
/** @typedef {import('./snapshot-types').Repeat} Repeat */

/** @typedef {{ kind?: string, deck: string }} Aimed  a target as the run reads which talk it opens */

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GPU_ARGS = ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'];   // (no GPU-disabling flags: the figure is drawn, in software)
const t = () => performance.now();
const say = (m) => console.log(`[snapshot ${new Date().toISOString().slice(11, 19)}] ${m}`);
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const PAD_UA = 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

/** The runner's own watchdog: a page that does not answer in `ms` is closed (a Promise.race alone would leave the late work running) and the step fails by name. */
export async function guarded(page, ms, label, fn, last) {
  let timer;
  // (`last`: what to read from the page before it is discarded, at most 2 s: the page's own log of where the time went)
  const end = async () => { if (last) await Promise.race([last().catch(() => undefined), new Promise((ok) => setTimeout(ok, 2000))]); };
  const said = ms < 10000 ? `${ms} ms` : `${Math.round(ms / 1000)} s`;
  const dead = new Promise((_, no) => { timer = setTimeout(() => { end().finally(() => { page.close({ runBeforeUnload: false }).catch(() => undefined); no(new Error(`${label}: no answer in ${said}, the page was discarded`)); }); }, ms); });
  try { return await Promise.race([fn(), dead]); } finally { clearTimeout(timer); }
}

/** A call into the page that never throws across the bridge: a refused request comes back as a named failure ({ ok: false, code, phase, message }). */
export const call = (page, fn, arg) => page.evaluate(async ({ src, arg }) => {
  try { return { ok: true, v: await (0, eval)(src)(arg) }; } catch (/** @type {any} */ e) {
    return { ok: false, code: e?.code ?? 'page-error', phase: e?.phase ?? '', message: String(e?.message ?? e) };
  }
}, { src: fn.toString(), arg });

export async function launch(o) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const root = process.getuid?.() === 0;
  const sandbox = !(o.noSandbox || root);
  if (!sandbox) say('the browser sandbox is off (running as root or asked): trusted local or preview content only');
  const browser = await chromium.launch({ args: GPU_ARGS, chromiumSandbox: sandbox });
  return { browser, sandbox };
}

/** One page on one screen size: a fresh non-persistent context with service workers blocked, the snapshot address, the app up. Returns its timings and what the page says about itself.
 *  @returns {Promise<Opened>} */
export async function openPage(browser, base, dev, first, o) {
  const t0 = t(), errors = /** @type {Opened['errors']} */ ([]), marks = /** @type {Opened['marks']} */ ({});
  const ctx = await browser.newContext({
    viewport: { width: dev.w, height: dev.h }, deviceScaleFactor: dev.dpr, serviceWorkers: 'block', hasTouch: dev.touch, isMobile: dev.touch,
    ...(dev.touch ? { userAgent: dev.phone ? PHONE_UA : PAD_UA } : {}),
  });
  await o.routes?.(ctx);
  const page = await ctx.newPage();
  let phase = 'boot';
  page.on('pageerror', (e) => errors.push({ phase, kind: 'pageerror', text: String(e.message ?? e).slice(0, 400) }));
  page.on('console', (m) => { if (m.type() === 'error') errors.push({ phase, kind: 'console', text: m.text().slice(0, 300) }); });
  page.on('crash', () => errors.push({ phase, kind: 'crash', text: 'the page crashed' }));
  page.on('requestfailed', (r) => { if (/\.(js|mjs|css|woff2?|bin|json)(\?|$)/.test(r.url())) errors.push({ phase, kind: 'resource', text: `${r.url().slice(-80)}: ${r.failure()?.errorText}` }); });
  const q = new URLSearchParams({ capture: '', snapshot: '', look: first.look, preset: first.preset ?? 'healthy', chevrons: first.chevrons ? '1' : '0' });
  const url = `${base}?${q.toString().replace('capture=', 'capture').replace('snapshot=', 'snapshot')}`;
  const refused = new Promise((_, no) => { page.on('console', (m) => { if (/\[snapshot\] not mounted|one coordinator per page/.test(m.text())) no(new Error(m.text())); }); });
  refused.catch(() => undefined);
  await guarded(page, o.startCapMs, 'start', () => Promise.race([refused, (async () => {
    await page.goto(url, { waitUntil: 'load', timeout: o.startCapMs }); marks.loadMs = t() - t0;
    await page.waitForFunction(() => !!window.__snapshot, null, { timeout: o.startCapMs, polling: 250 }).catch(() => { throw new Error('window.__snapshot never appeared: the page is not a snapshot page (a conflicting ?flag, a live build, or a start that failed)'); });
    marks.apiMs = t() - t0;
    await page.evaluate(() => window.__snapshot.ready); marks.readyMs = t() - t0;
  })()]));
  const env = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return { webgl2: !!gl, renderer: gl && ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null, facts: window.__snapshot.facts() };
  });
  if (!env.webgl2) throw new Error('no WebGL2 in this browser: a snapshot of a layout-only page is refused');
  if (!env.facts.canvasW || !env.facts.canvasH) throw new Error('the figure has no drawing buffer: a layout-only page is refused');
  if (env.facts.lite) throw new Error('the page is on the lite figure; a snapshot is the full figure');
  phase = 'run';
  return { ctx, page, errors, marks, env, setPhase: (/** @type {string} */ p) => { phase = p; }, bootMs: t() - t0 };
}

/** Plain browser screenshot of the composited viewport, or the same through CDP (fromSurface, optimizeForSpeed). */
async function grab(P, method) {
  if (method === 'cdp') {
    P.cdp ??= await P.ctx.newCDPSession(P.page);
    const r = await P.cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false, optimizeForSpeed: true });
    return Buffer.from(r.data, 'base64');
  }
  return P.page.screenshot({ type: 'png', fullPage: false, animations: 'allow', scale: 'device' });
}

/** One target, start to end: prepare, screenshot, verify, write, release. Returns the shot's record; a picture is written only when the page vouched for it. */
async function startProfile(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start');
  return cdp;
}
/** The profile written whole, and the 15 functions and 8 files with the most self time printed (ms, from the samples' own time stamps). */
async function stopProfile(cdp, path, id) {
  const { profile } = await cdp.send('Profiler.stop');
  await cdp.detach().catch(() => undefined);
  writeFileSync(path, JSON.stringify(profile));
  const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n]));
  for (let i = 0; i < profile.samples.length; i++) {
    const n = byId.get(profile.samples[i]), dt = (profile.timeDeltas[i + 1] ?? 0) / 1000;
    if (n) self.set(n.id, (self.get(n.id) ?? 0) + dt);
  }
  const fns = new Map(), files = new Map();
  for (const [nid, ms] of self) {
    const f = byId.get(nid).callFrame, file = (f.url || '(' + f.functionName + ')').replace(/^.*\/(src|node_modules|@fs)\//, '$1/').replace(/\?.*$/, '');
    const key = `${f.functionName || '(anonymous)'} ${file}:${f.lineNumber + 1}`;
    fns.set(key, (fns.get(key) ?? 0) + ms); files.set(file, (files.get(file) ?? 0) + ms);
  }
  const top = (m, k) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([name, ms]) => `  ${ms.toFixed(1).padStart(7)} ms  ${name}`).join('\n');
  say(`${id}: profile (self time) by function:\n${top(fns, 15)}\n${id}: by file:\n${top(files, 8)}\n${id}: written ${path}`);
}
const TRACE_CATS = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'cc', 'gpu', 'viz', 'toplevel', 'v8.execute', 'renderer.scheduler',
  'disabled-by-default-devtools.timeline.invalidationTracking'];
async function startTrace(page) {
  const cdp = await page.context().newCDPSession(page);
  const events = [];
  cdp.on('Tracing.dataCollected', (e) => { for (const v of e.value) events.push(v); });
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: TRACE_CATS } });
  return { cdp, events };
}
/** The trace written whole (opens in Chrome's Performance panel), and the renderer main thread's longest events printed with their children over 20 ms. */
async function stopTrace({ cdp, events }, path, id) {
  const done = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok));
  await cdp.send('Tracing.end'); await done; await cdp.detach().catch(() => undefined);
  writeFileSync(path, JSON.stringify({ traceEvents: events }));
  const names = new Map();
  for (const e of events) if (e.ph === 'M' && e.name === 'thread_name') names.set(`${e.pid}:${e.tid}`, e.args?.name ?? '');
  const lines = [];
  for (const [key, name] of names) {
    if (!/CrRendererMain|CrGpuMain|VizCompositor|Compositor$/.test(name)) continue;
    const mine = events.filter((e) => `${e.pid}:${e.tid}` === key && e.ph === 'X' && e.dur >= 20000).sort((a, b) => a.ts - b.ts);
    const t0 = events.reduce((m, e) => (e.ts > 0 && e.ts < m ? e.ts : m), Infinity);
    for (const e of mine) lines.push(`  ${name.padEnd(15)} ${((e.ts - t0) / 1000).toFixed(0).padStart(6)} ms  ${(e.dur / 1000).toFixed(1).padStart(7)} ms  ${e.name}`);
  }
  // (what made the page's styles be worked out again: the invalidation reasons by element, most first; a whole page's styles at every change is ~1,500 elements, 25 to 140 ms each)
  const why = new Map();
  for (const e of events) {
    if (!/InvalidationTracking$/.test(e.name)) continue;
    const d = e.args?.data ?? {}, key = `${e.name.replace('InvalidationTracking', '')}: ${d.reason ?? d.changedAttribute ?? d.changedClass ?? d.changedId ?? d.changedPseudo ?? d.invalidationSet?.[0] ?? ''} on ${d.nodeName ?? '?'}`;
    why.set(key, (why.get(key) ?? 0) + 1);
  }
  const whyTop = [...why].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, n]) => `  ${String(n).padStart(5)}  ${k}`).join('\n');
  say(`${id}: style invalidations, most first:\n${whyTop}`);
  say(`${id}: trace, events over 20 ms by thread:\n${lines.slice(0, 120).join('\n')}\n${id}: written ${path}`);
}
export async function takeShot(P, target, o, dir, method) {
  const id = target?.id ?? 'invalid';
  /** @type {Shot} */
  const rec = { id, target, ok: false, reason: '', timings: {}, ticket: null, bytes: 0, sha: '', draws: {} };
  const s0 = (await call(P.page, () => window.__snapshot.stats())).v;
  const errors0 = P.errors.length;
  const tp = t();
  // microscopy is made once per page and takes minutes on a software renderer: its own cap, and a line of progress every 30 s from the page's log
  const cap = target?.kind === 'micro' ? Math.max(o.shotCapMs, o.microCapMs) : o.shotCapMs;
  const ticker = target?.kind === 'micro' ? setInterval(() => { P.page.evaluate(() => window.__snapshot.trace().at(-1)).then((l) => say(`${id}: ${l ?? 'waiting'}`)).catch(() => undefined); }, 30000) : null;
  // (a page that does not answer is closed by the watchdog and the shot is a named failure, never a hang)
  let lastTrace = /** @type {{ trace: string[], stats: import('../src/debug/snapshot/types.ts').Stats } | null} */ (null);
  const readLast = async () => { lastTrace = await P.page.evaluate(() => ({ trace: window.__snapshot.trace(), stats: window.__snapshot.stats() })); };
  // (--profile: the main thread's CPU profile over the prepare, with the functions and files that took the most of it printed; the .cpuprofile opens in Chrome's DevTools)
  const prof = o.profile ? await startProfile(P.page) : null;
  // (--trace: Chrome's own timeline over the prepare, the main thread's long tasks by what Chrome named them: a held thread with no script in it, 12 Dec, a second after the draw)
  const tracing = o.trace ? await startTrace(P.page) : null;
  const prep = await guarded(P.page, cap, `prepare ${id}`, () => call(P.page, (x) => window.__snapshot.prepare(x), target), readLast)
    .catch((e) => ({ ok: false, code: 'runner-timeout', phase: 'runner', message: String(e.message ?? e) })).finally(() => clearInterval(/** @type {NodeJS.Timeout} */ (ticker)));
  rec.timings.prepareMs = ms1(t() - tp);
  if (prof) await stopProfile(prof, join(dir, `${id}.cpuprofile`), id);
  if (tracing) await stopTrace(tracing, join(dir, `${id}.trace.json`), id);
  // (the figure draws the prepare cost: each is half a second to a second and a half on the software renderer)
  rec.sceneDraws = ((await call(P.page, () => window.__snapshot.stats()).catch(() => null))?.v?.draws ?? s0.draws) - s0.draws;
  rec.trace = await P.page.evaluate(() => window.__snapshot.trace()).catch(() => lastTrace?.trace ?? []);
  if (lastTrace) rec.phasesAtStop = lastTrace.stats?.phases;
  if (!prep.ok) { rec.reason = `${prep.code} in ${prep.phase || 'page'}: ${prep.message}`; rec.code = prep.code; return rec; }
  let ticket = rec.ticket = prep.v;
  // (--press <label>: the slide's compare button of that name is clicked, as a finger does, and the page is waited for until it settles; the picture is of the pressed state)
  if (o.press) {
    const pressed = await call(P.page, (x) => /** @type {Required<typeof window.__snapshot>} */ (window.__snapshot).again(x.ticket, async () => {
      const el = [...document.querySelectorAll('.pz-ab:not(.pz-strain) > .pz-abb')].find((b) => (b.textContent || '').trim() === x.label);
      if (!el) throw new Error(`no button called ${x.label}`);
      /** @type {HTMLElement} */ (el).click();
      await new Promise((r) => setTimeout(r, 4000));
    }), { ticket, label: o.press });
    if (!pressed.ok) { rec.reason = `press ${o.press}: ${pressed.message}`; rec.code = 'press'; return rec; }
    ticket = rec.ticket = pressed.v;
  }
  rec.phases = (await call(P.page, () => window.__snapshot.stats())).v.phases;
  try {
    const ts = t();
    const png = await guarded(P.page, o.shotCapMs, `screenshot ${id}`, () => grab(P, method));
    await o.afterShot?.(P);   // (a test's hand: change the page between the picture and its check)
    rec.timings.screenshotMs = ms1(t() - ts);
    const v = await call(P.page, (x) => window.__snapshot.verify(x), ticket);
    const s1 = (await call(P.page, () => window.__snapshot.stats())).v;
    rec.draws = { before: s0.draws, atTicket: ticket.draw, after: s1.draws, duringScreenshot: s1.draws - ticket.draw };
    if (!v.ok || !v.v.valid) { rec.reason = `verify: ${v.ok ? v.v.reasons.join('; ') : v.message}`; rec.code = 'verify'; return rec; }
    // a file the page asked for that did not load (a font, a baked part), a script error or a crash while this shot was made: the picture may be missing it, so it is not accepted
    const bad = P.errors.filter((e, i) => e.kind === 'resource' || (i >= errors0 && (e.kind === 'pageerror' || e.kind === 'crash')));
    if (bad.length) { rec.reason = `page-error: ${bad.map((e) => `${e.kind} ${e.text}`).join('; ').slice(0, 400)}`; rec.code = 'page-error'; return rec; }
    if (!dir) { rec.ok = true; rec.bytes = png.length; return rec; }
    const tw = t();
    writeAtomic(`${dir}/${id}.png`, png);
    rec.timings.writeMs = ms1(t() - tw);
    rec.bytes = png.length; rec.sha = sha(png); rec.ok = true;
    return rec;
  } finally {
    if (!P.page.isClosed()) await P.page.evaluate((x) => window.__snapshot.release(x), ticket).catch(() => undefined);
  }
}

const decode = (path) => decodePng(readFileSync(path));

/** A, B, A: the pictures and the page's own keys for a repeat must agree. Records the pixel count that differs at no tolerance and at the board's. */
function repeatCheck(dir, a, b) {
  /** @type {Repeat} */
  const out = { of: a.id, repeat: b.id, reasons: sameStateReasons(a, b), changed0: null, changed12: null };
  if (a.ok && b.ok) {
    const pa = decode(`${dir}/${a.id}.png`), pb = decode(`${dir}/${b.id}.png`);
    if (pa.w !== pb.w || pa.h !== pb.h) out.reasons.push('the two pictures differ in size');
    else {
      out.changed0 = diffPixels(pa.data, pb.data, pa.w, pa.h, 0).changed;
      const d = diffPixels(pa.data, pb.data, pa.w, pa.h);
      out.changed12 = d.changed; out.total = pa.w * pa.h;
      // (the two pictures and where they differ, on the contact sheet: red is more than 12 levels, the board's own tolerance, never relaxed)
      out.pathA = `${dir}/${a.id}.png`; out.pathB = `${dir}/${b.id}.png`; out.diffPath = `${dir}/repeat-${b.id}.png`;
      writeFileSync(out.diffPath, encodePng(pa.w, pa.h, d.image));
      if (/** @type {number} */ (out.changed12) > 0) out.reasons.push(`${out.changed12} pixels differ by more than 12 levels (${((/** @type {number} */ (out.changed12) / out.total) * 100).toFixed(
        2)}%)`);
    }
  } else out.reasons.push('one of the two was not taken');
  out.ok = out.reasons.length === 0;
  return out;
}

async function runSet(P, entries, o, dir, method, suffix = '') {
  const recs = /** @type {Shot[]} */ ([]);
  for (const e of entries) {
    P.setPhase(e.target.id);
    const target = suffix ? { ...e.target, id: `${e.target.id}${suffix}` } : e.target;
    recs.push(await takeShot(P, target, o, dir, method));
    const r = /** @type {Shot} */ (recs.at(-1));
    // a target asked to end in a named refusal (a moving slide) has given the answer it should: it is reported as unsupported, with no picture
    if (!r.ok && (r.code === 'unsupported-moving' || r.code === 'perpetual-motion')) { r.unsupported = true; r.expected = e.expect === r.code; }
    say(`${r.id}: ${r.ok ? 'ok' : r.unsupported ? `${r.expected ? 'unsupported, as expected' : 'UNSUPPORTED, not expected'} (${r.code})` : `FAILED (${r.reason})`} prepare ${r.timings.prepareMs} ms, ${r.sceneDraws} figure draw(s)${r.timings.screenshotMs !== undefined ? `, screenshot ${r.timings.screenshotMs} ms` : ''}${r.draws.duringScreenshot ? `, ${r.draws.duringScreenshot} draw(s) during the screenshot` : ''}`);
  }
  return recs;
}

/** The three probes of the baseline, on an already paused page: the same state twice, only a DOM overlay changed, then the camera changed. Reads the real draw counter around each screenshot. */
async function probes(P, o, method) {
  const out = /** @type {import('./snapshot-types').Probe[]} */ ([]), draws = async () => (await call(P.page, () => window.__snapshot.stats())).v.draws;
  const shot = async (/** @type {string} */ name) => { const d0 = await draws(), ts = t(); const png = await grab(P, method); const ms = ms1(t() - ts);
    out.push({ name, screenshotMs: ms, draws: (await draws()) - d0, bytes: png.length }); };
  P.setPhase('probe');
  const base = { id: 'probe-a', preset: 'healthy', view: 'anatomic', look: 'light', orbitDeg: 0, panel: 'none', chevrons: false };
  const a = await call(P.page, (x) => window.__snapshot.prepare(x), base);
  if (!a.ok) return [{ name: 'probe setup', error: a.message }];
  await shot('same state, first'); await shot('same state, second');
  await P.page.evaluate(() => { const e = /** @type {HTMLElement | null} */ (document.querySelector('.stage-credit')); if (e) e.style.visibility = 'hidden'; });
  await shot('DOM overlay changed (no camera move)');
  await P.page.evaluate(() => { const e = /** @type {HTMLElement | null} */ (document.querySelector('.stage-credit')); if (e) e.style.visibility = ''; });
  await call(P.page, (x) => window.__snapshot.release(x), a.v);
  const b = await call(P.page, (x) => window.__snapshot.prepare(x), { ...base, id: 'probe-turn', orbitDeg: 15 });
  if (b.ok) { await shot('camera changed (figure turned 15 degrees)'); await call(P.page, (x) => window.__snapshot.release(x), b.v); }
  else out.push({ name: 'camera changed', error: b.message });
  return out;
}

/** Playwright's PNG against a CDP screenshot of the same paused page, alternating, with the decode and the write in the time. Faster is kept only if the decoded pixels match. */
async function compareMethods(P, o, n = 5) {
  P.setPhase('methods');
  const a = await call(P.page, (x) => window.__snapshot.prepare(x), { id: 'method-a', preset: 'healthy', view: 'anatomic', look: 'light', orbitDeg: 0, panel: 'none', chevrons: false });
  if (!a.ok) return { error: a.message };
  const res = { playwright: /** @type {number[]} */ ([]), cdp: /** @type {number[]} */ ([]) };
  let equal = true, last = /** @type {{ playwright?: ReturnType<typeof decodePng>, cdp?: ReturnType<typeof decodePng> }} */ ({});
  for (let i = 0; i < n; i++) for (const m of (i % 2 ? ['cdp', 'playwright'] : ['playwright', 'cdp'])) {
    const ts = t(); const png = await grab(P, m); const dec = decodePng(png); res[m].push(ms1(t() - ts)); last[m] = dec;
  }
  const A = /** @type {ReturnType<typeof decodePng>} */ (last.playwright), B = /** @type {ReturnType<typeof decodePng>} */ (last.cdp);
  const sameSize = A.w === B.w && A.h === B.h;
  const changed = sameSize ? diffPixels(A.data, B.data, A.w, A.h, 0).changed : -1;
  equal = sameSize && changed === 0;
  await call(P.page, (x) => window.__snapshot.release(x), a.v);
  return { playwright: summary(res.playwright), cdp: summary(res.cdp), pixelsDiffer: changed, identical: equal };
}

function writeReports(dir, run, recs, repeats, rows) {
  writeFileSync(`${dir}/run.json`, JSON.stringify({ ...run, counts: runCounts(rows, repeats), shots: recs.map(({ target, ...r }) => ({ ...r, target })), repeats }, null, 1));
  for (const r of recs) writeFileSync(`${dir}/${r.id}${r.ok ? '' : '.failed'}.json`, JSON.stringify(r, null, 1));
  const { thumb } = THUMB;
  writeFileSync(`${dir}/index.html`, contactSheet(run, rows, thumb, repeats));
}
const THUMB = { thumb: () => '' };

async function talkSet(o) {
  const d = await loadBuiltin(o.talk);
  if (!d) throw new Error(`no talk ${o.talk}`);
  const slides = stopsOf(d).flatMap((st) => (st.kind === 'slide' ? [st.slide.id] : [])), from = (o.from ?? 1) - 1, n = o.count ?? 25;
  const pick = slides.slice(from, from + n);
  const entries = /** @type {import('./snapshot-manifest.ts').Entry[]} */ ([]);
  for (let p = 1; p <= (o.passes ?? 1); p++) {
    for (const [i, s] of pick.entries()) {
      entries.push({ target: { kind: /** @type {'slide'} */ ('slide'), id: `${o.talk}-${from + i + 1}-${s}${p > 1 ? `-pass${p}` : ''}`, deck: o.talk, slide: s, beat: /** @type {'rest'} */ ('rest'),
        hides: [], look: 'light', chevrons: false } });
    }
  }
  return { id: `talk-${o.talk}`, title: `${o.talk}: slides ${from + 1} to ${from + pick.length}, ${o.passes ?? 1} pass(es)`, entries };
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  // (--talk <deck> [--from k] [--count n] [--passes p]: that talk's slides k..k+n-1 in order, each at rest, the whole run p times on the one page: the warm throughput of a talk,
  //  the first pass's first slide being the cold one)
  const set0 = /** @type {import('./snapshot-manifest.ts').SnapSet} */ (o.talk ? await talkSet(o) : setOf(o.set)),
    dev = /** @type {import('./snapshot-types').Device} */ (deviceOf(o.device));
  if (o.talk) o.set = `talk-${o.talk}`;
  // (--only <id>: one target of the set, taken once, no second try on a fresh page)
  const set = o.only ? { ...set0, entries: set0.entries.filter((e) => e.target.id === o.only).map((e) => ({ ...e, sameAs: undefined })) } : set0;
  if (o.only && !set.entries.length) throw new Error(`no target ${o.only} in the set ${o.set}`);
  // (a high pixel ratio pass: the same screen at 2x or 3x, which the figure draws at in full: a drawing buffer of that many pixels each way)
  if (o.dpr) { dev.dpr = o.dpr; dev.id = `${dev.id}-dpr${o.dpr}`; }
  // (a bad manifest stops here, before any browser: the talks the slide targets name are loaded here, in Node, so a wrong talk, slide or beat is refused by name)
  const decks = /** @type {Record<string, { id: string, beats: any }[]>} */ ({});
  for (const id of new Set(set.entries.map((e) => /** @type {Aimed} */ (e.target)).filter((x) => x.kind === 'slide').map((x) => x.deck))) {
    const d = await loadBuiltin(id);
    if (d) decks[id] = stopsOf(d).flatMap((st) => (st.kind === 'slide' ? [{ id: st.slide.id, beats: st.beats }] : []));
  }
  checkAll(set.entries.map((e) => e.target), undefined, decks);
  const entries = set.entries;
  const runId = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outRoot = o.out ? resolve(o.out) : (existsSync('/mnt/project-files') ? '/mnt/project-files/snapshots' : resolve(ROOT, 'look/snapshots'));
  const dir = `${outRoot}/${runId}-${o.set}-${dev.id}`;
  mkdirSync(dir, { recursive: true });
  const commit = (() => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'unknown'; } })();
  let server = null, base = o.base;
  const T0 = t();
  if (!base) {
    // (the baked files the page reads; the talks' chart files only for the talks this set opens, never all forty)
    const decksNeeded = [...new Set(entries.map((e) => /** @type {Aimed} */ (e.target)).filter((x) => x.kind === 'slide').map((x) => x.deck))].join(',');
    spawnSync(process.execPath, [resolve(ROOT, 'scripts/ensure-baked.mjs')], { stdio: 'inherit', env: { ...process.env, PPS_BAKE_DECKS: decksNeeded } });
    const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href);
    server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
    await server.listen();
    base = `http://127.0.0.1:${server.httpServer.address().port}/`;
    say(`dev server up at ${base}`);
  }
  if (!base.endsWith('/')) base += '/';
  const serverMs = t() - T0;
  const { thumb } = await import('./daily-check.mjs');
  THUMB.thumb = thumb;
  const { browser, sandbox } = await launch(o);
  let code = 0;
  try {
    say(`browser ${browser.version()} · ${dev.w} x ${dev.h} at ${dev.dpr}x · set ${o.set} · build ${commit} · sandbox ${sandbox ? 'on' : 'off'}`);
    let P = await openPage(browser, base, dev, entries[0].target, o);
    // (every face the page declares is read in before the first picture, whatever the set: a face first used by a figure's own names loaded while that picture was photographed)
    await P.page.evaluate(() => window.__snapshot.faces?.());
    // (page start: the set's talks read in once, so a slide's time is the slide's, not its talk's first fetch: the 12 Dec run spent 2.9 s of circ-ladder there)
    const decksOpened = [...new Set(entries.map((e) => /** @type {Aimed} */ (e.target)).filter((x) => x.kind === 'slide').map((x) => x.deck))];
    if (decksOpened.length) {
      const tw = t();
      const open = /** @type {Aimed | undefined} */ (entries.find((e) => /** @type {Aimed} */ (e.target).kind === 'slide')?.target)?.deck;
      const made = await P.page.evaluate(([d, o]) => window.__snapshot.warm?.(d, o), [decksOpened, open]);
      say(`talks read in as part of page start: ${decksOpened.join(', ')}; ${open} opened${made ? `; ${made}` : ''}; ${Math.round(t() - tw)} ms`);
    }
    say(`page up in ${Math.round(P.bootMs)} ms (load ${Math.round(/** @type {number} */ (P.marks.loadMs))}, api ${Math.round(/** @type {number} */ (P.marks.apiMs))}, ready ${Math.round(
      /** @type {number} */ (P.marks.readyMs))}) · ${P.env.renderer} · drawing buffer ${P.env.facts.canvasW} x ${
      P.env.facts.canvasH} (css ${P.env.facts.cssW} x ${P.env.facts.cssH}, dpr ${P.env.facts.dpr})`);
    /** @type {import('./snapshot-types').Run} */
    const run = { id: runId, set: o.set, device: o.device, viewport: { w: dev.w, h: dev.h, dpr: dev.dpr }, commit, browser: browser.version(), sandbox, renderer: P.env.renderer,
      facts: P.env.facts, base, serverMs: ms1(serverMs), bootMs: ms1(P.bootMs), marks: P.marks, startedAt: new Date().toISOString() };
    const method = 'playwright';
    // the set, once; a target that failed is taken once more on a fresh page, and both attempts stay in the report (the first is quarantined, never replaced)
    let recs = await runSet(P, entries, o, dir, method);
    for (const [i, r] of recs.entries()) {
      if (r.ok || (r.unsupported && r.expected) || o.only || o.talk) continue;
      say(`${r.id} failed once (${r.code}); a fresh page, one more try`);
      r.quarantined = true;
      await P.ctx.close().catch(() => undefined);
      P = await openPage(browser, base, dev, entries[i].target, o);
      const again = await takeShot(P, { ...entries[i].target }, o, dir, method);
      again.attempt = 2; again.firstAttempt = { reason: r.reason, code: r.code, timings: r.timings };
      recs[i] = again;
      say(`${again.id}: ${again.ok ? 'ok on the second page' : `FAILED again (${again.reason})`}`);
    }
    // (a talk run: each pass's prepare times, taken slides only, and what was not taken)
    if (o.talk) {
      for (let p = 1; p <= (o.passes ?? 1); p++) {
        const mine = recs.filter((r) => (p === 1 ? !/-pass\d+$/.test(r.id) : r.id.endsWith(`-pass${p}`)));
        const ms = mine.filter((r) => r.ok).map((r) => /** @type {number} */ (r.timings.prepareMs)).sort((a, b) => a - b),
          q = (/** @type {number} */ k) => ms[Math.min(ms.length - 1, Math.floor(k * ms.length))];
        say(`pass ${p}: ${ms.length} of ${mine.length} taken; prepare median ${q(0.5)} ms, p90 ${q(0.9)} ms, fastest ${ms[0]} ms, slowest ${ms.at(-1)} ms`
          + `${mine.some((r) => !r.ok) ? `; not taken: ${mine.filter((r) => !r.ok).map((r) => `${r.id} (${r.code ?? r.reason})`).join(', ')}` : ''}`);
      }
    }
    const repeats = /** @type {Repeat[]} */ ([]);
    for (const e of entries) if (e.sameAs) repeats.push(repeatCheck(dir, /** @type {Shot} */ (recs.find((r) => r.id === e.sameAs)), /** @type {Shot} */ (recs.find((r) => r.id === e.target.id))));
    for (const rp of repeats) say(`${rp.repeat} against ${rp.of}: ${rp.ok ? `same state, ${rp.changed0} pixels differ (${rp.changed12} by more than 12 levels)` : `DISAGREES (${rp.reasons.join('; ')})`}`);
    const rows = recs.map((r) => ({ id: r.id, state: r.ok ? 'taken' : r.unsupported && r.expected ? 'unsupported' : 'failed', reason: r.unsupported ? `unsupported: ${r.reason}` : r.reason,
      note: r.ok ? `prepare ${r.timings.prepareMs} ms (${r.sceneDraws} figure draw(s)), screenshot ${r.timings.screenshotMs} ms, ${r.bytes} bytes` : 'not taken',
      baseline: o.baseline && existsSync(`${o.baseline}/${r.id}.png`) ? `${o.baseline}/${r.id}.png` : '', candidate: r.ok ? `${dir}/${r.id}.png` : '', diff: '' }));
    for (const r of rows) {
      if (!r.baseline || !r.candidate) continue;
      const a = decode(r.candidate), b = decode(r.baseline);
      if (a.w === b.w && a.h === b.h) { const d = diffPixels(a.data, b.data, a.w, a.h); const p = `${dir}/diff-${r.id}.png`; writeFileSync(p, encodePng(a.w, a.h, d.image)); r.diff = p; r.note += `; ${d.percent.toFixed(2)}% of pixels differ from the baseline`; }
      else r.note += '; size differs from the baseline';
    }
    run.pageErrors = P.errors;
    run.totalMs = ms1(t() - T0);
    if (o.benchmark) {
      const bench = /** @type {Required<import('./snapshot-types').Bench>} */ ({ shots: o.shots, boots: [] });
      bench.probes = o.probes ? await probes(P, o, method) : [];
      bench.methods = await compareMethods(P, o);
      for (const x of bench.probes) say(`probe ${x.name}: screenshot ${x.screenshotMs} ms, ${x.draws} draw(s)`);
      say(`screenshot methods: playwright ${bench.methods.playwright?.median} ms median, cdp ${bench.methods.cdp?.median} ms; decoded pixels ${bench.methods.identical ? 'identical' : `differ (${bench.methods.pixelsDiffer})`}`);
      // warm: the set again and again on the same page; each shot has its own output id, nothing is written but the first set's pictures
      const warm = /** @type {Shot[]} */ ([]), start = await call(P.page, () => window.__snapshot.stats());
      let rep = 0;
      while (warm.length < o.shots) {
        rep++;
        const rs = await runSet(P, entries, o, null, method, `-w${String(rep).padStart(2, '0')}`);
        warm.push(...rs);
      }
      const end = await call(P.page, () => window.__snapshot.stats());
      bench.warm = Object.fromEntries([...new Set(entries.map((e) => e.target.id))].map((id) => [id, {
        prepare: summary(warm.filter((r) => r.id.startsWith(`${id}-w`) && r.ok).map((r) => r.timings.prepareMs)), screenshot: summary(warm.filter((r) => r.id.startsWith(`${id}-w`) && r.ok).map((r) => r.timings.screenshotMs)), failures: warm.filter((r) => r.id.startsWith(`${id}-w`) && !r.ok).length,
      }]));
      bench.warmAll = { prepare: summary(warm.filter((r) => r.ok).map((r) => r.timings.prepareMs)), screenshot: summary(warm.filter((r) => r.ok).map((r) => r.timings.screenshotMs)), failures: warm.filter((r) => !r.ok).length, shots: warm.length };
      bench.phases = Object.fromEntries(['reset', 'model', 'ui', 'settle', 'commit'].map((p) => [p, summary(warm.filter((r) => r.ok &&
        r.phases).map((r) => /** @type {Record<string, number>} */ (r.phases)[p]))]));
      bench.drawsDuringScreenshot = summary(warm.filter((r) => r.ok).map((r) => r.draws.duringScreenshot));
      bench.clockBefore = start.v.clock; bench.clockAfter = end.v.clock;
      bench.sceneDrawsWarm = end.v.draws - start.v.draws;
      run.benchmark = bench;
      run.totalMs = ms1(t() - T0);
      say(`warm: ${warm.length} shots, prepare median ${bench.warmAll.prepare?.median} ms p95 ${bench.warmAll.prepare?.p95}, screenshot median ${bench.warmAll.screenshot?.median} ms p95 ${bench.warmAll.screenshot?.p95}; ${bench.sceneDrawsWarm} scene draws, ${bench.warmAll.failures} failed; holds ${bench.clockBefore.holds.length} -> ${bench.clockAfter.holds.length}, timers ${bench.clockBefore.timers} -> ${bench.clockAfter.timers}`);
    }
    writeReports(dir, run, recs, repeats, rows);
    const counts = runCounts(rows, repeats);
    say(`${countsLine(counts)}; total ${Math.round(run.totalMs)} ms (server ${Math.round(serverMs)}, page ${Math.round(run.bootMs)}); files in ${dir}`);
    code = counts.ok ? 0 : 1;
    await P.ctx.close().catch(() => undefined);
  } catch (e) { console.error(`snapshot: ${/** @type {Error} */ (e).stack ?? e}`); code = 2; }
  finally { await browser.close().catch(() => undefined); await server?.close().catch(() => undefined); }
  return code;
}

if (import.meta.url === `file://${process.argv[1]}`) main().then((c) => process.exit(c), (e) => { console.error(e); process.exit(2); });
