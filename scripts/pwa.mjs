#!/usr/bin/env node
// Offline: writes dist/sw.js, a service worker that holds every built file (the build's file names are hashed, so a cache is one build). Run by scripts/build.mjs after vite.
// One cache per copy of the site (the live site and /preview/ each have their own scope), named `pps3d@<scope path>@<build>`.
// The files are held in the order the app needs them (orderFiles): the page, then what it loads before its first picture (the entry, the chunks it imports
// statically, the style sheets, the engine's worker, the fonts, the organ data), then the parts opened later (lazy chunks). Install is the first list only, file by
// file, each asked again on a failed answer and skipped when already held, so an install cut short goes on from where it stopped and a worker that is active can
// always start the app offline. The second list is filled once the page is quiet ('pps:fill', src/pwa/register.ts), and any of it asked for before then is kept as it is served.
// A new build installs its cache, takes over, and drops the older ones, except the newest of them and every one an open tab still runs (a tab left open through three deploys keeps finding its own
// files: on activate the worker asks each open tab its build, 'pps:build', src/pwa/register.ts; a tab that does not answer in time (one from before this question existed, or a frozen iOS tab) keeps the three newest older builds).
// "Newest" is the order the caches were made in (caches.keys() lists them so), never the order of their names: a name ends in a commit hash, and hashes do not sort by date.
// The build pill (src/ui/shell/BuildPill.tsx) drops this copy's worker and caches to load the newest build at once. Pages (navigations) are network first
// (a new build shows when online) and fall back to this build's page when offline, or when the network says nothing for 1.5 s and a copy is held (NAV_WAIT_MS: a bad signal does not keep a
// phone on the splash; with no copy held the page waits for the network). The fill of the parts opened later is skipped on Save-Data or a 2g link (fetched on use and kept, as before).
// Navigation preload is NOT used: the preload request obeys the HTTP cache, and the host lets a browser keep the page ten minutes, which is the stale-build bug the no-cache fetch below was written against.
// The build also writes the byte total of the install list into the page (<meta name="pps-boot-bytes">, stampBootBytes): index.html's wait bar fills with the bytes that arrived against it.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { PDF_DIR, PDF_CACHE_PREFIX } from '../src/ui/deck/pdf-keep.ts';

/** Every file under `dir` as a path relative to it, '/'-separated, without the worker itself, the build note, the hidden source maps (`*.map`: a tester's trace is read against them, no page fetches them), guides/ (the two tester guides, about 1 MB each, and the two tutorial PDFs, about 0.35 MB each,
 *  opened from a link; offline, Help › Tutorial says so instead of opening a page that cannot load: shell/tutorial-link.ts) and the About flyers (about/, 2 MB and 0.6 MB PDFs opened from a link), nor 404.html (the host's own page for an address that is not there). */
export function listFiles(dir) {
  const out = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else out.push(relative(dir, p).split('\\').join('/')); } };
  walk(dir);
  return out.filter((f) => f !== 'sw.js' && f !== 'build-info.txt' && f !== '404.html' && !f.startsWith('guides/') && !f.startsWith('about/') && f !== 'brand/og.png' && !f.endsWith('.map')).sort();
}

/** The figure's data files, which the build names by content under assets/ (scripts/hash-data.mjs): a script that names one needs it, as it needed the fixed name before. */
const DATA = /^assets\/(?:organs-baked|organs-lod|skins|circuit-skins|organs|organ-art)-[\w-]{8}\.(?:bin|json)$/;
const isText = (f) => /\.(html|js|mjs|css)$/.test(f);
/** What one built file needs before it can run: a page's scripts, preloads, style sheets and icons; a script's static imports, its workers (`new URL(…, import.meta.url)`) and
 *  the public files it names (the organ data); a style sheet's `url(…)` files. A dynamic `import(…)` is not a need: that is a part opened later. */
