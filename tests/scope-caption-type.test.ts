// The scope lens's caption is set as a figure name (Mohammad, 4 Dec 2026: "the labels on the small scope should look better somehow; fix and more look like the labels we use"):
// one stylesheet rule for both (labels.css `.lb .lb-name, .lb-word`), the same custom properties from the one source (type.ts typeVars, lookVars), sentence case, no tracking,
// the letter halo and not a soft shadow. docs/approved/scope-lens.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { captionOf } from '../src/ui/scope/scope-caption.ts';

const read = (p: string) => readFileSync(p, 'utf8');

test('the lens caption is a figure name: the names\' own rule and type', () => {
  const lens = read('src/ui/scope/ScopeLens.tsx');
  assert.match(lens, /className="pz-lens-cap lb-word" style=\{\{ \.\.\.capType,/, 'the caption carries the names\' class and their custom properties');
  assert.match(lens, /typeVars\(vp\), \.\.\.lookVars\(lookId, vp\)/, 'the sizes and ink come from type.ts, as the label layer\'s do');
  const labels = read('src/scene/labels/labels.css');
  assert.match(labels, /\.lb \.lb-name, \.lb-word \{[^}]*font-size: var\(--lb-f-name\); font-weight: var\(--lb-w-name\); color: var\(--lb-name\)/, 'one rule sets a figure name and the caption');
  assert.match(labels, /\.lb > span, \.lb-word \{[^}]*-webkit-text-stroke: var\(--lb-halo-w\) var\(--lb-halo\)/, 'one rule draws their halo');
  // (the caption's own rules position it and nothing else: no type of their own to drift from the names')
  for (const f of ['src/ui/styles/app-11-deck-visuals.css', 'src/ui/css3d-over-2d.css']) {
    for (const m of read(f).matchAll(/\.pz-lens-cap[^{]*\{([^}]*)\}/g)) {
      assert.doesNotMatch(m[1]!, /font-size|font-weight|letter-spacing|text-transform|color:|text-shadow|-webkit-text-stroke/, `${f} sets the caption's type itself`);
    }
  }
});

test('its words are in sentence case, as the figure\'s names are', () => {
  for (const c of [captionOf(null), captionOf({ metrics: { varix: { present: true, grade: { label: 'Small' } } }, bands: 2 }),
    captionOf({ metrics: { varix: { present: true, grade: { label: 'Large' } } }, bleed: { active: true, site: 'VAR' } })]) {
    assert.match(c, /^[A-Z][a-z]/); assert.equal(c.slice(1), c.slice(1).toLowerCase(), c);
  }
});
