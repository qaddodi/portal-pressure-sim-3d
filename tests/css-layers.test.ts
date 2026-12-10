// The cascade's layers (W3, UI production audit, 2 Dec 2026). The root rule: which rule wins is decided by its LAYER, never by load order, specificity or `!important`.
// `@layer tokens, base, shell, components, humanized, numbers, reduce, a11y;` is named once, on the first line of styles/tokens.css (the first sheet main.tsx pulls in), and every stylesheet puts ALL its rules in one
// of them, as its first and last line. The `!important` count per file is a ratchet: it only goes down (tests/important-baseline.json, frozen). Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { LAYERS, BASELINE, stylesheets, sheetLayout, topLevel, importantCounts, importantIn, overBaseline } from '../scripts/css-layers.mjs';
import { parseCss } from './css-parse.ts';

const root = new URL('../', import.meta.url).pathname;
const sheets = stylesheets(root) as [string, string][];
const ORDER = 'tokens, base, shell, components, humanized, numbers, reduce, a11y';

/** Which layer each sheet that is not a plain component sheet belongs in. Everything else is `components` until it is reconciled with the shell (see tokens.css). */
const LAYER_OF: Record<string, string> = {
  'ui/styles/tokens.css': 'tokens',
  'ui/humanized.css': 'humanized', 'ui/glass.css': 'humanized', 'ui/numbers.css': 'numbers',
  'ui/shell/focus-ring.css': 'a11y', 'ui/a11y/a11y.css': 'a11y', 'ui/a11y/reduced.css': 'a11y',
};

test('the order is named once, on the first line of tokens.css, and in no other sheet', () => {
  assert.deepEqual(LAYERS, ORDER.split(', '));
  const tokens = readFileSync(`${root}src/ui/styles/tokens.css`, 'utf8');
  const first = topLevel(tokens).statements[0];
  assert.equal(first, `@layer ${ORDER}`, 'the first statement of tokens.css names the layers');
  const named = sheets.filter(([, css]) => topLevel(css).statements.some((s) => /^@layer\s+[\w-]+\s*,/.test(s))).map(([f]) => f);
  assert.deepEqual(named, ['ui/styles/tokens.css'], 'a layer is placed where it is first named: no other sheet may name the order');
  assert.ok(topLevel(tokens).blocks.findIndex((b) => b.prelude === '@layer tokens') >= 0);
});

