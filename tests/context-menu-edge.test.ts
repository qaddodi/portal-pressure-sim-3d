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

// The vein card (tap a vein: its name, pressures, Stenosis, Thrombus, Doppler) had no edge at all (Mohammad, 11 Dec: "no hairline", then "add it to vein cards"). Its paper is a plate
// child (.ac-plate) that stood at inset -1px over the card's own 1 px border, and the card clips to its padding box (overflow: hidden), so the plate's border was cut away whole.
// The plate stands inside the clip and wears the same line and rim as the pill and the menu.
test('the vein card\'s plate draws the pill\'s line inside its card\'s clip', () => {
  const pill = decl('.pz-bar', 'border');
  assert.equal(decl('.ac-card > .ac-plate', 'border'), pill, 'the vein card wears the pill\'s line');
  assert.ok(decl('.ac-card > .ac-plate', 'box-shadow')?.includes('inset 0 0 0 1px var(--glass-edge)'), 'and the glass rim');
  const clip = decl('.ac-card', 'overflow'), inset = decl('.ac-card > .ac-plate', 'inset') ?? '';
  if (clip === 'hidden' || clip === 'clip') assert.ok(!/-\d/.test(inset), `the card clips to its padding box, so a plate at inset ${inset} loses its border`);
});
