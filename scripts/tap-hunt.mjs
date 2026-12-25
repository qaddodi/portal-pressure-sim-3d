#!/usr/bin/env node
// `npm run tap-hunt`: seeded random taps through the talks in a headless page, looking for errors and dead pages; every tap is written down (docs/audit.md).
// Exit 0: nothing found. Exit 1: a fault. Exit 2: the run itself failed.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { SOURCE_IDS } from '../src/decks/source.ts';
import { slideCountOf } from '../src/decks/slide-count.ts';
import { NO_GPU, browserModule, noChartPixels, servePage } from './app-page.mjs';

const KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowRight', 'Escape', 'Tab', 'Enter', ' ', 'Home', 'End'];
const HANG_MS = 15000;
const USAGE = `npm run tap-hunt -- [--talks a,b] [--taps 60] [--seed 7] [--screen 402x874] [--url <published copy>] [--out hunt.json]
npm run tap-hunt -- --replay hunt.json [--talks a]      the same taps at the same places, with the same gaps`;

/** The same numbers for the same seed, on any machine (mulberry32). Pure. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The next move, from the seed and the controls standing on the page: mostly a control, sometimes anywhere, a swipe, a key, or the phone turned. Pure. */
export function nextMove(rnd, targets, { w, h }) {
  const r = rnd(), gap = Math.round(30 + rnd() * rnd() * 900), at = () => [Math.round(rnd() * (w - 2)) + 1, Math.round(rnd() * (h - 2)) + 1];
  if (r < 0.62 && targets.length) { const t = targets[Math.floor(rnd() * targets.length)]; return { do: 'tap', at: [t.x, t.y], on: t.name, gap }; }
  if (r < 0.74) return { do: 'tap', at: at(), gap };
  if (r < 0.86) { const [x, y] = at(), side = rnd() < 0.7; return { do: 'swipe', at: [x, y], to: side ? [x < w / 2 ? w - 2 : 2, y] : [x, y < h / 2 ? h - 2 : 2], gap }; }
  if (r < 0.98) return { do: 'key', key: KEYS[Math.floor(rnd() * KEYS.length)], gap };
  return { do: 'turn', gap };
}

export function parseArgs(argv) {
  const o = { talks: ['hvpg', ...SOURCE_IDS.filter((id) => id !== 'hvpg')], taps: 60, seed: 1, w: 402, h: 874, url: null, out: null, replay: null };
  for (let i = 0; i < argv.length; i += 2) {
    const v = argv[i + 1];
    if (v === undefined) throw new Error(`${argv[i]} needs a value`);
    if (argv[i] === '--talks') { o.talks = v.split(',').filter(Boolean); for (const id of o.talks) if (id !== 'hvpg' && !SOURCE_IDS.includes(id)) throw new Error(`no talk called ${id}`); } else if (argv[i] === '--taps') o.taps = Math.max(1, Number(v) || 60);
    else if (argv[i] === '--seed') o.seed = Number(v) >>> 0;
    else if (argv[i] === '--url') o.url = v.replace(/\/+$/, '');
    else if (argv[i] === '--out') o.out = v;
    else if (argv[i] === '--replay') o.replay = v;
    else if (argv[i] === '--screen') { const m = /^(\d+)x(\d+)$/.exec(v); if (!m) throw new Error('--screen takes WIDTHxHEIGHT'); o.w = +m[1]; o.h = +m[2]; } else throw new Error(`unknown option ${argv[i]}`);
  }
  return o;
}

/** A move in one line. Pure. */
export const say = (m) => (m.do === 'key' ? `key ${JSON.stringify(m.key)}` : m.do === 'turn' ? 'turn the screen' : `${m.do} ${m.at.join(',')}${m.to ? ` to ${m.to.join(',')}` : ''}${m.on ? ` "${m.on}"` : ''}`);

/** Runs in the page: the controls a finger can reach now. */
function controls() {
  const out = [];
  for (const el of document.querySelectorAll('button, a[href], [role="tab"], [role="button"], [role="switch"], [role="slider"], input, select')) {
    if (el.closest('[data-debug]') || (el instanceof HTMLAnchorElement && el.origin !== location.origin)) continue;
    const b = el.getBoundingClientRect(), x = Math.round(b.left + b.width / 2), y = Math.round(b.top + b.height / 2);
    if (b.width < 2 || b.height < 2 || x < 1 || y < 1 || x >= innerWidth || y >= innerHeight) continue;
    const top = document.elementFromPoint(x, y);
    if (!top || !(el.contains(top) || top.contains(el))) continue;
    out.push({ x, y, name: (el.getAttribute('aria-label') || el.textContent || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 40) });
  }
  return out;
}

