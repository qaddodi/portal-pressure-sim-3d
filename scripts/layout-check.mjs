#!/usr/bin/env node
// `npm run layout-check`: the no-GPU headless run for everything that is not pixels (card sizes, placement, clipping, overlap, covered text, labels, menus, the copyright line).
// It starts the dev server, opens the app with `?layout&audit=here` (no WebGL, no figure drawn: src/boot/layout-only.ts) in a headless Chromium at each screen size, walks the
// self-test at speed 20 and prints only the layout findings. Timing findings (frame rates, stalls, fades) are not valid without a GPU and are left out, and said so.
// Full GPU runs stay for how the figure looks (colour, shape, shaders). The owner's rule 20 still applies: a headless run needs his OK, each time, unless he has said otherwise.
//
//   npm run layout-check [-- --sizes iphone,ipad,mac] [--depth quick|full] [--speed 20] [--json] [--print] [--words-top] [--safe 62,0,34,0] [--screen 440x736] [--query k=v] [--out f.json] [--talks a,b] [--changed [ref]] [--share 3/8] [--url <published copy>] [--tap-update] [--tap-write] (docs/audit.md)
//
// Exit 0: no layout finding. Exit 1: findings (listed). Exit 2: the run itself failed (no browser, page error).
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
import { FRAME_LIMITED_KINDS } from '../src/ui/debug/audit/speed.ts';
import { DEVICES } from '../src/ui/debug/devices.ts';
import { changedTalks } from './changed-talks.mjs';
import { NO_GPU, browserModule, noChartPixels, servePage } from './app-page.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** Findings that read frames, the GPU, the figure's own canvas or the speed of a fade: not valid with no figure drawn and a sped-up clock.
 *  (`a11y-figure-named` reads the stage canvas's aria-label; the layout stage has no canvas, so the rule found a chart's canvas instead and warned on 164 steps of one iPhone walk, 27 Nov.) */
export const NOT_LAYOUT = new Set([...FRAME_LIMITED_KINDS, 'a11y-figure-named', 'stall', 'low-fps', 'gpu-bound', 'gpu-memory-climb', 'slow-load', 'anim-too-fast', 'fade-slow', 'fade-instant', 'fade-under-stall', 'tab-hidden']);
export const DEFAULT_SIZES = ['iphone', 'ipad', 'mac'];

/** @typedef {Record<'sizes', string[]> & Record<'depth' | 'query', string> & Record<'speed' | 'capMs', number> & Record<'json' | 'print' | 'wordsTop', boolean>} Basic */
/** @typedef {{ cards?: string, out?: string, rest?: boolean, tapUpdate?: boolean, tapWrite?: boolean, talks: string[] | null, changed: string | null, url: string | null }} Named */

/** @typedef {Basic & Named & { safe: Record<'top' | 'right' | 'bottom' | 'left', number> | null, screen: { w: number, h: number } | null, share: { i: number, n: number } | null }} Args */

