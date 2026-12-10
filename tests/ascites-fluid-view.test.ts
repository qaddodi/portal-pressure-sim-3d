// Ascites' second view (Mohammad, 10 Dec 2026, option 3 and the head's names, Abdomen | Fluid balance; docs/approved/ascites-fluid-view.md): the slides' day card with its forces, in the Ascites
// pane's screen, behind a head Seg. The pane keeps the Abdomen view's height (the Fluid balance view stands over its parts and crossfades), so the one thing to hold is that the pane's
// declared need (pane-need.ts abFluidH) is never under the card's own height at any width the card is laid at, so the card never clips or scrolls where the Abdomen view fits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fluidOf } from '../src/ui/charts/fluid/model.ts';
import { fluidFrame } from '../src/ui/charts/fluid/frame.ts';
import type { Forces } from '../src/ui/charts/fluid/model.ts';
import { abFluidH, AB_FLUID, SEG_H } from '../src/ui/tests/pane-need.ts';
import { COL_SHARE } from '../src/ui/layout/column.ts';
import { ctxOf } from './charts-helpers.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const f = fluidOf({ hepLymph: 3.2, splLymph: 1.6, lymphCap: 4, lymphOver: 0.8, lymphBack: 0.3, lymphNet: 0.5 })!;
const F: Forces = { out: 9.4, pull: 6.1, pc: 14.4, pi: 5, sigma: 0.4, pic: 23.75, pii: 8.5, sin: 18.4, cv: 7.8 };

test('the pane\'s declared need for the Fluid balance view is at or over the card\'s own height at every sheet width the card is laid at', () => {
  // (phone sheets: the sheet is the viewport less 16, the pane's 2 x 14 and the screen's 2 x 16 off it; an upright iPad's is its column, sized for the mini and the Air: the card grows past 446 px with a wider column, and scrolls in its screen at Half)
  for (const w of [375, 390, 393, 402, 430, 440, 744, 820]) {
    const sheet = w > 600 ? Math.round(w * COL_SHARE) : w - 16, W = sheet - AB_FLUID.sides, device = w > 600 ? 'tablet-portrait' : 'phone-portrait';
    for (const look of ['light', 'dark'] as const) {
      const h = fluidFrame(f, F, ctxOf(look, W, device), { window: true, forces: true }).h;
      assert.ok(abFluidH(w) >= h + AB_FLUID.padY, `${look} ${w}: ${abFluidH(w)} px declared, the card is ${h} + ${AB_FLUID.padY} at ${W} px wide`);
    }
  }
});

test('the head stands first in the pane and the Fluid balance view over the Abdomen view\'s parts, in one place, both reading from the one head Seg', () => {
  const pane = src('src/ui/tests/abdomen/AbdomenPane.tsx'), css = src('src/ui/tests/abdomen/abdomen.css'), model = src('src/ui/tests/abdomen/model.ts');
  assert.match(model, /views: \[\['belly', 'Abdomen'\], \['fluid', 'Fluid balance'\]\]/, 'the two names he picked');
  assert.ok(pane.indexOf('data-part="head"') < pane.indexOf('data-part="screen"'), 'the head is above the screen');
  assert.ok(pane.includes('<FluidCard') && pane.includes('window') && pane.includes('forces'), 'the day card with its forces');
  assert.match(pane, /className="inst-seg"/, 'the one switch look every instrument pane uses');
  assert.match(css, /\.ab-fv \{[^}]*position: absolute;/, 'the view stands over the Abdomen view\'s parts, so the pane never resizes');
  assert.match(css, /\.ab\[data-view="fluid"\] > :not\(\.ab-head\):not\(\.ab-fv\) \{[^}]*opacity: 0;/, 'the Abdomen view\'s parts fade out');
  assert.match(css, /\.ab-fv\[data-on\] \{[^}]*opacity: 1;/, 'and the card fades in');
  assert.ok(SEG_H >= 44, 'the head is a tap-sized switch');
});