test('main.tsx reads the sheet that names the layers before every other sheet (tokens.css is the first thing styles/index.css pulls in)', () => {
  const main = readFileSync(`${root}src/main.tsx`, 'utf8');
  assert.equal([...main.matchAll(/^import '([^']+\.css)'/gm)].map((m) => m[1])[0], './ui/styles/index.css');
  const index = readFileSync(`${root}src/ui/styles/index.css`, 'utf8');
  assert.equal([...index.matchAll(/@import "([^"]+)"/g)][0]![1], './tokens.css');
});

test('every stylesheet puts all its rules in one layer, as its first and last line (an unlayered rule would beat every layered one)', () => {
  const bad: string[] = [];
  for (const [f, css] of sheets) {
    if (f === 'ui/styles/index.css') { assert.equal(topLevel(css).blocks.length, 0, 'index.css only imports'); continue; }
    const { layers, outside } = sheetLayout(css);
    if (layers.length !== 1) bad.push(`${f}: ${layers.length} layer blocks`);
    // the registered custom properties are the one thing that sits outside a layer (a registration is not a rule that competes), and only in tokens.css
    const stray = outside.filter((p) => !(f === 'ui/styles/tokens.css' && p.startsWith('@property ')));
    if (stray.length) bad.push(`${f}: rules outside the layer: ${stray.slice(0, 3).join(' | ')}`);
    // and a registration sits nowhere else: not inside this sheet's layer either (glass.css and deck-ui.css held three inside theirs; audit 10 Dec, 1.5)
    const inside = (css.replace(/\/\*[\s\S]*?\*\//g, '').match(/@property\s/g) ?? []).length - outside.filter((p) => p.startsWith('@property ')).length;
    if (inside > 0) bad.push(`${f}: ${inside} @property inside a layer: register it at the top of tokens.css`);
    const lines = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).trimEnd().split('\n');   // (a header comment may come first; the layer's block opens at the first line after it)
    const open = lines.findIndex((l) => l.trim() !== '' && !l.startsWith('@layer ' + ORDER) && !l.startsWith('@property'));
    if (layers[0] && !new RegExp(`^@layer ${layers[0]} \\{$`).test(lines[open] ?? '')) bad.push(`${f}: the layer opens on line ${open + 1}, not as its first line`);
    if (lines.at(-1) !== '}') bad.push(`${f}: the layer does not close on the last line`);
    const want = LAYER_OF[f] ?? 'components';
    if (layers[0] && layers[0] !== want) bad.push(`${f}: in "${layers[0]}", expected "${want}"`);
  }
  assert.deepEqual(bad, []);
});

test('the layers come in the order a person would ask: tokens, base, shell, components, humanized, numbers, reduce, a11y (the later wins; for !important the earlier)', () => {
  const sheet = (f: string) => parseCss(f, sheets.find(([x]) => x === f)![1]);
  assert.ok(sheet('ui/humanized.css').every((r) => r.layer === 'humanized'));
  assert.ok(sheet('ui/glass.css').every((r) => r.layer === 'humanized'));
  assert.ok(sheet('ui/shell/focus-ring.css').every((r) => r.layer === 'a11y'));
  assert.ok(sheet('ui/styles/tokens.css').every((r) => r.layer === 'tokens'));
  // tokens are custom properties only (a rule that sets a real property is a component's)
  const real = sheet('ui/styles/tokens.css').flatMap((r) => r.decls.filter((d) => !d.prop.startsWith('--') && d.prop !== 'color-scheme').map((d) => `${r.sel} {${d.prop}}`));
  assert.deepEqual(real, [], 'tokens.css sets custom properties (and the look\'s color-scheme) only');
});

test('the retired pills, the glass and the focus gate are decided by their layer: none of the three sheets says !important (W3)', () => {
  for (const f of ['ui/humanized.css', 'ui/glass.css', 'ui/shell/focus-ring.css']) assert.equal(importantIn(sheets.find(([x]) => x === f)![1]), 0, `${f} wins by its layer`);
  // and html:root, the weight added to out-rank the lifted 2D rules, is gone from the humanized sheet
  assert.doesNotMatch(sheets.find(([x]) => x === 'ui/humanized.css')![1].replace(/\/\*[\s\S]*?\*\//g, ''), /html:root/);
});

test('ratchet: no stylesheet gains an !important, and a new one has none (tests/important-baseline.json is frozen: only down)', () => {
  const counts = importantCounts(root) as Record<string, number>;
  const baseline = (existsSync(`${root}${BASELINE}`) ? JSON.parse(readFileSync(`${root}${BASELINE}`, 'utf8')) : {}) as Record<string, number>;
  assert.deepEqual(overBaseline(counts, baseline), [], 'let the layer decide (styles/tokens.css) instead of !important; or lower the baseline with node scripts/css-layers.mjs --update when a count has gone down');
  const slack = Object.entries(baseline).filter(([f, n]) => !f.startsWith('_') && (counts[f] ?? 0) < n).map(([f, n]) => `${f}: ${counts[f] ?? 0} left, the baseline says ${n}`);
  assert.deepEqual(slack, [], 'run node scripts/css-layers.mjs --update to take the baseline down to what is left');
});

test('a layer wrapper does not hide an !important from the count, and a comment that says it does not count', () => {
  assert.equal(importantIn('@layer components { .a { color: red !important; } }'), 1);
  assert.equal(importantIn('@layer components { /* !important */ .a { color: red; } }'), 0);
  assert.equal(importantIn('.a { color: red ! important; }'), 1);
  // the reader of layout sheets sees through the wrapper: a rule keeps its layer and no media context
  const r = parseCss('x.css', '@layer humanized { @media (hover: hover) { .a { color: red; } } .b { color: blue; } }');
  assert.deepEqual(r.map((x) => [x.sel, x.layer, x.ctx]), [['.a', 'humanized', '@media (hover: hover)'], ['.b', 'humanized', '']]);
});