/** The command line as plain choices. Pure (tests/layout-check.test.ts). */
export function parseArgs(argv) {
  /** @type {Args} */
  const o = { sizes: DEFAULT_SIZES, depth: 'quick', speed: 20, json: false, print: false, capMs: 600000, wordsTop: false, safe: null, screen: null, query: '', talks: null, changed: null, share: null, url: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--sizes') o.sizes = String(argv[++i] ?? '').split(',').filter(Boolean);
    else if (a === '--depth') o.depth = argv[++i] === 'full' ? 'full' : 'quick';
    else if (a === '--speed') o.speed = Math.max(1, Math.min(20, Number(argv[++i]) || 20));
    else if (a === '--cap') o.capMs = Math.max(10, Number(argv[++i]) || 600) * 1000;
    else if (a === '--json') o.json = true;
    else if (a === '--print') o.print = true;
    else if (a === '--cards') o.cards = argv[++i];
    else if (a === '--out') o.out = argv[++i];
    else if (a === '--tap-update') o.tapUpdate = true;
    else if (a === '--tap-write') o.tapWrite = true;
    else if (a === '--words-top') o.wordsTop = true;
    else if (a === '--query') o.query = String(argv[++i] ?? '');
    else if (a === '--talks') { o.talks = String(argv[++i] ?? '').split(',').filter(Boolean); if (!o.talks.length) throw new Error('--talks takes talk ids: a,b'); }
    else if (a === '--changed') o.changed = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : '';
    else if (a === '--url') o.url = String(argv[++i] ?? '').replace(/\/+$/, '');
    else if (a === '--share') {
      const m = /^(\d+)\/(\d+)$/.exec(String(argv[++i] ?? ''));
      if (!m || !(+m[1] >= 1 && +m[1] <= +m[2])) throw new Error('--share takes 1/8 to 8/8');
      o.share = { i: +m[1], n: +m[2] };
    } else if (a === '--safe') {
      const n = String(argv[++i] ?? '').split(',').map(Number);
      if (n.length !== 4 || n.some((v) => !(v >= 0))) throw new Error('--safe takes top,right,bottom,left');
      o.safe = { top: n[0], right: n[1], bottom: n[2], left: n[3] };
    } else if (a === '--screen') {
      const m = /^(\d+)x(\d+)$/.exec(String(argv[++i] ?? ''));
      if (!m) throw new Error('--screen takes WIDTHxHEIGHT');
      o.screen = { w: Number(m[1]), h: Number(m[2]) };
    }
  }
  // (a window size of its own stands for the one size walked: a phone's when it is narrow)
  if (o.screen) o.sizes = [`${o.screen.w}x${o.screen.h}`];
  // (a named, changed or shared talk is walked slide by slide)
  if (o.talks || o.changed !== null || o.share) o.depth = 'full';
  const bad = o.screen ? [] : o.sizes.filter((s) => !DEVICES.some((d) => d.id === s));
  if (bad.length) throw new Error(`unknown size: ${bad.join(', ')} (known: ${DEVICES.map((d) => d.id).join(', ')})`);
  return o;
}

/** The layout findings of one audit run's data: [{ step, kind, sev, what, where }], the timing kinds left out. Pure. */
export function layoutFindings(data) {
  const out = [];
  for (const r of data?.rows ?? []) {
    for (const f of r.flags ?? []) {
      if (NOT_LAYOUT.has(f.kind) || f.sev === 'info') continue;
      out.push({ step: `${r.group} > ${r.label}`, kind: f.kind, sev: f.sev, what: f.what, where: f.where });
    }
  }
  return out;
}

/** Which list of small controls one screen is held to: by what presses it and how much room it has. Pure. */
export const tapClass = (d) => (!d.touch ? 'mouse' : Math.min(d.w, d.h) < 600 ? (d.w > d.h ? 'phone-side' : 'phone') : d.w > d.h ? 'tablet' : 'tablet-tall');

/** One walk against the list: small controls not listed or shorter than listed, and the list lowered; one the walk did not reach stays. Pure.
 *  @param {Record<string, number>} sides smallest seen per control @param {number} floor @param {Record<string, number>} [list] */
export function judgeTapSides(sides, floor, list = {}) {
  const short = (v) => Math.round(Math.max(0, floor - v) * 10) / 10;
  const found = [], lowered = { ...list };
  for (const [key, side] of Object.entries(sides)) {
    const s = short(side), was = list[key];
    if (s > 0.5 && was === undefined) found.push({ key, side, was: null });
    else if (s > 0.5 && s > was + 0.5) found.push({ key, side, was });
    if (was !== undefined) { if (s <= 0.5) delete lowered[key]; else lowered[key] = Math.min(was, s); }
  }
  const measured = Object.fromEntries(Object.entries(sides).map(([k, v]) => /** @type {[string, number]} */ ([k, short(v)])).filter(([, s]) => s > 0.5));
  return { found, lowered, measured };
}

/** The address one size opens. Pure. */
export const addressOf = (base, o) => `${base}/?layout&audit=here&speed=${o.speed}&depth=${o.depth}${o.talks ? `&talks=${o.talks.join(',')}${o.rest ? '&rest=1' : ''}` : ''}${o.query ? `&${o.query}` : ''}`;

/** Machine `i` of `n`'s talks: longest first onto the least loaded, so each talk is on exactly one. Pure. @param {[string, number][]} talks id and slides */
export function shareTalks(talks, { i, n }) {
  const load = Array(n).fill(0), at = new Map();
  for (const [id, slides] of [...talks].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))) { const k = load.indexOf(Math.min(...load)); load[k] += slides; at.set(id, k + 1); }
  return talks.map(([id]) => id).filter((id) => at.get(id) === i);
}

/** The screen one size walks: a listed device, or the `--screen` window. Pure. */
export const screenOf = (id, o) => (o.screen ? { ...o.screen, touch: o.screen.w < 1100 } : DEVICES.find((x) => x.id === id));

