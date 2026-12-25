// Offline: the worker the build writes names its cache as the build pill expects, holds every built file, and the page falls back to its cache; no WebGL 2 shows the link.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFileSync, existsSync } from 'node:fs';
import { buildSw, listFiles, orderFiles, isLate, isFallback, stampBootBytes, wireBytes, fileSum, EARLY, earlyChunks } from '../scripts/pwa.mjs';
import { STORAGE_PREFIX } from '../src/state/settings.ts';
import { isUpdate, mayRegister, persistOnce, PERSIST_KEY, PERSIST_KEY_OLD, CHECK_MS, CHECK_GAP_MS, mayCheck, makeAsk, answerBuild, listenForBuildAsk, BUILD_ASK } from '../src/pwa/register.ts';
import { lowData } from '../src/boot/data-saver.ts';
import { cachePrefix } from '../src/ui/shell/build-pill.ts';
import { hasWebGL2 } from '../src/boot/webgl.ts';
import * as WORDS from '../src/ui/shell/words.ts';
const { NO_WEBGL } = WORDS;

test('listFiles gives every built file, slash-separated, without the worker or the build note', () => {
  const d = mkdtempSync(join(tmpdir(), 'pwa-'));
  mkdirSync(join(d, 'assets')); mkdirSync(join(d, 'brand'));
  for (const f of ['index.html', 'assets/a-123.js', 'brand/icon-192.png', 'sw.js', 'build-info.txt', 'manifest.webmanifest']) writeFileSync(join(d, f), 'x');
  assert.deepEqual(listFiles(d), ['assets/a-123.js', 'brand/icon-192.png', 'index.html', 'manifest.webmanifest']);
});

test('the hidden source maps are built but never held offline (13 Dec 2026)', () => {
  const d = mkdtempSync(join(tmpdir(), 'pwa-'));
  mkdirSync(join(d, 'assets'));
  for (const f of ['index.html', 'assets/a-123.js', 'assets/a-123.js.map', 'assets/b-9.css']) writeFileSync(join(d, f), 'x');
  assert.deepEqual(listFiles(d), ['assets/a-123.js', 'assets/b-9.css', 'index.html']);
});

test('the tester guides are served but not held offline', () => {
  const d = mkdtempSync(join(tmpdir(), 'pwa-'));
  mkdirSync(join(d, 'guides'));
  for (const f of ['index.html', 'guides/beta-start-guide.pdf', 'guides/beta-start-guide-iphone.pdf']) writeFileSync(join(d, f), 'x');
  assert.deepEqual(listFiles(d), ['index.html']);
});

test('the worker\'s cache is one per scope and build, with the prefix the build pill drops', () => {
  const sw = buildSw({ build: 'abc1234', files: ['index.html', 'assets/a-1.js'] });
  assert.ok(sw.includes('const BUILD = "abc1234"'));
  assert.ok(sw.includes('"assets/a-1.js"'));
  assert.ok(sw.includes("'pps3d@' + SCOPE.pathname + '@'"));
  assert.equal(cachePrefix('https://x.test/portal-pressure-sim-3d/preview/?a=1'), 'pps3d@/portal-pressure-sim-3d/preview/@');
  assert.ok(sw.includes('held(HOME)'), 'offline: the front page comes from the cache');
  assert.ok(sw.includes('skipWaiting') && sw.includes('clients.claim'));
  assert.doesNotThrow(() => new Function(sw));
});

test('where the browser has no WebGL 2 the page says so in plain words and sends no one to another app', () => {
  assert.equal(hasWebGL2(() => ({ getContext: () => null })), false);
  assert.equal(hasWebGL2(() => ({ getContext: () => { throw new Error('no'); } })), false);
  assert.equal(hasWebGL2(() => ({ getContext: (id) => (id === 'webgl2' ? {} : null) })), true);
  assert.deepEqual(Object.keys(NO_WEBGL), ['title', 'body', 'reload']);
  assert.doesNotMatch(JSON.stringify(NO_WEBGL), /original|http/);
  assert.ok(!('CRASH_2D_HREF' in WORDS), 'no link to another app anywhere (owner, 1 Dec: "Yes remove")');
});

// ---- the order the files are held in, the order old caches go in, and the registration ---------------------------------------------------------------------------
const BUILT: Record<string, string> = {
  'index.html': '<link rel="manifest" href="./manifest.webmanifest"><link rel="stylesheet" href="./fonts/fonts.css"><script type="module" crossorigin src="./assets/index-Zz.js"></script>'
    + '<link rel="modulepreload" crossorigin href="./assets/react-Aa.js"><link rel="stylesheet" crossorigin href="./assets/index-Cc.css">',
  'assets/index-Zz.js': 'const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./Gallery-Bb.js"])))=>i;import{a}from"./react-Aa.js";import"./engine-Qq.js";'
    + 'fetch(`anatomy/organs.bin`);const g=()=>import("./Gallery-Bb.js");',
  'assets/engine-Qq.js': 'new Worker(new URL(new URL(`worker-Ww.js`,import.meta.url).href,``+import.meta.url),{type:`module`})',
  'assets/react-Aa.js': 'export const a=1;',
  'assets/worker-Ww.js': 'self.onmessage=()=>{};',
  'assets/Gallery-Bb.js': 'import{a}from"./react-Aa.js";import"./Deep-Aa.js";',
  'assets/Deep-Aa.js': '',
  'assets/index-Cc.css': '.a{background:url(./mark-Mm.png)} .b{fill:url(#og)} .c{background:url("data:image/svg+xml,x")}',
  'assets/mark-Mm.png': '',
  'fonts/fonts.css': '@font-face{src:url(inter-latin.woff2)}',
  'fonts/inter-latin.woff2': '',
  'anatomy/organs.bin': '',
  'manifest.webmanifest': '{}',
  'brand/icon-512.png': '',
};

