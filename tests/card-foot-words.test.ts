// The foot action is a word (Fable/Opus card review rec 78, approved 1 Dec 2026): no filled button inside a widget card, one accent-word rule for Measure, Place a TIPS, Band and Drain,
// on the widget card and on the slide's scope card. Rec 90: the base card carries no ring (every consumer overrides it) and the gallery's matches the menus'.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const CTL = read('src/ui/widgets/controls.css');

test('no widget card file draws a filled button', () => {
  for (const f of readdirSync(new URL('../src/ui/widgets/', import.meta.url)).filter((n) => n.endsWith('.tsx'))) {
    assert.doesNotMatch(read(`src/ui/widgets/${f}`), /className="btn primary/, `${f}: a filled primary button inside a card`);
  }
});

test('Measure, Place a TIPS, Band (card and slide) and Drain share the one accent-word rule with no fill, ring or shadow', () => {
  const rule = CTL.match(/\.wg-actb, ([^{]*)\{([^}]*)\}/);
  assert.ok(rule, 'the shared rule exists');
  for (const sel of ['.wg-card .btn.endo-band', '.pz-tool[data-kind="scope"] .btn.endo-band', '.wg-card .ab-drain']) assert.ok(rule[1].includes(sel), `${sel} is in the rule`);
  assert.match(rule[2], /background: none/); assert.match(rule[2], /box-shadow: none/); assert.match(rule[2], /border: 0/); assert.match(rule[2], /color: var\(--accent\)/);
  assert.match(rule[2], /font: 600 var\(--t-lab\)/, 'the weight and size of .wg-act');
  assert.match(rule[2], /min-height: var\(--hit, 36px\)/, 'the same tap size');
  assert.match(read('src/ui/widgets/instruments.tsx'), /className="wg-actb"/);
  assert.match(read('src/ui/widgets/stent.tsx'), /className="wg-actb"/);
  assert.match(read('src/ui/widgets/meal.tsx'), /className="wg-actb"/, 'Eat a meal and Back to fasting are accent words');
});

test('rec 90 and the no-outline rule (external review #12): no card surface wears a ring: the base card, the gallery and the phone sheet', () => {
  const W = read('src/ui/widgets/widgets.css');
  assert.doesNotMatch(W.match(/\.wg-card \{[^}]*\}/)![0], /hairline/);
  for (const sel of ['.wg-gallery', '.wg-foot']) assert.doesNotMatch(W.match(new RegExp(`${sel.replace('.', '\\.')} \\{[^}]*\\}`))![0], /hairline|inset 0 0 0/, `${sel} has no ring`);
});
