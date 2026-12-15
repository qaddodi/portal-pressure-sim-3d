// The first open (15 Dec 2026, owner: "when the app first loads and I click a menu like Settings or Healthy for the talks, the menu glitches out and doesn't respond until I click again and reopen it").
// Root cause: the menus' chunk (ui/shell/Sheets.tsx) is read in on the first tap, so every menu mounted ALREADY OPEN, in the same render that makes the sheets' clip. A menu looked its box up in the page
// during that render (`document.querySelector`), found no clip yet, fell back to `.sh-root` (no `pointer-events: auto`, no entrance, no z-index: a menu that cannot be pressed) and moved to the clip on its next render.
// The rule pinned here, for every menu and sheet on every device: what stands in the sheets' clip is mounted only once the clip's own box is in the page and is handed that box (useSheetRoot), never a
// lookup that can run before it exists. Node only: the clip is rendered to markup (bundled by vite, CSS dropped), with the page's `document` stood in for.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

mkdirSync('node_modules/.cache', { recursive: true });
const entry = resolve('node_modules/.cache/sheet-clip-entry.tsx');
writeFileSync(entry, `export { ClipBox, useSheetRoot, sheetRoot } from '${resolve('src/ui/shell/SheetClip.tsx')}';\nexport { createElement } from 'react';\nexport { renderToStaticMarkup } from 'react-dom/server';\n`);

type El = object;
interface M {
  ClipBox: unknown; useSheetRoot(): El | null; sheetRoot(): El | null;
  createElement(c: unknown, p?: unknown, ...kids: unknown[]): unknown; renderToStaticMarkup(e: unknown): string;
}
let mod: Promise<M> | null = null;
const load = (): Promise<M> => mod ??= (async () => {
  const { build } = await import('vite');
  const res = await build({
    configFile: false, logLevel: 'silent', root: process.cwd(), plugins: [],
    build: { ssr: entry, write: false, minify: false, emptyOutDir: false, rollupOptions: { output: { format: 'esm' } } },
  });
  const first = (Array.isArray(res) ? res[0]! : res) as { output: { code?: string }[] };
  const out = resolve('node_modules/.cache/sheet-clip-test.mjs');
  writeFileSync(out, first.output.find((o) => typeof o.code === 'string')!.code!);
  return await import(pathToFileURL(out).href) as M;
})();

/** The page as it is during the first open's render: `.sh-root` is in it, the sheets' clip is not (yet). */
const SH_ROOT = { name: 'sh-root' };
const pageWith = (clip: El | null) => {
  (globalThis as { document?: unknown }).document = { querySelector: (sel: string) => (sel.includes('data-clip="sheets"') ? clip : sel === '.sh-root' ? SH_ROOT : null) };
};
after(() => { delete (globalThis as { document?: unknown }).document; });

test('the sheets\' clip mounts what stands in it only once its own box is in the page; the Tests card\'s and the cards\' clips mount at once as before', async () => {
  const m = await load();
  const kid = m.createElement('i', { id: 'kid' });
  const html = (id: string, inner?: El | null) => m.renderToStaticMarkup(m.createElement(m.ClipBox, { id, inner }, kid));
  assert.equal(html('sheets', null), '<div class="sh-clip" data-clip="sheets"><div class="sh-clip-in"></div></div>', 'no box yet: nothing stands in it, so no menu can look for a box that is not there');
  assert.equal(html('sheets', {}), '<div class="sh-clip" data-clip="sheets"><div class="sh-clip-in"><i id="kid"></i></div></div>', 'the box is in: what stands in it is mounted, open or not');
  for (const id of ['tests', 'cards']) assert.equal(html(id, null), `<div class="sh-clip" data-clip="${id}"><div class="sh-clip-in"><i id="kid"></i></div></div>`, `${id}: unchanged`);
});

test('a menu in the sheets\' clip is handed the clip\'s box on its very first render, even while the page holds no clip and holds .sh-root (the first open); a menu outside it looks the page up as before', async () => {
  const m = await load();
  const box = { name: 'clip-in' };
  let seen: El | null | undefined;
  const Probe = () => { seen = m.useSheetRoot(); return null; };
  pageWith(null);   // (the render that makes the clip: the page has `.sh-root`, no clip)
  m.renderToStaticMarkup(m.createElement(m.ClipBox, { id: 'sheets', inner: box }, m.createElement(Probe)));
  assert.equal(seen, box, 'the clip\'s own box, not the page\'s .sh-root (the bug: the menu stood in .sh-root, unpressable, and moved on its next render)');
  seen = undefined;
  m.renderToStaticMarkup(m.createElement(Probe));
  assert.equal(seen, SH_ROOT, 'outside the clip (the presenter pill\'s Settings, built after the page) the lookup is the page\'s, clip first, .sh-root after');
  const CLIP = { name: 'clip-in-of-the-page' };
  pageWith(CLIP);
  seen = undefined;
  m.renderToStaticMarkup(m.createElement(Probe));
  assert.equal(seen, CLIP, 'and the clip when the page has one');
  // a card's clip hands nothing to a menu: only the sheets' clip is a menu's home
  seen = undefined;
  m.renderToStaticMarkup(m.createElement(m.ClipBox, { id: 'cards', inner: box }, m.createElement(Probe)));
  assert.equal(seen, CLIP);
});
