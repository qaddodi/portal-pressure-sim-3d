// The figure's vein menu (the right-click or long-press menu, .fcm) wears the glass pills' and cards' edge (Mohammad, 11 Dec: "the vein menu that pops up should have the same thin
// hairline that other pills and UI menus have"): the 1 px line in the text ink at 10 % that the slide pill (.pz-bar) draws, round the glass rim (--glass-edge). It had the rim alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCss, stylesheets, type Rule } from './css-parse.ts';

const rules: Rule[] = stylesheets().flatMap(([f, css]) => parseCss(f, css));
const decl = (sel: string, prop: string): string | undefined => rules.filter((r) => r.sel === sel).flatMap((r) => r.decls).find((d) => d.prop === prop)?.value;

test('the vein menu has the slide pill\'s outline, and its rim is the glass rim in every mode', () => {
  const pill = decl('.pz-bar', 'border');
  assert.ok(pill && pill.includes('var(--text) 10%'), `the slide pill's outline: ${pill}`);
  assert.equal(decl('.fcm', 'border'), pill, 'the menu wears the same line');
  const shadows = rules.filter((r) => /(^|[\s>,])\.fcm(\[|$|\s*$)/.test(r.sel)).flatMap((r) => r.decls.filter((d) => d.prop === 'box-shadow').map((d) => `${r.sel}: ${d.value}`));
  assert.ok(shadows.length >= 3, shadows.join('\n'));
  for (const s of shadows) assert.ok(s.includes('inset 0 0 0 1px var(--glass-edge)'), s);
});