function needsOf(file, text, files) {
  const dir = posix.dirname(file), out = [];
  const add = (ref) => { const p = posix.normalize(posix.join(dir, ref.split(/[?#]/)[0])); if (files.has(p)) out.push(p); };
  if (file.endsWith('.html')) for (const m of text.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)) add(m[1]);
  else if (file.endsWith('.css')) for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) { if (!/^(data:|#|https?:)/.test(m[1])) add(m[1]); }
  else {
    for (const m of text.matchAll(/(?:\bfrom|\bimport)\s*(["'`])(\.{1,2}\/[^"'`]+)\1/g)) add(m[2]);
    for (const m of text.matchAll(/new URL\(\s*(["'`])([^"'`]+)\1\s*,\s*import\.meta\.url\s*\)/g)) add(m[2]);
    for (const f of files) if ((!f.startsWith('assets/') || DATA.test(f)) && f.includes('/') && isText(file) && text.includes(f)) out.push(f);   // (a public file a boot script fetches by name: anatomy/organs.bin)
  }
  return out;
}

/** The iOS launch pictures (brand/launch/, 48 of them, 1.7 MB): iOS takes the one for its screen when the app is added to the home screen and keeps it itself, so the worker never holds them:
 *  not at install (every visitor fetched all 48, and one failure stopped the offline copy) and not in the quiet fill. A page that asks is served from the network. Audit 10 Dec. */
export const ON_DEVICE = [/^brand\/launch\//];

/** Files the first picture does not need, kept out of the install list whatever names them (a boot script's string or `new URL` names them, but the page asks for them only later, or never on most devices):
 *  the Lobule's baked weld plan and the worker that plans it when there is none (read in by the quiet ladder once the cover is up, boot/warm.ts rung `welds`, or by the first dive into the Lobule), and the fonts' other alphabets
 *  (the browser fetches one only when a character in its range is drawn) the iPhone remote's parts (a talk on a Mac asks for them, or the phone that scanned its code) and STIX Two Math, the face of an equation's letters (the part it is set with, 47 kB: asked by a talk with an equation under its start cover, talk.ts fontsIn, and read in behind the first picture with every other face, boot/fonts-ahead.ts; 16 Dec review PERF-04). They are filled when the page is quiet, and a page that asks first is served from the network and keeps the copy. */
export const LATE = [...ON_DEVICE, /^lobule\//, /^patients\//, /^assets\/circuit-skins-[\w-]{8}\.bin$/, /^assets\/organs-lod-[\w-]{8}\.bin$/, /^assets\/organs-[\w-]{8}\.bin$/, /^assets\/(?:weld|field|cell|ink)-worker-[^/]*\.js$/, /^assets\/skin-aside-worker-[^/]*\.js$/, /^fonts\/.*-(?:latin-ext|greek|greek-ext|cyrillic|cyrillic-ext|vietnamese)\.woff2$/, /^fonts\/stix-two-math(?:-eq)?\.woff2$/, /^assets\/(?:remote-[\w-]+|qrcode)-[\w-]{8}\.(?:js|css)$/];
export const isLate = (f) => LATE.some((re) => re.test(f));

/** Parts every start fetches through a dynamic import before the cover lifts, by their source module: held at install and counted by boot-bytes like the rest.
 *  The link and session reader (Shell.tsx) and the shunt courses the figure reads as it is built (circuit/custom-course.ts). */
export const EARLY = ['src/ui/shell/open-link.ts', 'src/scene/circuit/shunt-courses.generated.ts'];
/** The built chunk of one EARLY module, which the bundler names after its file. */
export const earlyChunks = (module, files) => { const name = posix.basename(module, '.ts').replaceAll('.', '\\.'); return files.filter((f) => new RegExp(`^assets/${name}-[\\w-]{8}\\.js$`).test(f)); };

/** Files the build ships but the worker never fetches ahead: the organs file (1.4 MB, read only when the baked organs cannot be used; a second copy of organs-baked.bin) and the whole maths face
 *  (394 kB; the app's equations are set from its 47 kB part, fonts.css). A page that does ask for one is served from the network and the worker keeps its copy. */
export const FALLBACK = [...ON_DEVICE, /^assets\/organs-[\w-]{8}\.bin$/, /^fonts\/stix-two-math\.woff2$/];
export const isFallback = (f) => FALLBACK.some((re) => re.test(f));

/** What `list` costs on the wire, in bytes: text is sent gzipped by the host (Pages), the .bin data is already compressed or int16 and goes as it is. `read(file)` gives a file's bytes. */
export function wireBytes(list, read) {
  return list.reduce((a, f) => { const b = read(f); return a + (/\.(html|js|mjs|css|json|svg|webmanifest)$/.test(f) ? gzipSync(b).length : b.length); }, 0);
}
const BOOT_META = /(<meta name="pps-boot-bytes" content=")\d*(">)/;
/** The page with the install list's byte total written into its `pps-boot-bytes` meta (index.html reads it for the wait bar). A page without the meta is an error: the bar would never fill. */
export function stampBootBytes(html, bytes) {
  if (!BOOT_META.test(html)) throw new Error('pwa: index.html has no <meta name="pps-boot-bytes">');
  return html.replace(BOOT_META, `$1${Math.round(bytes)}$2`);
}

/** The built files in the order the app needs them. `boot`: the page first, then everything it loads before the first picture, in the order met; `later`: the rest.
 *  `read(file)` gives a file's text (the build's own files; a test hands a table). */
export function orderFiles(files, read, page = 'index.html') {
  const all = new Set(files), boot = [], seen = new Set();
  const visit = (f) => {
    if (seen.has(f) || isLate(f)) return;
    seen.add(f); boot.push(f);
    if (isText(f)) for (const n of needsOf(f, read(f), all)) visit(n);
  };
  if (all.has(page)) visit(page);
  for (const m of EARLY) earlyChunks(m, files).forEach(visit);
  return { boot, later: files.filter((f) => !seen.has(f) && !isFallback(f)) };
}

/** A file's content mark in the worker: the first 8 bytes of its SHA-256, as hex. */
export const fileSum = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 16);

/** The worker's text. `boot` and `later` are orderFiles' two lists (left out: every file is a boot file).
 *  @param {{ build: string, files: string[], boot?: string[], later?: string[], sums?: Record<string, string> }} o */
export function buildSw({ build, files, boot = files, later = [], sums = {} }) {
  return `// Portal Pressure 3D service worker, build ${build}. Written by scripts/pwa.mjs; do not edit.
const BUILD = ${JSON.stringify(build)};
const BOOT = ${JSON.stringify(boot)};
const LATER = ${JSON.stringify(later)};
// each file's content mark, in the order of BOOT then LATER
const MARKS = ${JSON.stringify(boot.concat(later).map((f) => sums[f] ?? ''))};
const SUMS = new Map(BOOT.concat(LATER).map((f, i) => [f, MARKS[i]]));
const SCOPE = new URL('./', self.registration.scope);
const PREFIX = 'pps3d@' + SCOPE.pathname + '@';
const NAME = PREFIX + BUILD;
const href = (f) => new URL(f, SCOPE).href;
const URLS = new Set(BOOT.concat(LATER).map(href));
const HOME = href('index.html');
const PDF_PATH = SCOPE.pathname + ${JSON.stringify(PDF_DIR)};
const PDF_CACHE = ${JSON.stringify(PDF_CACHE_PREFIX)} + SCOPE.pathname;
// The fonts only Print notes reads (about 1 MB). A phone fills them once it has printed, not before (25 Dec: he lectures from a phone and prints from a Mac).
const PRINT = LATER.filter((f) => f.startsWith('fonts/pdf/'));
const isPhone = () => /iPhone|iPod|Android.+Mobile/.test((self.navigator && self.navigator.userAgent) || '');
const PDF_GONE = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Lecture notes</title>'
  + '<p style="font: 17px/1.5 system-ui, sans-serif; margin: 3em auto; max-width: 30em; padding: 0 1em">These lecture notes are no longer kept on this device. Open the talk and press Print notes again.</p>';
// How long a page waits for the network before the held copy is shown, when one is held (the install holds one, so only a first visit waits for the network alone).
const NAV_WAIT_MS = 1500;
// Save-Data on, or a 2g link: the parts opened later are not filled in the background (they are fetched on use and kept, as ever). iOS's Low Data Mode is not visible to a page; Chrome's Data Saver is.
const lowData = () => { const c = self.navigator && self.navigator.connection; return !!c && (c.saveData === true || /^(slow-)?2g$/.test(c.effectiveType || '')); };

// A file asked again on a failed answer (right after a deploy an edge of the host can still be on the old site), up to three more times, past the HTTP cache.
// (A file whose name carries no hash (the page, the manifest, the data) is asked past the HTTP cache: the host lets a browser keep it ten minutes, and the page held at install was an old one.)
const hashed = (url) => url.includes("/assets/");
const pull = async (url) => { let res; for (let i = 0; i < 4; i++) { try { res = await fetch(url, i ? { cache: 'reload' } : hashed(url) ? undefined : { cache: 'no-cache' }); if (res.status < 400) return res; } catch (err) { if (i === 3) throw err; } await new Promise((r) => setTimeout(r, 400 * 2 ** i)); } return res; };
const sumOf = async (res) => {
  try { const d = await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer()); return Array.from(new Uint8Array(d, 0, 8), (b) => b.toString(16).padStart(2, '0')).join(''); }
  catch { return ''; }
};
// A deploy downloads only what it changed: a file an older copy holds byte for byte (SUMS) is taken from that cache.
const carried = async (url, f) => {
  const want = SUMS.get(f);
  if (!want) return undefined;
  for (const k of (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== NAME).reverse()) {
    const old = await (await caches.open(k)).match(url);
    if (old && (await sumOf(old)) === want) return old;
  }
  return undefined;
};
// An assets/ name is not always its content (hash-data and css-unused rewrite after naming): old bytes are asked past.
const fresh = async (url, f) => {
  const res = await pull(url), want = SUMS.get(f);
  if (!want || res.status !== 200 || !hashed(url)) return res;
  const got = await sumOf(res);
  return got && got !== want ? fetch(url, { cache: 'reload' }) : res;
};
// Put one file in this build's cache unless it is there. \`must\`: a failure stops the install; otherwise it is left for the next fill. True when the file is held now.
const hold = async (c, f, must) => {
  const url = href(f);
  if (await c.match(url)) return true;
  try { const res = (await carried(url, f)) ?? (await fresh(url, f)); if (res.status !== 200) throw new Error('sw: ' + f + ' ' + res.status); await c.put(url, res); return true; }
  catch (err) { if (must) throw err; return false; }
};
// In list order, a few at a time: what the app needs first is held first. Answers how many files could not be held (a file that fails does not stop the ones after it).
const holdAll = async (list, must) => { const c = await caches.open(NAME); let i = 0, failed = 0; const lane = async () => { while (i < list.length) { if (!(await hold(c, list[i++], must))) failed++; } }; await Promise.all([lane(), lane(), lane(), lane()]); return failed; };
// One fill of the parts opened later at a time, whoever asks (two tabs asking together used to fetch every missing file twice). It answers 'filled' only when every file is held, else 'partial'.
// (a phone that has printed, on this build or the one before, fills the print fonts with the rest, so printing again offline still works after an update)
const toFill = async () => {
  if (!isPhone()) return LATER;
  for (const f of PRINT) if (await held(href(f))) return LATER;
  return LATER.filter((f) => !PRINT.includes(f));
};
let filling, printing;
const fillOnce = () => (filling ??= toFill().then((list) => holdAll(list, false)).then((n) => (n === 0 ? 'filled' : 'partial'), () => 'partial').finally(() => { filling = undefined; }));

// The install holds the boot list (a failure there fails it), then the parts opened later too, for at most INSTALL_FILL_MS (a link too slow for it goes on as before: the page asks for the rest when it is quiet).
// A tab keeps running the build it loaded: when a deploy removes that build's files from the host, every file the worker holds is one that tab can still open (17 Dec: the menu's file was gone, the menu never opened).
const INSTALL_FILL_MS = 45000;
const holdRest = () => {
  if (!LATER.length || lowData()) return undefined;
  let t;
  return Promise.race([fillOnce(), new Promise((r) => { t = setTimeout(r, INSTALL_FILL_MS); })]).finally(() => clearTimeout(t));
};
self.addEventListener('install', (e) => { e.waitUntil(holdAll(BOOT, true).then(holdRest).then(() => self.skipWaiting())); });

// The builds the open tabs of this scope run, each asked on its own port; null when a tab does not answer in time (one that predates the question: nothing is dropped on that guess).
const ASK_MS = 1500;
/** How many older builds stay when a tab does not say which it runs. */
const KEEP_UNANSWERED = 3;
const runningBuilds = async () => {
  let tabs;
  try { tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); } catch { return null; }
  const answers = await Promise.all(tabs.map((t) => new Promise((res) => {
    const ch = new MessageChannel(), timer = setTimeout(() => res(null), ASK_MS);
    ch.port1.onmessage = (m) => { clearTimeout(timer); ch.port1.close(); res(String(m.data)); };
    try { t.postMessage('pps:build', [ch.port2]); } catch { clearTimeout(timer); ch.port1.close(); res(null); }
  })));
  return answers.includes(null) ? null : new Set(answers);
};

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // keys() lists caches in the order they were made: the last of the older ones is the build before this (a tab still open on it), and every build an open tab says it runs stays; the rest go
    const older = (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== NAME);
    const running = await runningBuilds();
    // (a tab that does not answer (one from before the question, or an iOS tab frozen in the background, which never answers) keeps the newest KEEP_UNANSWERED older builds, not all of
    // them: a tab frozen for weeks used to stop every prune for as long as it stayed open, one whole build's files per deploy; audit 10 Dec, 1.3.4)
    const unsure = running ? 1 : KEEP_UNANSWERED;
    await Promise.all(older.slice(0, -unsure).filter((k) => !running || !running.has(k.slice(PREFIX.length))).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// 'pps:fill': the page is quiet, hold the parts opened later. 'pps:files': which files this build holds (the page tells an update that changed its files from one it already runs).
self.addEventListener('message', (e) => {
  if (e.data === 'pps:files' && e.ports[0]) e.ports[0].postMessage(BOOT.concat(LATER));
  else if (e.data === 'pps:fill' && !lowData()) e.waitUntil(fillOnce().then((r) => e.ports[0]?.postMessage(r)));
});

// This build's copy, else (when older is true) the copy of the build before it (an older tab asks for its own hashed files, which the server no longer has). Only this scope's caches.
const held = async (url, older = true) => {
  const own = await (await caches.open(NAME)).match(url);
  if (own || !older) return own;
  for (const k of (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== NAME).reverse()) { const hit = await (await caches.open(k)).match(url); if (hit) return hit; }
  return undefined;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  // Print notes' PDF, kept by the notes tab in this copy's own cache (src/ui/deck/pdf-keep.ts): its address lasts as long as the PDF is kept, so Download, Share, Print and reload read it again
  // (a blob: address died with the page that made it). Answered from the cache whatever kind of request reads it; one no longer kept says so in a page, never the host's 404.
  if (url.pathname.startsWith(PDF_PATH)) {
    e.respondWith(caches.open(PDF_CACHE).then((c) => c.match(url.origin + url.pathname)).then((hit) => hit || new Response(PDF_GONE, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
    return;
  }
  if (req.mode === 'navigate') {
    // only this copy's own front page; another copy under this one (the /preview/ folder of the live site) is its own worker's
    const home = url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + 'index.html';
    if (!home) return;
    e.respondWith((async () => {
      // (past the HTTP cache, the host lets a browser keep the page ten minutes, which showed the build before the one just deployed)
      const net = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
      const copy = await held(HOME);   // (a cache read: a few ms, while the network is already on its way)
      if (!copy) return net.catch(() => Response.error());
      // (an error page is no answer when a copy is held: the host down (5xx) or the page missing (404) shows the held copy, not the host's error; audit 10 Dec)
      const good = net.then((r) => (r.status >= 400 ? Promise.reject(new Error('sw: page ' + r.status)) : r));
      try { return await Promise.race([good, new Promise((_, no) => setTimeout(no, NAV_WAIT_MS))]); }
      catch { return copy; }
    })());
    return;
  }
  const bare = url.origin + url.pathname;
  // A page or worker says which build it runs (?b=<commit>, src/pwa/for-build.ts): a tab left open through a deploy is answered from THAT build's copy, or a 404 (the page works it out live), never the newest (M4).
  // A build made after this worker, or one whose cache is gone, is answered by the host.
  const asked = url.searchParams.get('b');
  if (asked && asked !== BUILD && !url.pathname.startsWith(SCOPE.pathname + 'assets/')) {
    e.respondWith((async () => {
      const names = await caches.keys(), at = names.indexOf(PREFIX + asked);
      if (at >= 0 && at < names.indexOf(NAME)) return (await (await caches.open(PREFIX + asked)).match(bare)) || new Response('', { status: 404, statusText: 'not held for that build' });
      return fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
    })());
    return;
  }
  const mine = URLS.has(bare);
  if (!mine && !url.pathname.startsWith(SCOPE.pathname + 'assets/')) return;
  // A hashed file (assets/) never changes under its name, so the build before may serve it to a tab that still runs it. A file whose name carries no hash (the baked meshes, the organ data) changes under
  // its name: the build before holds the OLD one, so it is never served in this build's place (22 Nov: a phone was served the build before's baked meshes, 10 minutes and a deploy
  // after they were rebaked). Such a file comes from this build's own copy, else from the network past the HTTP cache (the host lets a browser keep it ten minutes), and the build before only answers offline.
  const hashedAsset = url.pathname.startsWith(SCOPE.pathname + 'assets/');
  e.respondWith((async () => {
    const hit = await held(bare, hashedAsset);
    if (hit) return hit;
    let res;
    try { res = await fetch(hashedAsset ? req : req.url, hashedAsset ? undefined : { cache: 'no-cache', credentials: 'same-origin' }); }
    catch (err) { const old = hashedAsset ? undefined : await held(bare); if (old) return old; throw err; }
    // a file of this build asked for before the fill reached it is kept as it is served
    if (mine && res.status === 200 && res.type === 'basic') {
      const copy = res.clone(), kept = caches.open(NAME).then((c) => c.put(bare, copy)).catch(() => {});
      // (a phone's first print: the other print fonts are held with the one asked for, so any talk prints offline from then on)
      const first = isPhone() && !lowData() && PRINT.some((f) => href(f) === bare);
      e.waitUntil(first ? kept.then(() => (printing ??= holdAll(PRINT, false).finally(() => { printing = undefined; }))) : kept);
    }
    return res;
  })());
});
`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const dist = process.argv[2] ?? fileURLToPath(new URL('../dist', import.meta.url));
  const build = process.argv[3] ?? 'local';
  const files = listFiles(dist);
  const { boot, later } = orderFiles(files, (f) => readFileSync(join(dist, f), 'utf8'));
  // the page's wait bar knows what the first picture costs: the install list's bytes on the wire, written into the page before the worker lists it
  writeFileSync(join(dist, 'index.html'), stampBootBytes(readFileSync(join(dist, 'index.html'), 'utf8'), wireBytes(boot, (f) => readFileSync(join(dist, f)))));
  const sums = Object.fromEntries(files.map((f) => [f, fileSum(readFileSync(join(dist, f)))]));
  writeFileSync(join(dist, 'sw.js'), buildSw({ build, files, boot, later, sums }));
  const kb = (list) => Math.round(list.reduce((a, f) => a + statSync(join(dist, f)).size, 0) / 1024);
  // what a first visit downloads: text is sent gzipped by the host (Pages); the .bin data is already compressed or int16, sent as it is
  const wire = (list) => Math.round(wireBytes(list, (f) => readFileSync(join(dist, f))) / 1024);
  console.log(`sw.js: ${files.length} files, build ${build}; held at install (before the first picture): ${boot.length} files, ${kb(boot)} kB on disk, about ${wire(boot)} kB on the wire; filled when quiet: ${later.length} files, ${kb(later)} kB on disk, about ${wire(later)} kB on the wire`);
}
