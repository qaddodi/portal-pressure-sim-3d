import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';
import { viewportUnits, rewriteValue, UNIT } from '../scripts/viewport-units.mjs';

// Mohammad, 4 Dec 2026 (zoomed cards sharp on a Mac, option 1): a landed card zoom is laid out at its real size under CSS `zoom` (cards/card-zoom-settle.ts). WebKit does not scale a viewport
// unit by `zoom`, so a card whose sizes read vh, vw or vmin laid out smaller zoomed than at rest. THE RULE: no stylesheet in src reaches the page with a viewport length in a declaration; the
// PostCSS step builds each as a registered px length, `calc(N * var(--u-vh))`, which tokens.css sets once on the root to 1vh. The rewrite is exact: N of the unit, nothing else changed.
const root = new URL('../', import.meta.url).pathname;
const sheets = (d: string, out: string[] = []): string[] => {
  for (const n of readdirSync(join(root, d))) { const p = `${d}/${n}`; if (statSync(join(root, p)).isDirectory()) sheets(p, out); else if (n.endsWith('.css')) out.push(p); }
  return out;
};

test('every stylesheet, as built, carries no viewport length outside the --u-* definitions', async () => {
  const left: string[] = [];
  for (const f of sheets('src')) {
    const out = await postcss([viewportUnits()]).process(readFileSync(join(root, f), 'utf8'), { from: f });
    out.root.walkDecls((d) => { if (!/^--u-/.test(d.prop) && new RegExp(UNIT.source).test(d.value)) left.push(`${f}: ${d.prop}: ${d.value}`); });
  }
  assert.deepEqual(left, []);
});

test('the build runs it first, in the dev server and the build alike', () => {
  assert.match(readFileSync(join(root, 'vite.config.ts'), 'utf8'), /postcss: \{ plugins: \[viewportUnits\(\), /);
});

test('tokens.css registers every --u-* as a <length> and sets it once on the root to 1 of its unit', () => {
  const t = readFileSync(join(root, 'src/ui/styles/tokens.css'), 'utf8');
  for (const u of ['vh', 'vw', 'vmin', 'vmax', 'dvh', 'svh', 'lvh', 'dvw', 'svw', 'lvw']) {
    assert.match(t, new RegExp(`@property --u-${u} \\{ syntax: '<length>'; inherits: true;`), u);
    assert.equal(t.split(`--u-${u}: 1${u};`).length, 2, u);
  }
});

test('the rewrite is exact and leaves names, colours and the --u-* definitions alone', async () => {
  assert.equal(rewriteValue('calc(100vw - 16px)'), 'calc(calc(100 * var(--u-vw)) - 16px)');
  assert.equal(rewriteValue('min(86dvh, .75vmin) 42vh'), 'min(calc(86 * var(--u-dvh)), calc(.75 * var(--u-vmin))) calc(42 * var(--u-vh))');
  assert.equal(rewriteValue('var(--x-12vh) #12vh'), 'var(--x-12vh) #12vh');
  const out = await postcss([viewportUnits()]).process(':root { --u-vh: 1vh; } /* 100vh */ .a { height: 42vh; }', { from: undefined });
  assert.equal(out.css, ':root { --u-vh: 1vh; } /* 100vh */ .a { height: calc(42 * var(--u-vh)); }');
});
