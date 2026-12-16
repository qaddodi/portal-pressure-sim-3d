// The frost over the Lobule and the Sinusoid (his yes, 9 Dec 2026) reaches the paint only if the tint is derived where --pz-frost is set (review of 16 Dec, GPU-14 / PERF-02 / VIS-24).
// A custom property that reads var() is resolved where it is declared: `--glass-tint` on :root is a finished 66 percent colour, so a box that sets --pz-frost: 78% but does not re-derive
// the tint paints 66 and every test that only read the variable stayed green. This reads every stylesheet (postcss) and holds the general rule, not the two views.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';

const sheets: [string, ReturnType<typeof postcss.parse>][] = [];
(function walk(dir: string): void {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p); else if (n.endsWith('.css')) sheets.push([p, postcss.parse(readFileSync(p, 'utf8'))]);
  }
})('src');

type Hit = { file: string; selector: string; decl: string; value: string };
const declared = (prop: string): Hit[] => {
  const out: Hit[] = [];
  for (const [file, root] of sheets) root.walkDecls(prop, (d) => {
    const rule = d.parent;
    if (rule?.type !== 'rule') return;
    for (const selector of (rule as postcss.Rule).selectors) out.push({ file, selector: selector.replace(/\s+/g, ' ').trim(), decl: d.prop, value: d.value });
  });
  return out;
};
// ":where(.dk-bar)::before" and ".dk-bar::before" are the same box; ":root:is([data-fig-view=...]) X" is X under a view.
const box = (sel: string): string => sel.replace(/^:root(?::is\([^)]*\)|\[[^\]]*\])*\s+/, '').replace(/:where\(([^()]*)\)/g, '$1');
const weight0 = (sel: string): boolean => !/[.#\[:]/.test(sel.replace(/:where\([^()]*\)/g, '').replace(/::[\w-]+/g, ''));

test('every box that sets --pz-frost also derives --glass-tint from it on that same box', () => {
  const sets = declared('--pz-frost').filter((h) => h.selector !== ':root');
  assert.ok(sets.length >= 3, 'the lobule and sinusoid frost is set on the glass boxes, the dock face and the slide pill face');
  const derives = declared('--glass-tint').filter((h) => /var\(--pz-frost/.test(h.value) && h.selector !== ':root' && !h.selector.includes('.stage-wrap'));
  const derived = new Set(derives.map((h) => box(h.selector)));
  const missing = [...new Set(sets.map((h) => box(h.selector)))].filter((b) => !derived.has(b));
  assert.deepEqual(missing, [], 'these set --pz-frost but keep the root\'s 66 percent tint (declare --glass-tint on the same selector, app-03-layouts.css)');
});

test('the tint is derived from the frost variable, never a literal percentage, on the root and on the boxes', () => {
  const all = declared('--glass-tint');
  assert.ok(all.some((h) => h.selector === ':root'), 'the root keeps the page\'s own tint for everything that is not a box');
  for (const h of all) assert.match(h.value, /var\(--pz-frost, 66%\)/, `${h.file} ${h.selector} derives the tint from --pz-frost`);
});

test('nothing eases --pz-frost on the root, html or body (a transition there restyles the whole page every frame of a dive)', () => {
  const bad = declared('transition').filter((h) => /--pz-frost/.test(h.value) && /^(:root|html|body)$/.test(h.selector));
  assert.deepEqual(bad, []);
});

test('the ease of the frost weighs nothing, so a box\'s own transition is never taken over (the toast\'s fade was wiped by it on 16 Dec)', () => {
  const eases = declared('transition').filter((h) => /--pz-frost/.test(h.value));
  assert.ok(eases.length >= 3, 'the glass boxes and the two faces ease the frost');
  for (const h of eases) assert.ok(weight0(h.selector), `${h.file} ${h.selector}: a transition of the frost must carry no class, id or attribute weight (use :where)`);
  for (const h of eases) assert.ok(!/glass\.css$|humanized\.css$/.test(h.file), `${h.file}: the humanized layer wins over every component's transition, so it may not declare this shorthand`);
});