const say = (m) => console.log(`[layout-check ${new Date().toISOString().slice(11, 19)}] ${m}`);

async function main() {
  const o = parseArgs(process.argv.slice(2));
  if (o.print) { console.log(addressOf('http://localhost:<port>', o), o.sizes.join(',')); return 0; }
  if (o.changed !== null) {
    const c = changedTalks(o.changed || undefined);
    say(`${c.talks === null ? 'every talk' : c.talks.join(', ') || 'no talk'} to walk: ${c.why}`);
    if (c.talks?.length === 0) return 0;
    o.talks = c.talks;
  }
  if (o.share) {
    const { SOURCE_IDS } = await import('../src/decks/source.ts'), { slideCountOf } = await import('../src/decks/slide-count.ts');
    // (the views, sheets and patients go with the first share of a whole walk)
    o.rest = !o.talks && o.share.i === 1;
    o.talks = shareTalks((o.talks ?? ['hvpg', ...SOURCE_IDS.filter((id) => id !== 'hvpg')]).map((id) => [id, slideCountOf(id)]), o.share);
    say(`share ${o.share.i} of ${o.share.n}: ${o.talks.join(', ') || 'nothing'}`);
    if (!o.talks.length && !o.rest) return 0;
  }
  if (!o.url) spawnSync(process.execPath, [resolve(ROOT, 'scripts/ensure-baked.mjs')], { stdio: 'inherit' });
  const chromium = browserModule('layout-check');
  if (!chromium) return 2;
  const fs = await import('node:fs'), TAPS = resolve(ROOT, 'tests/tap-measured.json');
  const lists = fs.existsSync(TAPS) ? JSON.parse(fs.readFileSync(TAPS, 'utf8')) : {};
  const t0 = Date.now();
  const server = await servePage(o.url), base = server.base;
  say(o.url ? `walking ${base}` : 'dev server up');
  const browser = await chromium.launch({ args: NO_GPU });
  say('browser launched');
  let all = [], failed = false;
  try {
    for (const id of o.sizes) {
      const d = screenOf(id, o);
      const ctx = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: 1, hasTouch: d.touch, isMobile: false });
      const page = await ctx.newPage();
      await page.addInitScript(noChartPixels);
      if (o.safe) await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: o.safe });
      // (the key an app at the server's root keeps its settings under: state/settings.ts)
      if (o.wordsTop) await page.addInitScript(() => localStorage.setItem('pps3d.settings.v1', JSON.stringify({ wordsTop: true })));
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message ?? e)));
      const s0 = Date.now(), lines = [], open = new Set();
      page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' || /boot|audit/i.test(m.text())) lines.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
      page.on('request', (r) => open.add(r.url())); page.on('requestfinished', (r) => open.delete(r.url())); page.on('requestfailed', (r) => { open.delete(r.url()); lines.push(`request failed: ${r.url()}`); });
      say(`opening ${addressOf(base, o)}`);
      await page.goto(addressOf(base, o), { waitUntil: 'commit', timeout: 60000 }); say('page answered');
      try { await page.waitForFunction(() => window.pps && window.pps.audit, null, { timeout: 90000, polling: 200 }); } catch (e) {
        // (the page never reached the self-test: say where it stands, so the cause is read from the output and not guessed)
        const where = await Promise.race([new Promise((r) => setTimeout(() => r('the page does not answer (its main thread is busy)'), 8000)), page.evaluate(() => ({ boot: document.documentElement.dataset.boot, cover: document.getElementById('boot')?.className, root: document.getElementById('root')?.childElementCount, errs: window.ppsBootErrors })).catch(() => null)]);
        console.error(`${id}: the page did not reach the self-test in 90 s after ${((Date.now() - s0) / 1000).toFixed(1)} s`, JSON.stringify(where));
        console.error(lines.slice(0, 15).join('\n')); console.error(`still loading: ${[...open].slice(0, 10).join(' | ')}`);
        await Promise.race([ctx.close(), new Promise((r) => setTimeout(r, 5000))]); failed = true; continue;
      }
      // (the walk is capped, so a stuck page ends the run with its state printed and never waits for ever)
      say(`${id}: self-test running`);
      // (progress: the panel's own status line every 10 s while the walk runs, so a slow or stuck step is named in the output)
      let lastStatus = '';
      const ticker = setInterval(() => {
        Promise.race([page.evaluate(() => `${document.querySelector('#au-root [role=status]')?.textContent ?? ''} | ${/** @type {HTMLProgressElement | null} */ (document.querySelector(
          '#au-root progress'))?.value ?? ''}%`), new Promise((r) => setTimeout(() => r('(page busy)'), 4000))])
          .then((t) => { if (t !== lastStatus) { lastStatus = t; say(`${id}: ${String(t).slice(0, 160)}`); } }).catch(() => undefined);
      }, 10000);
      const json = await Promise.race([
        page.evaluate(async (depth) => { await window.pps.audit.run(depth); return window.pps.audit.json(); }, o.depth),
        new Promise((r) => setTimeout(() => r(null), o.capMs)),
      ]);
      clearInterval(ticker);
      if (!json) { console.error(`${id}: the self-test did not finish in ${o.capMs / 1000} s`); failed = true; await Promise.race([ctx.close(), new Promise((r) => setTimeout(r, 5000))]); continue; }
      const bundle = JSON.parse(json);
      const part = bundle.parts?.[0];
      // (--cards <file>: every step's standing cards and their heights, to read card sizes in numbers)
      if (o.cards) (await import('node:fs')).writeFileSync(o.cards, JSON.stringify((part?.rows ?? []).map((r) => ({ group: r.group, label: r.label, cards: r.cardH ?? [] }))));
      const found = layoutFindings(part).map((f) => ({ size: id, ...f }));
      // the hit boxes the walk saw (src/ui/debug/audit/taps.ts), against the list for this kind of screen
      const taps = await page.evaluate(() => window.pps.audit.taps()), cls = tapClass(d);
      const tap = judgeTapSides(taps.sides, taps.floor, lists[cls]);
      if (o.tapWrite) lists[cls] = tap.measured; else if (o.tapUpdate && lists[cls]) lists[cls] = tap.lowered;
      if (o.tapWrite || o.tapUpdate) fs.writeFileSync(TAPS, `${JSON.stringify(lists, null, 1)}\n`);
      if (!Object.keys(taps.sides).length) { failed = true; console.error(`${id}: no control was measured`); }
      console.log(`${id}: ${Object.keys(taps.sides).length} controls measured, ${Object.keys(tap.measured).length} under ${taps.floor} px`);
      if (!o.tapWrite) for (const t of tap.found) {
        const what = `${t.key} is ${t.side} px on its short side, under ${taps.floor}${t.was === null ? ' and not listed' : ` and shorter than listed (${taps.floor - t.was})`}`;
        found.push({ size: id, step: 'every step', kind: 'tap-size', sev: 'fail', what, where: 'tests/tap-measured.json' });
      }
      all = all.concat(found);
      if (o.out) fs.writeFileSync(o.out, JSON.stringify({ size: id, screen: d, wordsTop: o.wordsTop, safe: o.safe, findings: found, taps,
        rows: (part?.rows ?? []).map((r) => ({ group: r.group, id: r.id, label: r.label, names: r.names ?? [], cards: r.cardH ?? [] })) }));
      // (a walk that read nothing is a failed walk, whatever it found)
      if (!part?.rows?.length || (part.coverage ?? []).some((c) => c.reached < c.total)) { failed = true; console.error(`${id}: not every slide was reached: ${(part?.coverage ?? []).filter((c) => c.reached < c.total).map((c) => `${c.deck} ${c.reached} of ${c.total}`).join(', ') || 'no steps'}`); }
      if (errors.length) { failed = true; console.error(`${id}: page errors: ${errors.slice(0, 3).join(' | ')}`); }
      console.log(`${id} ${d.w}x${d.h}: ${part?.rows?.length ?? 0} steps, ${found.length} layout finding(s), ${((Date.now() - s0) / 1000).toFixed(1)} s`);
      await ctx.close();
    }
  } finally { await browser.close(); await server.close(); }
  if (o.json) console.log(JSON.stringify(all, null, 1));
  else for (const f of all) console.log(`  [${f.size}] ${f.sev} ${f.kind}: ${f.step}: ${f.what}${f.where ? ` (${f.where})` : ''}`);
  console.log(`layout-check: ${all.length} finding(s), ${((Date.now() - t0) / 1000).toFixed(1)} s in all. Layout only: the figure was not drawn, so colour, shape and shaders are not checked; frame rates and fades are left out.`);
  return failed ? 2 : all.length ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main().then((c) => process.exit(c), (e) => { console.error(e); process.exit(2); });