async function play(page, m, size) {
  if (m.do === 'tap') await page.touchscreen.tap(...m.at);
  else if (m.do === 'key') await page.keyboard.press(m.key);
  else if (m.do === 'turn') { [size.w, size.h] = [size.h, size.w]; await page.setViewportSize({ width: size.w, height: size.h }); } else {
    await page.mouse.move(...m.at); await page.mouse.down(); await page.mouse.move((m.at[0] + m.to[0]) / 2, (m.at[1] + m.to[1]) / 2); await page.mouse.move(...m.to); await page.mouse.up();
  }
  await page.waitForTimeout(m.gap);
}

async function hunt(browser, base, talk, slide, o, recorded) {
  const size = { w: o.w, h: o.h }, moves = [], faults = [];
  const ctx = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 1, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(HANG_MS);
  const found = (kind, text) => { if (faults.length < 20) faults.push({ kind, text: String(text).slice(0, 400), after: moves.length }); };
  page.on('pageerror', (e) => found('error', e.stack || e.message));
  page.on('crash', () => found('crash', 'the page crashed'));
  page.on('dialog', (d) => { void d.dismiss(); });
  // (a tap on Print or Share would open the system's own sheet, which a headless page never closes)
  await page.addInitScript(() => { window.print = () => {}; window.open = () => null; });
  await page.addInitScript(noChartPixels);
  try {
    await page.goto(`${base}/?layout&script=${talk}&slide=${slide}`, { waitUntil: 'commit', timeout: 60000 });
    await page.waitForSelector('.dk-card[data-phase="in"]', { timeout: 60000 });
    const rnd = seeded(o.seed ^ [...talk].reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0), 7));
    for (let i = 0; i < (recorded ? recorded.length : o.taps); i++) {
      const m = recorded ? recorded[i] : nextMove(rnd, await alive(page.evaluate(controls)), size);
      moves.push(m);
      await alive(play(page, m, size));
      if (faults.length) break;   // (what follows a fault is the fault's own wreckage)
    }
    if (!faults.length && !(await alive(page.evaluate(() => document.getElementById('root')?.childElementCount ?? 0)))) found('blank', 'the app is gone from the page');
  } catch (/** @type {any} */ e) { found(/did not answer/.test(e.message) ? 'hang' : 'run', e.message); } finally { await Promise.race([ctx.close(), new Promise((r) => setTimeout(r, 5000))]); }
  return { talk, slide, moves, faults };
}
/** A page that does not answer in HANG_MS is a fault, not a wait. */
const alive = (p) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(`the page did not answer for ${HANG_MS / 1000} s`)), HANG_MS); })]).finally(() => clearTimeout(t)); };

async function main() {
  if (process.argv.includes('--help')) { console.log(USAGE); return 0; }
  const o = parseArgs(process.argv.slice(2));
  const before = o.replay ? JSON.parse(readFileSync(o.replay, 'utf8')) : null;
  if (before) Object.assign(o, { seed: before.seed, w: before.w, h: before.h });
  const chromium = browserModule('tap-hunt');
  if (!chromium) return 2;
  const t0 = Date.now(), server = await servePage(o.url), browser = await chromium.launch({ args: NO_GPU });
  const runs = [], at = seeded(o.seed);
  const todo = before ? before.runs.filter((r) => o.talks.includes(r.talk)) : o.talks.map((talk) => ({ talk, slide: 1 + Math.floor(at() * slideCountOf(talk)) }));
  try {
    for (const t of todo) {
      const r = await hunt(browser, server.base, t.talk, t.slide, o, t.moves);
      runs.push(r);
      console.log(`${r.talk} from slide ${r.slide}: ${r.moves.length} moves, ${r.faults.length ? 'FAULT' : 'nothing found'}`);
      for (const f of r.faults) console.log(`  ${f.kind} after move ${f.after}: ${f.text}\n${r.moves.slice(Math.max(0, f.after - 10), f.after).map((m) => `    ${say(m)}`).join('\n')}`);
    }
  } finally { await browser.close(); await server.close(); }
  const out = o.out ?? 'tap-hunt.json', bad = runs.filter((r) => r.faults.length);
  if (o.out || bad.length) writeFileSync(out, JSON.stringify({ seed: o.seed, w: o.w, h: o.h, runs: o.out ? runs : bad }));
  console.log(`tap-hunt: seed ${o.seed}, ${runs.length} talk(s), ${runs.reduce((n, r) => n + r.moves.length, 0)} moves, ${bad.length} with a fault, ${((Date.now() - t0) / 1000).toFixed(0)} s${bad.length ? `; again with: npm run tap-hunt -- --replay ${out}` : ''}`);
  return bad.length ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main().then((c) => process.exit(c), (e) => { console.error(e); process.exit(2); });
