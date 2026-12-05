// The case bar and the tab row are one dock, so their sides are one pair of numbers (5 Dec 2026, iPhone daily picture: the case bar stood 2 px wider on each side than the tab row under it, 6 px
// in against 8, because it had taken the dock's BOTTOM inset (--m-phone-inset) for its sides, and the dock's own box showed through as a second rounded box).
// The rule, not the instance: the dock's sides are tokens.css --dock-l and --dock-r (a phone's edge from the safe inset, an upright iPad's column); the dock reads them, and so does every
// bar that stands flush on it. No stylesheet may give such a bar a left or a right of its own, so a new bar cannot drift from the dock by a few pixels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseCss } from './css-parse.ts';
import { COL_INSET, PHONE_EDGE } from '../src/ui/layout/column.ts';

const root = new URL('../src/ui/', import.meta.url).pathname;
const strip = (c: string) => c.replace(/\/\*[\s\S]*?\*\//g, '');
const css = (rel: string) => strip(readFileSync(join(root, rel), 'utf8'));
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : f.endsWith('.css') ? [join(d, f)] : []));

/** The bars that stand flush on the thumb dock: their selectors, one per bar. Add a bar here and it is held to the dock's sides. */
const FLUSH_BARS = ['.case-layer[data-thumb] .case-bar'];

test('the dock\'s sides are two tokens: a phone\'s 8 px edge from the safe inset, an upright iPad\'s column', () => {
  const tokens = css('styles/tokens.css');
  assert.equal(PHONE_EDGE, 8);
  const rules = parseCss('tokens.css', tokens);
  const base = rules.find((x) => x.decls.some((d) => d.prop === '--dock-l'));
  assert.equal(rules.filter((x) => x.decls.some((d) => d.prop === '--dock-l' || d.prop === '--dock-r')).length, 1, 'one place sets the dock\'s sides');
  assert.equal(base?.sel, ':root', 'in the look tokens\' own block, so every look has it');
  const v = (p: string) => base?.decls.find((d) => d.prop === p)?.value;
  assert.equal(v('--dock-l'), 'var(--dock-col-l, calc(var(--safe-l, 0px) + var(--edge-phone)))');
  assert.equal(v('--dock-r'), 'var(--dock-col-r, calc(var(--safe-r, 0px) + var(--edge-phone)))');
  // (an upright iPad names the column through --dock-col-l/r, on a rule of no weight: layout-class.test.ts holds that no layout rule has weight of its own)
  const tall = rules.find((x) => x.layouts?.join() === 'tablet-tall' && x.decls.some((d) => d.prop === '--dock-col-l'));
  assert.deepEqual(tall?.decls.map((d) => `${d.prop}: ${d.value}`), ['--dock-col-l: var(--col-inset)', '--dock-col-r: var(--col-inset)']);
  assert.match(tokens, new RegExp(`--col-inset:\\s*${COL_INSET * 100}%`));
});

test('the dock stands on the two tokens on every layout that has a thumb dock', () => {
  const rules = parseCss('app-07-floating.css', css('styles/app-07-floating.css')).filter((r) => r.sel === '.vdock' && r.layouts?.includes('phone'));
  assert.ok(rules.length > 0, 'the phone dock rule is there');
  for (const r of rules) {
    const m = new Map(r.decls.map((d) => [d.prop, d.value]));
    assert.equal(m.get('left'), 'var(--dock-l)');
    assert.equal(m.get('right'), 'var(--dock-r)');
  }
  const tall = parseCss('app-10-thumb-dock.css', css('styles/app-10-thumb-dock.css')).find((r) => r.sel === '.app.thumb .vdock:not(.mini)' && r.layouts?.includes('tablet-tall'));
  assert.deepEqual(tall?.decls.filter((d) => d.prop === 'left' || d.prop === 'right').map((d) => d.value), ['var(--dock-l)', 'var(--dock-r)'], 'the upright iPad\'s dock too');
});

test('every bar flush on the dock takes the dock\'s sides, and no layout gives it sides of its own', () => {
  const found = new Set<string>();
  for (const f of files(root)) {
    for (const r of parseCss(f, strip(readFileSync(f, 'utf8')))) {
      if (!FLUSH_BARS.includes(r.sel)) continue;
      found.add(r.sel);
      for (const d of r.decls) {
        if (d.prop !== 'left' && d.prop !== 'right') continue;
        assert.equal(d.value, d.prop === 'left' ? 'var(--dock-l)' : 'var(--dock-r)', `${r.sel} ${d.prop} in ${f.replace(root, '')}${r.layouts ? ` (${r.layouts})` : ''}`);
      }
    }
  }
  for (const sel of FLUSH_BARS) assert.ok(found.has(sel), `${sel} is styled`);
});

test('nothing but the dock\'s own rules names the dock\'s side inset by number or by the bottom inset', () => {
  // the failure this pins: a bar's sides written from --m-phone-inset (the BOTTOM inset, 6 px) instead of the dock's sides (8 px)
  const bad = /(?:^|[;{\s])(?:left|right):[^;}]*--m-phone-inset/;
  for (const f of files(root)) assert.ok(!bad.test(css(f.replace(root, ''))), `${f.replace(root, '')} sets a side from the bottom inset`);
});
