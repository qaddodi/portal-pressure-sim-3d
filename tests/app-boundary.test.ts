// The app never blanks (P0-1): two boundary layers (the figure's, the whole app's) and the lazy-pane boundary. A node test cannot mount React into a page, so the three classes are bundled with esbuild (CSS dropped),
// put into the state a caught error leaves them in (getDerivedStateFromError, the same call React makes), and their render() output is checked as markup; the wiring is checked in the source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { renderToStaticMarkup } from 'react-dom/server';

mkdirSync('node_modules/.cache', { recursive: true });
const entry = resolve('node_modules/.cache/boundary-entry.ts');
writeFileSync(entry, `export { AppBoundary, CrashCard, crashDetails } from '${resolve('src/ui/shell/AppBoundary.tsx')}'; export { LazyBoundary } from '${resolve('src/ui/shell/LazyBoundary.tsx')}'; export { CardBoundary } from '${resolve('src/ui/cards/CardBoundary.tsx')}'; export { ChunkError } from '${resolve('src/boot/lazy-retry.ts')}'; export { BootCrash } from '${resolve('src/ui/shell/BootCrash.tsx')}'; export { NoWebGL } from '${resolve('src/ui/shell/NoWebGL.tsx')}';`);
const outfile = resolve('node_modules/.cache/boundary-test.mjs');
const res = await build({
  configFile: false, logLevel: 'silent', root: process.cwd(), plugins: [], define: { 'import.meta.env.VITE_BUILD': '"test@abc1234"' },
  // (peerjs is CommonJS to node: left outside the bundle its named `Peer` cannot be imported, so it goes in as the app's build has it)
  ssr: { noExternal: ['peerjs'] },
  // (one file: the test writes out one bundle and imports it, so a dynamic import anywhere under the boundaries must not split a chunk off. Since 7c73ccc4a (9 Dec) the share
  // link's code reaches a lazy part, rollup split icon-paths into its own chunk, the test wrote the entry alone and failed to load it)
  build: { ssr: entry, write: false, minify: false, emptyOutDir: false, rollupOptions: { external: ['virtual:search-index'], output: { format: 'esm', inlineDynamicImports: true } } },
});
const first = (Array.isArray(res) ? res[0]! : res) as unknown as { output: { code?: string }[] };
const out = first.output.find((o) => typeof o.code === 'string') as { code: string };
writeFileSync(outfile, out.code);
const m = await import(pathToFileURL(outfile).href) as typeof import('../src/ui/shell/AppBoundary.tsx') & typeof import('../src/ui/shell/LazyBoundary.tsx') & typeof import('../src/ui/shell/BootCrash.tsx') & typeof import('../src/ui/shell/NoWebGL.tsx') & typeof import('../src/ui/cards/CardBoundary.tsx') & { ChunkError: typeof import('../src/boot/lazy-retry.ts').ChunkError };   // (the bundle's own ChunkError: instanceof needs the same class)

/** A boundary in the state React leaves it in after a child threw `err`. */
function caught(B: unknown, props: unknown, err: unknown): { state: unknown; render(): unknown } {
  const C = B as { new (p: unknown): { state: unknown; render(): unknown }; getDerivedStateFromError(e: unknown): unknown };
  const b = new C(props);
  b.state = C.getDerivedStateFromError(err);
  return b;
}
const html = (n: unknown) => renderToStaticMarkup(n as never);

test('figure layer: the fallback says the figure stopped, with Reload and Copy details, and no link to the old app', () => {
  const b = caught(m.AppBoundary, { layer: 'figure', children: 'KID' }, new Error('three exploded'));
  const h = html(b.render());
  assert.match(h, /role="alert"/); assert.match(h, /The figure stopped drawing/);
  assert.ok(!h.includes('three exploded'), 'the raw reason is never printed on the card: it goes out with Copy details (4 Dec review E-06)');
  assert.match(h, />Reload</); assert.match(h, />Copy details</); assert.ok(!/portal-pressure-simulator|2D simulator/.test(h), 'no link to the retired app (owner, 1 Dec: "Yes remove")');
  assert.ok(!/KID/.test(h), 'the failed child is gone');
});
test('root layer: a full card with Reload and Copy details, and no other link', () => {
  const h = html(caught(m.AppBoundary, { layer: 'root', children: 'KID' }, new Error('shell threw')).render());
  assert.match(h, /Something went wrong/); assert.match(h, /sh-crash-root/); assert.match(h, />Reload</); assert.match(h, />Copy details</); assert.ok(!/2D simulator/.test(h), 'no old link');
});
test('with no error a boundary renders its children untouched', () => {
  const b = new (m.AppBoundary as never as new (p: unknown) => { render(): unknown })({ layer: 'figure', children: 'KID' });
  assert.equal(b.render(), 'KID');
});
test('a thrown non-Error and an empty message still give words', () => {
  const s = (m.AppBoundary as unknown as { getDerivedStateFromError(e: unknown): { failed: string } });
  assert.equal(s.getDerivedStateFromError('plain string').failed, 'plain string');
  assert.equal(s.getDerivedStateFromError(new Error('')).failed, 'Error');
});
test('Copy details carries the message, the build and the browser', () => {
  assert.equal(m.crashDetails('boom', 'main@abc', 'UA/1'), 'boom\nBuild: main@abc\nBrowser: UA/1');
});
test('the lazy boundary: offline says it needs a connection with Try again; a newer build says Reload', async () => {
  const { ChunkError } = m;
  const off = html(caught(m.LazyBoundary, { children: 'KID' }, new ChunkError('x', true, false)).render());
  assert.ok(off.includes('This pane isn’t saved on this device yet'), off); assert.match(off, />Try again</); assert.ok(!/>Reload</.test(off));
  const stale = html(caught(m.LazyBoundary, { children: 'KID' }, new ChunkError('x', false, true)).render());
  assert.match(stale, /newer version is out/); assert.match(stale, />Reload</);
});