test('the files are held in the order the app needs them: the page, what it loads before the first picture, then the parts opened later', () => {
  const files = Object.keys(BUILT).sort();   // (the order of the names, which is the order of their hashes: Deep-Aa and Gallery-Bb sort before index-Zz)
  const { boot, later } = orderFiles(files, (f: string) => BUILT[f]!);
  assert.equal(boot[0], 'index.html', 'the page first');
  assert.deepEqual([...boot].sort(), ['anatomy/organs.bin', 'assets/engine-Qq.js', 'assets/index-Cc.css', 'assets/index-Zz.js', 'assets/mark-Mm.png', 'assets/react-Aa.js', 'assets/worker-Ww.js',
    'fonts/fonts.css', 'fonts/inter-latin.woff2', 'index.html', 'manifest.webmanifest']);
  assert.deepEqual(later, ['assets/Deep-Aa.js', 'assets/Gallery-Bb.js', 'brand/icon-512.png'], 'a dynamic import and what only it needs come later');
  assert.ok(boot.indexOf('assets/index-Zz.js') < boot.indexOf('assets/worker-Ww.js'));
  assert.equal(boot.length + later.length, files.length, 'every file is in one list, once');
  const sw = buildSw({ build: 'b1', files, boot, later });
  assert.ok(sw.indexOf('"index.html"') < sw.indexOf('"assets/Gallery-Bb.js"'));
  assert.match(sw, /addEventListener\('install'[^\n]*holdAll\(BOOT, true\)/, 'install is the boot list, and a failure there fails it');
  assert.match(sw, /'pps:fill' && !lowData\(\)\) e\.waitUntil\(fillOnce\(\)/, 'the rest is filled when the page asks, one fill at a time, a failure left for the next time');
  assert.match(sw, /if \(await c\.match\(url\)\) return true;/, 'a file already held is not fetched again: an install cut short goes on');
  assert.doesNotMatch(sw, /addAll/, 'never all or nothing');
  assert.doesNotThrow(() => new Function(sw));
});

/** Runs the written worker against a fake cache store and returns its listeners. */
function runSw(sw: string, names: string[], o: { tabs?: { build: string | null }[]; navigator?: unknown; fetch?: (u: string, init?: RequestInit) => Promise<unknown>; setTimeout?: (fn: () => void, ms: number) => unknown } = {}) {
  const store = new Map<string, Map<string, unknown>>(names.map((n) => [n, new Map()]));
  const caches = {
    keys: async () => [...store.keys()],
    open: async (n: string) => { if (!store.has(n)) store.set(n, new Map()); const m = store.get(n)!; return { match: async (u: string) => m.get(u), put: async (u: string, r: unknown) => { m.set(u, r); } }; },
    delete: async (n: string) => store.delete(n),
  };
  const on: Record<string, (e: { waitUntil(p: Promise<unknown>): void; [k: string]: unknown }) => void> = {};
  const self = { navigator: o.navigator, registration: { scope: 'https://x.test/app/' }, addEventListener: (t: string, f: (typeof on)[string]) => { on[t] = f; }, skipWaiting: async () => undefined, clients: { claim: async () => undefined,
    // open tabs: each answers the worker's 'pps:build' question on the port with the build it runs (null: a tab from before the question existed, which never answers)
    matchAll: async () => (o.tabs ?? []).map((t) => ({ postMessage: (m: unknown, ports: MessagePort[]) => { if (m === 'pps:build' && t.build !== null) ports[0]!.postMessage(t.build); } })) } };
  const fetched: string[] = [], inits: (RequestInit | undefined)[] = [];
  const fetch = async (u: string, init?: RequestInit) => { fetched.push(String(u)); inits.push(init); return o.fetch ? o.fetch(u, init) : { status: 200, type: 'basic', clone() { return this; } }; };
  new Function('self', 'caches', 'fetch', 'setTimeout', sw)(self, caches, fetch, o.setTimeout ?? setTimeout);
  const fire = async (type: string, extra: Record<string, unknown> = {}) => { const waits: Promise<unknown>[] = []; on[type]!({ waitUntil: (p) => { waits.push(p); }, ...extra }); await Promise.all(waits); };
  return { store, fire, fetched, inits, on };
}

test('an update keeps the build before it by the order the caches were made in, not by the order of the commit hashes', async () => {
  const pre = 'pps3d@/app/@';
  // three builds deployed in this order; their hashes sort the other way round (f… a… 5…), and another copy's and another app's caches are on the same origin
  const sw = buildSw({ build: '5555555', files: ['index.html'], boot: ['index.html'], later: [] });
  const w = runSw(sw, [`${pre}fffffff`, 'pps3d@/app/preview/@0000000', `${pre}aaaaaaa`, 'pps@/portal-pressure-simulator/@x']);
  await w.fire('install');
  await w.fire('activate');
  assert.deepEqual([...w.store.keys()].sort(), ['pps3d@/app/preview/@0000000', `${pre}5555555`, `${pre}aaaaaaa`, 'pps@/portal-pressure-simulator/@x'].sort(),
    'the build before this one (aaaaaaa, made last) is kept; the oldest goes; other copies and other apps are untouched');
  assert.doesNotMatch(sw, /\.sort\(\)/, 'cache names are never sorted');
});

test('three builds in a row: a tab left open on the first keeps its cache; the build nobody runs goes', async () => {
  const pre = 'pps3d@/app/@';
  const files = { files: ['index.html'], boot: ['index.html'], later: [] };
  // build 1 is open in a tab (and was put up in front of an audience); builds 2 and 3 were deployed after it, 4 is activating now
  const w4 = runSw(buildSw({ build: 'build4', ...files }), [`${pre}build1`, `${pre}build2`, `${pre}build3`], { tabs: [{ build: 'build1' }] });
  await w4.fire('install'); await w4.fire('activate');
  assert.deepEqual([...w4.store.keys()].sort(), [`${pre}build1`, `${pre}build3`, `${pre}build4`].sort(), 'build1 (a tab runs it) and build3 (the build before) stay; build2 goes');
  // the same with the tab on build 2 and another on build 3
  const w = runSw(buildSw({ build: 'build4', ...files }), [`${pre}build1`, `${pre}build2`, `${pre}build3`], { tabs: [{ build: 'build2' }, { build: 'build3' }] });
  await w.fire('install'); await w.fire('activate');
  assert.deepEqual([...w.store.keys()].sort(), [`${pre}build2`, `${pre}build3`, `${pre}build4`].sort(), 'build1 goes: no tab runs it');
  // no tab open: only the newest older one stays, as before
  const w0 = runSw(buildSw({ build: 'build4', ...files }), [`${pre}build1`, `${pre}build2`, `${pre}build3`]);
  await w0.fire('install'); await w0.fire('activate');
  assert.deepEqual([...w0.store.keys()].sort(), [`${pre}build3`, `${pre}build4`].sort());
});

test('a tab that does not answer the question (one from before it was asked) costs nothing: no cache is dropped on a guess', async () => {
  const pre = 'pps3d@/app/@';
  let fire: () => void = () => undefined;
  const w = runSw(buildSw({ build: 'build4', files: ['index.html'], boot: ['index.html'], later: [] }), [`${pre}build1`, `${pre}build2`, `${pre}build3`], { tabs: [{ build: 'build3' }, { build: null }], setTimeout: (f: () => void) => { fire = f; return 0; } });
  await w.fire('install');
  const done = w.fire('activate');
  await new Promise((r) => setImmediate(r));
  fire();
  await done;
  assert.deepEqual([...w.store.keys()].sort(), [`${pre}build1`, `${pre}build2`, `${pre}build3`, `${pre}build4`].sort());
});

test('a tab that never answers (an iOS tab frozen in the background) keeps the three newest older builds, not every build forever (audit 10 Dec, 1.3.4)', async () => {
  const pre = 'pps3d@/app/@';
  let fire: () => void = () => undefined;
  const old = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'].map((b) => `${pre}${b}`);
  const w = runSw(buildSw({ build: 'b7', files: ['index.html'], boot: ['index.html'], later: [] }), old, { tabs: [{ build: null }], setTimeout: (f: () => void) => { fire = f; return 0; } });
  await w.fire('install');
  const done = w.fire('activate');
  await new Promise((r) => setImmediate(r));
  fire();
  await done;
  assert.deepEqual([...w.store.keys()].sort(), [`${pre}b4`, `${pre}b5`, `${pre}b6`, `${pre}b7`].sort());
});

test('the page answers the worker\'s question with its own build; nothing else is answered', () => {
  const sent: unknown[] = [], port = { postMessage: (m: unknown) => { sent.push(m); } };
  assert.equal(answerBuild({ data: BUILD_ASK, ports: [port] }, 'abc1234'), true);
  assert.deepEqual(sent, ['abc1234']);
  assert.equal(answerBuild({ data: 'other', ports: [port] }, 'abc1234'), false);
  assert.equal(answerBuild({ data: BUILD_ASK, ports: [] }, 'abc1234'), false);
  let heard: ((e: unknown) => void) | undefined;
  listenForBuildAsk({ addEventListener: (_t, f) => { heard = f as (e: unknown) => void; } }, 'zzz');
  heard!({ data: BUILD_ASK, ports: [port] });
  assert.equal(sent.at(-1), 'zzz', 'the page listens on the service worker container');
  assert.ok(buildSw({ build: 'x', files: [] }).includes(`'${BUILD_ASK}'`), 'the worker asks with the same word');
});

test('the page never asks the host for a newer worker while a talk plays', () => {
  const ok = { now: 100_000, last: 0, hidden: false, talk: false };
  assert.equal(mayCheck(ok), true);
  assert.equal(mayCheck({ ...ok, talk: true }), false, 'a talk is on');
  assert.equal(mayCheck({ ...ok, hidden: true }), false);
  assert.equal(mayCheck({ ...ok, now: CHECK_GAP_MS - 1 }), false);
  // the one place a page asks for a newer worker
  let n = 0, talk = true, now = Date.now();
  const ask = makeAsk(async () => { n++; }, () => ({ now, hidden: false, talk }));
  now += 60_000; ask(); ask();
  assert.equal(n, 0, 'a talk is on: no ask, however often the tab is brought forward');
  talk = false; ask();
  assert.equal(n, 1, 'the talk ended: the next tick asks');
  ask();
  assert.equal(n, 1, 'and not twice in a breath');
});

test('install holds the boot files in order, skips what an earlier attempt already holds, then holds the parts opened later too (a Save-Data link keeps them for the page\'s own fill)', async () => {
  const sw = buildSw({ build: 'b2', files: [], boot: ['index.html', 'assets/a.js', 'assets/b.js'], later: ['assets/late.js'] });
  const w = runSw(sw, []);
  (await (async () => { w.store.set('pps3d@/app/@b2', new Map([['https://x.test/app/assets/a.js', {}]])); })());
  await w.fire('install');
  assert.deepEqual(w.fetched, ['https://x.test/app/index.html', 'https://x.test/app/assets/b.js', 'https://x.test/app/assets/late.js'], 'a tab on this build can open every part after a deploy took the files from the host');
  assert.equal(w.store.get('pps3d@/app/@b2')!.size, 4);
  const lean = runSw(sw, [], { navigator: { connection: { saveData: true } } });
  await lean.fire('install');
  assert.deepEqual(lean.fetched, ['https://x.test/app/index.html', 'https://x.test/app/assets/a.js', 'https://x.test/app/assets/b.js']);
  await lean.fire('message', { data: 'pps:fill', ports: [] });
  assert.equal(lean.fetched.length, 3, 'and the fill is not asked on that link either');
});

test('the worker is registered: main.tsx calls registerPwa after the app is rendered, and only a built page outside a frame or an embed installs it', () => {
  const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
  assert.ok(main.indexOf('registerPwa();') > main.indexOf('<App />'), 'registerPwa() is called, after the first render');
  const ok = { prod: true, hasWorker: true, protocol: 'https:', search: '', framed: false };
  assert.equal(mayRegister(ok), true);
  assert.equal(mayRegister({ ...ok, prod: false }), false);
  assert.equal(mayRegister({ ...ok, hasWorker: false }), false);
  assert.equal(mayRegister({ ...ok, protocol: 'file:' }), false);
  assert.equal(mayRegister({ ...ok, framed: true }), false);
  assert.equal(mayRegister({ ...ok, search: '?embed' }), false);
  const reg = readFileSync(new URL('../src/pwa/register.ts', import.meta.url), 'utf8');
  assert.match(reg, /register\('\.\/sw\.js'\)/);
  assert.match(reg, /readyState === 'complete'/, 'not before the page has loaded');
});

test('an update is offered only when the worker that took over holds other files than this page runs', () => {
  assert.equal(isUpdate(['assets/index-A.js', 'assets/index-A.css'], ['index.html', 'assets/index-A.js', 'assets/index-A.css']), false, 'a page opened after the deploy is already on it');
  assert.equal(isUpdate(['assets/index-A.js'], ['index.html', 'assets/index-B.js']), true);
  assert.equal(isUpdate(['assets/index-A.js'], null), true, 'a worker that does not answer is taken as new');
});

test('a page is asked past the HTTP cache, in the worker and when it is held at install (the host lets a browser keep it ten minutes: a deploy was not seen for ten minutes)', async () => {
  const sw = buildSw({ build: 'n1', files: [], boot: ['index.html', 'assets/a-1.js', 'manifest.webmanifest'], later: [] });
  const w = runSw(sw, []);
  await w.fire('install');
  const at = (f: string) => w.inits[w.fetched.indexOf(`https://x.test/app/${f}`)];
  assert.deepEqual(at('index.html'), { cache: 'no-cache' }, 'the page held at install is the newest');
  assert.deepEqual(at('manifest.webmanifest'), { cache: 'no-cache' }, 'so is any file whose name has no hash');
  assert.equal(at('assets/a-1.js'), undefined, 'a hashed file may come from the HTTP cache');
  let answered: unknown;
  w.on.fetch!({ request: { method: 'GET', url: 'https://x.test/app/', mode: 'navigate' }, respondWith: (p: Promise<unknown>) => { answered = p; }, waitUntil() {} } as never);
  await answered;
  assert.equal(w.fetched.at(-1), 'https://x.test/app/');
  assert.deepEqual(w.inits.at(-1), { cache: 'no-cache', credentials: 'same-origin' }, 'a navigation is revalidated');
});

test('a tab that stays open asks for a newer build itself and never reloads for it', () => {
  assert.ok(CHECK_MS >= 60_000 && CHECK_MS <= 10 * 60_000 && CHECK_GAP_MS < CHECK_MS);
  const reg = readFileSync(new URL('../src/pwa/register.ts', import.meta.url), 'utf8');
  assert.match(reg, /reg\.update\(\)/, 'the page asks the host for a newer worker');
  assert.match(reg, /addEventListener\('visibilitychange', ask\)/, 'when the tab comes to the front');
  assert.match(reg, /clock.every\(ask, CHECK_MS\)/, 'and while it stays open');
  assert.match(reg, /reloadKeepingState\(/, 'the reload keeps what is on the screen');
  assert.match(readFileSync(new URL('../src/boot/reload.ts', import.meta.url), 'utf8'), /reloadUrl\(/, 'the shared reload keeps what is on the screen');
});

// ---- what the first install leaves out (production review 21 Nov, P1-6) --------------------------------------------------------------------------------------------
test('the Lobule\'s baked weld plan, its planner worker and the fonts\' other alphabets are filled later, not held at install, even when a boot script names them', () => {
  const built: Record<string, string> = {
    'index.html': '<script type="module" src="./assets/index-Zz.js"></script>',
    'assets/index-Zz.js': 'fetch(`lobule/welds.bin`);new Worker(new URL(`weld-worker-Ww.js`,import.meta.url));fetch(`anatomy/organs.bin`);',
    'assets/weld-worker-Ww.js': 'import"./only-for-worker-Oo.js";',
    'assets/only-for-worker-Oo.js': '',
    'lobule/welds.bin': '', 'anatomy/organs.bin': '',
    'fonts/inter-latin.woff2': '', 'fonts/inter-latin-ext.woff2': '', 'fonts/inter-greek.woff2': '', 'fonts/fraunces-latin-ext.woff2': '',
    'index.css': '', 'fonts/fonts.css': '@font-face{src:url(inter-latin.woff2)} @font-face{src:url(inter-latin-ext.woff2)} @font-face{src:url(inter-greek.woff2)}',
  };
  built['index.html'] += '<link rel="stylesheet" href="./fonts/fonts.css">';
  const { boot, later } = orderFiles(Object.keys(built).sort(), (f: string) => built[f] ?? '');
  for (const f of ['lobule/welds.bin', 'assets/weld-worker-Ww.js', 'fonts/inter-latin-ext.woff2', 'fonts/inter-greek.woff2', 'fonts/fraunces-latin-ext.woff2']) {
    assert.ok(!boot.includes(f), `${f} must not be held at install`);
    assert.ok(later.includes(f), `${f} is filled when quiet`);
  }
  for (const f of ['index.html', 'assets/index-Zz.js', 'anatomy/organs.bin', 'fonts/inter-latin.woff2']) assert.ok(boot.includes(f), `${f} stays in the install list`);
  assert.ok(isLate('lobule/welds.bin') && !isLate('anatomy/skins.bin') && !isLate('fonts/inter-latin.woff2'));
});

test('the organs\' second level (0.5 MB) is filled when quiet, never held at install: the first picture draws at level 0 without it (boot/warm.ts rung organs-lod)', () => {
  assert.ok(isLate('assets/organs-lod-Ab12Cd34.bin'));
  assert.ok(!isLate('assets/organs-baked-Ab12Cd34.bin'), 'the finished organs stay in the install');
  assert.ok(!isFallback('assets/organs-lod-Ab12Cd34.bin'));
});

test('STIX Two Math: the part an equation is set with is filled when quiet and the whole 394 kB face is never fetched ahead, neither held at install; the face a first screen draws with stays in it (16 Dec review PERF-04: the boot was 5,449 kB against 5,300 kB with it)', () => {
  assert.ok(isLate('fonts/stix-two-math.woff2') && isLate('fonts/stix-two-math-eq.woff2'));
  assert.ok(isFallback('fonts/stix-two-math.woff2') && !isFallback('fonts/stix-two-math-eq.woff2'));
  for (const f of ['fonts/inter-latin.woff2', 'fonts/fraunces-latin.woff2', 'fonts/inter-symbols.woff2', 'fonts/jetbrains-mono-latin.woff2']) assert.ok(!isLate(f), `${f} is a boot face`);
  const built: Record<string, string> = {
    'index.html': '<link rel="stylesheet" href="./fonts/fonts.css">',
    'fonts/fonts.css': '@font-face{src:url(inter-latin.woff2)} @font-face{src:url(stix-two-math-eq.woff2)} @font-face{src:url(stix-two-math.woff2)}',
    'fonts/inter-latin.woff2': '', 'fonts/stix-two-math-eq.woff2': '', 'fonts/stix-two-math.woff2': '',
  };
  const { boot, later } = orderFiles(Object.keys(built).sort(), (f: string) => built[f] ?? '');
  // (a style sheet that names them puts neither in the install list, and the whole face in neither list)
  assert.deepEqual([boot, later].map((l: string[]) => l.filter((f) => /stix/.test(f))), [[], ['fonts/stix-two-math-eq.woff2']]);
  assert.ok(boot.includes('fonts/inter-latin.woff2'));
});

test('the Lobule\'s own workers (weld plan, field tile, cell data) are filled when quiet, never held at install: field-worker and cell-worker were 228 kB gzipped on the 5 Dec boot (5,182 to 5,434 kB with them)', () => {
  assert.ok(isLate('assets/field-worker-hddSYSon.js') && isLate('assets/cell-worker-BxFmfTKB.js') && isLate('assets/weld-worker-DUXRRf3G.js'));
  // (20 Dec audit H3: the skin worker is made at the first skin rebuild, never for the first picture: 143 kB gzipped off the boot; the plate worker stays in the install list below, as asserted)
  assert.ok(isLate('assets/skin-aside-worker-DpekwoB5.js'));
  assert.ok(!isLate('assets/plate-worker-DFL2rTPu.js') && !isLate('assets/worker-D-m_qXjV.js'), 'the engine worker is not late');
});

// (that the Lobule's weld plan is asked for by the quiet ladder's rung or a dive, never by its constructor or a timer: tests/lobule-welds-ask.test.ts)
// ---- loading plan L5/L6: the boot byte total, the quicker offline launch, the polite fill ------------------------------------------------------------------------------
const navigate = (w: ReturnType<typeof runSw>) => { let answered: Promise<unknown> | undefined; w.on.fetch!({ request: { method: 'GET', url: 'https://x.test/app/', mode: 'navigate' }, respondWith: (p: Promise<unknown>) => { answered = p; }, waitUntil() {} } as never); return answered!; };

test('the build writes the install list\'s wire bytes into the page\'s meta, and a page without the meta fails the build', () => {
  const html = '<head><meta name="pps-boot-bytes" content="0"></head>';
  assert.equal(stampBootBytes(html, 4_912_345.4), '<head><meta name="pps-boot-bytes" content="4912345"></head>');
  assert.equal(stampBootBytes(stampBootBytes(html, 5), 7), '<head><meta name="pps-boot-bytes" content="7"></head>', 'stamping again replaces, never doubles');
  assert.throws(() => stampBootBytes('<head></head>', 5), /pps-boot-bytes/);
  assert.match(readFileSync('index.html', 'utf8'), /<meta name="pps-boot-bytes" content="0">/, 'the source page carries the placeholder');
  const big = Buffer.alloc(10_000, 'a');
  assert.equal(wireBytes(['a.bin'], () => big), 10_000, 'data goes as it is');
  assert.ok(wireBytes(['a.js'], () => big) < 200, 'text goes gzipped');
});

test('the build run on a built folder stamps index.html before the worker lists it', async () => {
  const { spawnSync } = await import('node:child_process');
  const d = mkdtempSync(join(tmpdir(), 'pwa-cli-'));
  mkdirSync(join(d, 'assets'));
  writeFileSync(join(d, 'index.html'), '<meta name="pps-boot-bytes" content="0"><script type="module" src="./assets/a-1.js"></script>');
  writeFileSync(join(d, 'assets/a-1.js'), 'export const a = 1;');
  const r = spawnSync(process.execPath, ['scripts/pwa.mjs', d, 'abc'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const page = readFileSync(join(d, 'index.html'), 'utf8');
  const n = Number(/content="(\d+)"/.exec(page)![1]);
  assert.ok(n > 40, `a byte total was written (${n})`);
});

test('a page with a held copy waits 1.5 s for the network, not 4; with none held it waits for the network alone; offline it is the copy at once', async () => {
  const sw = buildSw({ build: 'n2', files: [], boot: ['index.html'], later: [] });
  assert.match(sw, /NAV_WAIT_MS = 1500/);
  assert.doesNotMatch(sw, /4000/);
  const waits: number[] = [];
  const never = new Promise(() => undefined);
  // a network that never answers; the timeout is the fake one, fired by hand
  let fire!: () => void;
  const hung = runSw(sw, [], { fetch: (u) => (u.endsWith('index.html') ? Promise.resolve({ status: 200, type: 'basic', clone() { return this; }, tag: 'held' }) : never), setTimeout: (fn, ms) => { waits.push(ms); fire = fn; } });
  await hung.fire('install');   // (the install holds the page: a copy exists)
  const p = navigate(hung);
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(waits, [1500]);
  fire();
  assert.equal(((await p) as { tag: string }).tag, 'held', 'the held copy is shown when the network says nothing for 1.5 s');
  const off = runSw(sw, [], { fetch: (u) => (u.endsWith('index.html') ? Promise.resolve({ status: 200, type: 'basic', clone() { return this; }, tag: 'held' }) : Promise.reject(new Error('offline'))) });
  await off.fire('install');
  assert.equal(((await navigate(off)) as { tag: string }).tag, 'held', 'offline: no wait at all');
  const first = runSw(sw, [], { fetch: () => Promise.resolve({ status: 200, type: 'basic', clone() { return this; }, tag: 'net' }) });
  assert.equal(((await navigate(first)) as { tag: string }).tag, 'net', 'no copy held: the network\'s answer');
});

test('the worker does not use navigation preload (its request obeys the HTTP cache: the stale-build bug), and says why', () => {
  const sw = buildSw({ build: 'n3', files: [], boot: ['index.html'], later: [] });
  assert.doesNotMatch(sw, /navigationPreload|preloadResponse/);
  assert.match(readFileSync('scripts/pwa.mjs', 'utf8'), /Navigation preload is NOT used/);
});

test('Save-Data or a 2g link: the fill of the parts opened later is skipped, in the page and in the worker; everything else fills', async () => {
  assert.equal(lowData({ saveData: true }), true);
  assert.equal(lowData({ effectiveType: '2g' }), true);
  assert.equal(lowData({ effectiveType: 'slow-2g' }), true);
  assert.equal(lowData({ effectiveType: '3g' }), false);
  assert.equal(lowData({ effectiveType: '4g', saveData: false }), false);
  assert.equal(lowData(undefined), false, 'Safari has no such API: nothing is skipped');
  const sw = buildSw({ build: 'n4', files: [], boot: ['index.html'], later: ['assets/late.js'] });
  for (const [conn, filled] of [[{ saveData: true }, false], [{ effectiveType: '2g' }, false], [{ effectiveType: '4g' }, true], [undefined, true]] as const) {
    const w = runSw(sw, [], { navigator: { connection: conn } });
    await w.fire('message', { data: 'pps:fill', ports: [] });
    assert.equal(w.fetched.includes('https://x.test/app/assets/late.js'), filled, JSON.stringify(conn));
  }
  assert.match(readFileSync('src/pwa/register.ts', 'utf8'), /if \(!lowData\(\)\) whenQuietOnce\(\(\) => askFill\(r\.active\)/, 'the page does not even ask');
});

test('storage.persist() is asked once per device, after the install, and a refusal or a missing API is harmless', async () => {
  const mem = new Map<string, string>(); const flag = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };
  let asked = 0; const storage = { persist: async () => { asked++; return true; } };
  assert.equal(await persistOnce(storage, flag), true); assert.equal(asked, 1); assert.equal(mem.get(PERSIST_KEY), '1');
  assert.equal(await persistOnce(storage, flag), false); assert.equal(asked, 1, 'not asked again');
  assert.equal(await persistOnce({ persist: async () => false }, { getItem: () => null, setItem: () => undefined }), false, 'a refusal');
  assert.equal(await persistOnce({ persist: async () => { throw new Error('no'); } }, null), false, 'a throw, and no place to remember');
  assert.equal(await persistOnce(undefined, flag), false, 'no API');
  assert.equal(await persistOnce(storage, { getItem: () => { throw new Error('blocked'); }, setItem: () => undefined }), true, 'blocked storage still asks, once per visit');
  // (audit 10 Dec, 7.1: the key lives under the app's prefix, so Clear my data takes it; a device that kept the old name is moved over once and not asked again)
  assert.ok(PERSIST_KEY.startsWith(STORAGE_PREFIX), PERSIST_KEY);
  const old = new Map<string, string>([[PERSIST_KEY_OLD, '1']]); let asked2 = 0;
  const flag2 = { getItem: (k: string) => old.get(k) ?? null, setItem: (k: string, v: string) => { old.set(k, v); }, removeItem: (k: string) => { old.delete(k); } };
  assert.equal(await persistOnce({ persist: async () => { asked2++; return true; } }, flag2), false); assert.equal(asked2, 0);
  assert.equal(old.has(PERSIST_KEY_OLD), false); assert.equal(old.get(PERSIST_KEY), '1');
  assert.match(readFileSync('src/pwa/register.ts', 'utf8'), /return sw\.ready; \}\)\.then\(\(r\) => \{ void persistOnce\(/, 'after the worker is ready (the install list is held)');
});

test('a file with no hash in its name is never served from the build before it (the baked meshes were: a phone kept the old ones across a deploy); a hashed file still is, for a tab that runs it', async () => {
  const pre = 'pps3d@/app/@', bin = 'https://x.test/app/anatomy/skins.bin', js = 'https://x.test/app/assets/a-old.js';
  const sw = buildSw({ build: 'new', files: [], boot: ['index.html'], later: ['anatomy/skins.bin'] });
  const ask = async (w: ReturnType<typeof runSw>, url: string) => { let out: unknown; await w.fire('fetch', { request: { method: 'GET', url, mode: 'cors' }, respondWith: (p: Promise<unknown>) => { out = p; } }); return out as Promise<{ tag: string }>; };
  const net = (tag: string) => ({ status: 200, type: 'basic', clone() { return this; }, tag });
  const w = runSw(sw, [`${pre}old`], { fetch: () => Promise.resolve(net('network')) });
  w.store.get(`${pre}old`)!.set(bin, { tag: 'old build' }); w.store.get(`${pre}old`)!.set(js, { tag: 'old build' });
  assert.equal((await (await ask(w, bin))).tag, 'network', 'the new build\'s page gets the file the host serves now, not the build before\'s copy');
  assert.equal(w.inits.at(-1)?.cache, 'no-cache', 'past the HTTP cache');
  assert.equal(w.store.get(`${pre}new`)?.get(bin) !== undefined, true, 'and the build keeps it');
  assert.equal((await (await ask(w, bin))).tag, 'network', 'asked again: this build\'s own copy');
  assert.equal((await (await ask(w, js))).tag, 'old build', 'a hashed file the build before holds is still given to the tab that runs it');
  const off = runSw(sw, [`${pre}old`], { fetch: () => Promise.reject(new Error('offline')) });
  off.store.get(`${pre}old`)!.set(bin, { tag: 'old build' });
  assert.equal((await (await ask(off, bin))).tag, 'old build', 'offline, with nothing of this build\'s, the build before still answers');
});

test('a tab left open through a deploy is answered from the copy of ITS build when it asks for a file with no hash, never from the newest (20 Dec audit M4)', async () => {
  const pre = 'pps3d@/app/@', file = 'https://x.test/app/baked/charts-k1-albumin.json', sw = buildSw({ build: 'new', files: [], boot: ['index.html'], later: ['baked/charts-k1-albumin.json'] });
  const ask = async (w: ReturnType<typeof runSw>, q: string) => { let out: unknown; await w.fire('fetch', { request: { method: 'GET', url: file + q, mode: 'cors' }, respondWith: (p: Promise<unknown>) => { out = p; } }); return out as Promise<{ tag?: string; status?: number }>; };
  const net = { status: 200, type: 'basic', clone() { return this; }, tag: 'network' };
  // caches are listed in the order they were made: gone, old, new
  const w = runSw(sw, [`${pre}old`, `${pre}new`], { fetch: () => Promise.resolve(net) });
  w.store.get(`${pre}old`)!.set(file, { tag: 'old build' }); w.store.get(`${pre}new`)!.set(file, { tag: 'new build' });
  assert.equal((await ask(w, '?b=old')).tag, 'old build', 'a tab on the build before reads that build\'s own copy, not the new one');
  assert.equal(w.fetched.length, 0, 'and the host is not asked');
  assert.equal((await ask(w, '?b=new')).tag, 'new build', 'a tab on this build reads this build\'s copy');
  assert.equal((await ask(w, '')).tag, 'new build', 'a page that does not say (a tab from before the stamp) is answered as ever');
  w.store.get(`${pre}old`)!.delete(file);
  assert.equal((await ask(w, '?b=old')).status, 404, 'a file the older build never held is a plain 404: the page works the data out live, it is never handed the new format');
  assert.equal(w.fetched.length, 0);
  const ahead = runSw(sw, [`${pre}new`, `${pre}newer`], { fetch: () => Promise.resolve(net) });
  ahead.store.get(`${pre}new`)!.set(file, { tag: 'new build' });
  assert.equal((await ask(ahead, '?b=newer')).tag, 'network', 'a page of a build made after this worker (loaded while this worker was still the active one) is answered by the host, never by this older copy');
  assert.equal(ahead.inits.at(-1)?.cache, 'no-cache');
  const pruned = runSw(sw, [`${pre}new`], { fetch: () => Promise.resolve(net) });
  assert.equal((await ask(pruned, '?b=gone')).tag, 'network', 'a build whose cache is gone is answered by the host');
});

test('the data files with no hash are asked for with the build that asks, in a page and in a worker, and a local run adds nothing', async () => {
  const { forBuild } = await import('../src/pwa/for-build.ts');
  assert.equal(forBuild('baked/charts-k-a.json', 'abc1234'), 'baked/charts-k-a.json?b=abc1234');
  assert.equal(forBuild('https://x.test/patients/baked.json?v=ff', 'abc1234'), 'https://x.test/patients/baked.json?v=ff&b=abc1234');
  assert.equal(forBuild('baked/charts-k-a.json', ''), 'baked/charts-k-a.json');
  const { bakedPatientsUrl } = await import('../src/engine/baked-url.ts');
  assert.equal(bakedPatientsUrl('https://x.test/assets/worker-a.js', 'f'.repeat(32), 'abc1234'), `https://x.test/patients/baked.json?v=${'f'.repeat(16)}&b=abc1234`);
});

test('the organs file the page reads only when the baked organs cannot be used is held in neither list (the install and the quiet fill hold the baked organs, which carry every organ)', () => {
  const built: Record<string, string> = {
    'index.html': '<script type="module" src="./assets/index-Zz.js"></script>',
    'assets/index-Zz.js': 'fetch(`anatomy/organs.bin`);',
    'assets/organs-Ab12Cd34.bin': '', 'assets/organs-baked-Ab12Cd34.bin': '', 'assets/mark-Mm.png': '',
  };
  const { boot, later } = orderFiles(Object.keys(built).sort(), (f: string) => built[f] ?? '');
  for (const f of ['assets/organs-Ab12Cd34.bin']) { assert.ok(!boot.includes(f) && !later.includes(f), `${f} is held in no list`); assert.ok(isFallback(f)); }
  assert.ok(!isFallback('assets/organs-baked-Ab12Cd34.bin') && !isFallback('assets/skins-Ab12Cd34.bin'), 'the baked organs and the skins are not fallbacks');
  assert.ok(boot.concat(later).includes('assets/mark-Mm.png'));
});

test('the share card (og:image, 28 Nov, P-17) is served but never part of an install, and the page names it with a full address', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  assert.ok(existsSync('public/brand/og.png'));
  assert.match(readFileSync('index.html', 'utf8'), /property="og:image" content="https:\/\/[^"]+\/brand\/og\.png"/);
  assert.ok(!listFiles('public').includes('brand/og.png'));
});

test('the iOS launch pictures are never held by the worker, at install or in the quiet fill (48 files, 1.7 MB: iOS keeps its own; audit 10 Dec)', () => {
  const built: Record<string, string> = { 'index.html': '<link rel="apple-touch-startup-image" href="./brand/launch/a.png"><script src="./assets/m-12345678.js"></script>', 'assets/m-12345678.js': '', 'brand/launch/a.png': '', 'brand/launch/b.png': '' };
  const { boot, later } = orderFiles(Object.keys(built).sort(), (f: string) => built[f] ?? '');
  assert.deepEqual(boot.filter((f: string) => f.startsWith('brand/launch/')), []);
  assert.deepEqual(later.filter((f: string) => f.startsWith('brand/launch/')), []);
  assert.ok(boot.includes('assets/m-12345678.js'));
});

test('a held page is shown when the host answers with an error page (5xx or 404); with no copy held the host\'s answer is shown as it is', async () => {
  const sw = buildSw({ build: 'n3', files: [], boot: ['index.html'], later: [] });
  let down = false;
  const w = runSw(sw, [], { fetch: () => Promise.resolve(down ? { status: 503, type: 'basic', clone() { return this; }, tag: 'error' } : { status: 200, type: 'basic', clone() { return this; }, tag: 'held' }) });
  await w.fire('install');
  down = true;
  assert.equal(((await navigate(w)) as { tag: string }).tag, 'held', 'the host down: the held copy');
  const none = runSw(sw, [], { fetch: () => Promise.resolve({ status: 503, type: 'basic', clone() { return this; }, tag: 'error' }) });
  assert.equal(((await navigate(none)) as { tag: string }).tag, 'error', 'nothing held: the host\'s own answer');
});

test('Print notes\' PDF: the worker answers its lasting address from the PDF cache for any kind of request (view, download, reload), and one no longer kept says so in a page (15 Dec 2026)', async () => {
  const { PDF_DIR, pdfCacheName } = await import('../src/ui/deck/pdf-keep.ts');
  const sw = buildSw({ build: 'p1', files: [], boot: ['index.html'], later: [] });
  const w = runSw(sw, []);
  const url = `https://x.test/app/${PDF_DIR}circulation/the-portal-circulation-lecture-notes.pdf`;
  w.store.set(pdfCacheName('https://x.test/app/'), new Map([[url, { tag: 'pdf' }]]));
  const ask = (u: string, mode: string) => { let answered: Promise<unknown> | undefined; w.on.fetch!({ request: { method: 'GET', url: u, mode }, respondWith: (p: Promise<unknown>) => { answered = p; }, waitUntil() {} } as never); return answered; };
  for (const mode of ['navigate', 'no-cors', 'cors', 'same-origin']) assert.equal(((await ask(`${url}?x=1`, mode)) as { tag: string }).tag, 'pdf', `${mode}: the kept PDF`);
  const gone = (await ask(`https://x.test/app/${PDF_DIR}ascites/ascites-lecture-notes.pdf`, 'navigate')) as Response;
  assert.equal(gone.status, 404);
  assert.ok((await gone.text()).includes('Print notes again'), 'the page says what to do');
  assert.equal(w.fetched.length, 0, 'the host is never asked for a kept PDF');
  assert.equal(ask('https://x.test/other/notes-pdf/a/b.pdf', 'navigate'), undefined, 'another scope\'s address is not this worker\'s');
});

// ---- what a deploy downloads, and which copy a page is (25 Dec review) ----
const res = (body: string) => new Response(body);
const textsOf = async (m: Map<string, unknown>) => Object.fromEntries(await Promise.all([...m].map(async ([u, r]) => [u.replace('https://x.test/app/', ''), await (r as Response).clone().text()])));

test('a new build copies every file an older copy holds byte for byte and downloads only what changed, whatever its name', async () => {
  const pre = 'pps3d@/app/@', at = (f: string) => `https://x.test/app/${f}`;
  const now = { 'index.html': 'page 2', 'assets/same-1.js': 'same', 'assets/kept-name-1.js': 'rewritten', 'anatomy/skins.bin': 'skins', 'baked/charts-k-a.json': 'charts 2' };
  const sums = Object.fromEntries(Object.entries(now).map(([f, b]) => [f, fileSum(Buffer.from(b))]));
  const sw = buildSw({ build: 'new', files: Object.keys(now), boot: ['index.html', 'assets/same-1.js'], later: ['assets/kept-name-1.js', 'anatomy/skins.bin', 'baked/charts-k-a.json'], sums });
  const w = runSw(sw, [`${pre}older`, `${pre}old`], { fetch: async (u) => res(now[u.replace('https://x.test/app/', '') as keyof typeof now]) });
  // the file is found in the build before or in an older one; a same-named file with other bytes is not taken
  w.store.get(`${pre}old`)!.set(at('assets/same-1.js'), res('same'));
  w.store.get(`${pre}old`)!.set(at('assets/kept-name-1.js'), res('as first written'));
  w.store.get(`${pre}old`)!.set(at('baked/charts-k-a.json'), res('charts 1'));
  w.store.get(`${pre}older`)!.set(at('anatomy/skins.bin'), res('skins'));
  await w.fire('install');
  assert.deepEqual(w.fetched.map((u) => u.replace('https://x.test/app/', '')).sort(), ['assets/kept-name-1.js', 'baked/charts-k-a.json', 'index.html']);
  assert.deepEqual(await textsOf(w.store.get(`${pre}new`)!), now, 'and the new cache holds this build\'s bytes');
});

test('an asset the browser\'s own cache still holds under the same name is asked again past it', async () => {
  const sw = buildSw({ build: 'n', files: [], boot: ['assets/a-1.js'], later: [], sums: { 'assets/a-1.js': fileSum(Buffer.from('new bytes')) } });
  const w = runSw(sw, [], { fetch: async (_u, init) => res(init?.cache === 'reload' ? 'new bytes' : 'old bytes') });
  await w.fire('install');
  assert.deepEqual(w.inits.map((i) => i?.cache), [undefined, 'reload']);
  assert.deepEqual(await textsOf(w.store.get('pps3d@/app/@n')!), { 'assets/a-1.js': 'new bytes' });
});

test('the worker a build writes takes every unchanged file from the copy before, the page as it is served included', async () => {
  const { spawnSync } = await import('node:child_process');
  const d = mkdtempSync(join(tmpdir(), 'pwa-sums-'));
  mkdirSync(join(d, 'assets'));
  writeFileSync(join(d, 'index.html'), '<meta name="pps-boot-bytes" content="0"><script type="module" src="./assets/a-1.js"></script>');
  writeFileSync(join(d, 'assets/a-1.js'), 'export const a = 1;');
  writeFileSync(join(d, '404.html'), 'not here');
  const r = spawnSync(process.execPath, ['scripts/pwa.mjs', d, 'abc'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const w = runSw(readFileSync(join(d, 'sw.js'), 'utf8'), ['pps3d@/app/@old']);
  for (const f of ['index.html', 'assets/a-1.js']) w.store.get('pps3d@/app/@old')!.set(`https://x.test/app/${f}`, res(readFileSync(join(d, f), 'utf8')));
  await w.fire('install');
  assert.deepEqual(w.fetched, [], 'nothing changed, nothing downloaded');
  // (the host's missing-page file is not part of the app)
  assert.deepEqual([...w.store.get('pps3d@/app/@abc')!.keys()].sort(), ['https://x.test/app/assets/a-1.js', 'https://x.test/app/index.html']);
});

test('what a start fetches through a dynamic import before the cover lifts is held at install, with what it imports', () => {
  for (const m of EARLY) assert.ok(existsSync(new URL(`../${m}`, import.meta.url)), `${m} is a source module`);
  const built: Record<string, string> = {
    'index.html': '<script type="module" src="./assets/main-Ab12Cd34.js"></script>',
    'assets/main-Ab12Cd34.js': 'import("./open-link-Ef56Gh78.js")', 'assets/open-link-Ef56Gh78.js': 'import"./share-wire-Ij90Kl12.js"', 'assets/share-wire-Ij90Kl12.js': '',
    'assets/shunt-courses.generated-Mn34Op56.js': '', 'assets/open-link-extra-Qr78St90.js': '',
  };
  const { boot, later } = orderFiles(Object.keys(built).sort(), (f: string) => built[f]!);
  assert.deepEqual(boot.slice(2).sort(), ['assets/open-link-Ef56Gh78.js', 'assets/share-wire-Ij90Kl12.js', 'assets/shunt-courses.generated-Mn34Op56.js']);
  assert.deepEqual(later, ['assets/open-link-extra-Qr78St90.js']);
  assert.deepEqual(earlyChunks('src/ui/shell/open-link.ts', ['assets/open-linker-Ef56Gh78.js']), [], 'only that module\'s own chunk');
});

test('a phone fills the print fonts only once it has printed; a Mac or an iPad fills them as before', async () => {
  const sw = buildSw({ build: 'p1', files: [], boot: ['index.html'], later: ['assets/late.js', 'fonts/pdf/inter-400-14.ttf', 'fonts/pdf/mono-500.ttf'] });
  const iphone = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Mobile/15E148' }, mac = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' };
  const names = (w: ReturnType<typeof runSw>) => [...w.store.get('pps3d@/app/@p1')!.keys()].map((u) => u.slice('https://x.test/app/'.length)).sort();
  const desk = runSw(sw, [], { navigator: mac });
  await desk.fire('install');
  assert.deepEqual(names(desk), ['assets/late.js', 'fonts/pdf/inter-400-14.ttf', 'fonts/pdf/mono-500.ttf', 'index.html']);
  const phone = runSw(sw, [], { navigator: iphone });
  await phone.fire('install');
  assert.deepEqual(names(phone), ['assets/late.js', 'index.html']);
  // its first print asks for one of them: that one is kept as served and the rest with it
  const waits: Promise<unknown>[] = [];
  let answer: Promise<unknown> | undefined;
  phone.on.fetch!({ request: { method: 'GET', url: 'https://x.test/app/fonts/pdf/inter-400-14.ttf', mode: 'cors' }, respondWith: (p: Promise<unknown>) => { answer = p; }, waitUntil: (p: Promise<unknown>) => { waits.push(p); } } as never);
  await answer; await Promise.all(waits);
  assert.deepEqual(names(phone), ['assets/late.js', 'fonts/pdf/inter-400-14.ttf', 'fonts/pdf/mono-500.ttf', 'index.html']);
  // the next build on that phone fills them too: the one before holds them
  const next = runSw(buildSw({ build: 'p2', files: [], boot: ['index.html'], later: ['fonts/pdf/mono-500.ttf'] }), ['pps3d@/app/@p1'], { navigator: iphone });
  next.store.get('pps3d@/app/@p1')!.set('https://x.test/app/fonts/pdf/mono-500.ttf', {});
  await next.fire('install');
  assert.ok(next.store.get('pps3d@/app/@p2')!.has('https://x.test/app/fonts/pdf/mono-500.ttf'));
});