test('wiring: App wraps only the Stage in the figure layer (the shell stays outside it), and main renders App only inside the root layer', () => {
  const app = readFileSync('src/App.tsx', 'utf8');
  assert.match(app, /<AppBoundary layer="figure"><Stage \/><\/AppBoundary>/);
  const figure = app.indexOf('</AppBoundary>');
  assert.ok(app.indexOf('<Shell />') > figure, 'the Shell is outside the figure boundary');
  // (each label layer in a net of its own: one that throws never takes the others' names, 4 Dec: the Sinusoid's captions threw on mount and every figure name went)
  for (const layer of ['LabelLayer', 'CircuitCaptions', 'LobuleCaptions', 'SinusoidCaptions']) assert.match(app, new RegExp(`<CardBoundary[^>]*>\\s*<${layer} \\/>\\s*<\\/CardBoundary>`), `${layer} has a quiet boundary of its own`);
  const main = readFileSync('src/main.tsx', 'utf8');
  const apps = main.match(/<App\s*\/>/g) ?? [];
  assert.equal(apps.length, 1);
  assert.match(main, /<AppBoundary layer="root"><App \/><\/AppBoundary>/);
});
test('the fallbacks fade in (never pop) and respect reduced motion', () => {
  const css = readFileSync('src/ui/shell/shell.css', 'utf8');
  assert.match(css, /\.sh-crash, \.sh-lazyfail \{ animation: sh-fade-in/);
  // (Reduce Motion keeps the fade: a fade is not travel, review A8-01, 3 Dec; the lint fails an `animation: none` under it)
  assert.doesNotMatch(css, /prefers-reduced-motion: reduce\) \{ \.sh-crash, \.sh-lazyfail \{ animation: none/);
});

test('the engine stopping AFTER the app is up shows the same card with Reload, not a frozen figure (R12)', () => {
  const stopped = html(m.CrashCard({ layer: 'engine', message: 'The simulation did not answer.' }));
  assert.match(stopped, /The model stopped/); assert.ok(!stopped.includes('The simulation did not answer'), 'no raw reason on screen'); assert.match(stopped, />Reload</); assert.match(stopped, /role="alert"/);
  const app = readFileSync('src/App.tsx', 'utf8');
  assert.match(app, /status === 'crashed' && <EngineStopped \/>/, 'App shows it when the engine store says crashed');
  assert.ok(!/location\.reload\(\)/.test(app), 'Reload keeps the talk or the patient (boot/reload.ts)');
});

test('one crash surface: the boot crash, like the app card, keeps the reason off the screen and offers Copy details with Reload (4 Dec review E-06)', () => {
  const h = html(m.BootCrash({ reason: 'Worker script failed: engine.worker.js 404' }));
  const shows = (s: string) => h.includes(s);
  assert.ok(!shows('Worker script failed') && !shows('404'), 'the reason is not on the screen');
  assert.ok(shows('>Copy details<') && shows('>Reload<') && shows('role="alert"'), h);
});
test('the no-WebGL page says what to do and offers Reload (4 Dec review E-05)', () => {
  const h = html(m.NoWebGL());
  assert.ok(h.includes('Quit and reopen the browser') && h.includes('>Reload<') && h.includes('role="alert"'), h);
});
test('a control\u2019s own net drops the part alone, shuts what it left open, and tries again on a new key', () => {
  const shut: unknown[] = [], boom = new Error('slide list threw');
  const b = caught(m.CardBoundary, { name: 'slide-list', resetKey: 'a', onFail: (e: unknown) => shut.push(e), children: 'KID' }, boom) as unknown as {
    state: { failed: string | null }; props: { resetKey: string }; render(): unknown; componentDidCatch(e: unknown): void; componentDidUpdate(p: { resetKey: string }): void; setState(s: { failed: null }): void };
  assert.equal(b.render(), null);
  const error = console.error; console.error = () => {};
  try { b.componentDidCatch(boom); } finally { console.error = error; }
  assert.deepEqual(shut, [boom]);
  b.setState = (next) => { b.state = next; };
  b.componentDidUpdate({ resetKey: 'a' }); assert.equal(b.render(), null, 'same slide: stays dropped');
  b.componentDidUpdate({ resetKey: 'other' }); assert.equal(b.render(), 'KID', 'another slide: tried again');
});
