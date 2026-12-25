// Ascites' second view (Mohammad, 10 Dec 2026, option 3 and the head's names, Abdomen | Fluid balance; docs/approved/ascites-fluid-view.md): the slides' day card with its forces, in the Ascites
// pane's screen, behind a head Seg. The pane keeps the Abdomen view's height (the Fluid balance view stands over its parts and crossfades), so the one thing to hold is that the pane's
// declared need (pane-need.ts abFluidH) is never under the card's own height at any width the card is laid at, so the card never clips or scrolls where the Abdomen view fits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fluidOf } from '../src/ui/charts/fluid/model.ts';
import { ForcesAverage, settledKey } from '../src/ui/charts/fluid/data.ts';
import { fluidFrame } from '../src/ui/charts/fluid/frame.ts';
import { tessellate } from '../src/ui/charts/geometry.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import type { Forces } from '../src/ui/charts/fluid/model.ts';
import { abFluidH, AB_FLUID, SEG_H } from '../src/ui/tests/pane-need.ts';
import { COL_SHARE } from '../src/ui/layout/column.ts';
import { ctxOf } from './charts-helpers.ts';
import { steady, timeOf, stopwatch } from './timing.ts';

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
  assert.ok(pane.includes('<FluidLive on={tab === \'fluid\'} />'), 'the live day card, looking only while its view is on');
  assert.match(src('src/ui/tests/abdomen/FluidLive.tsx'), /<FluidCard inputs=\{shown\} params=\{paramsNow\(\)\} window forces live \/>/, 'the day card with its forces');
  assert.match(pane, /className="inst-seg"/, 'the one switch look every instrument pane uses');
  assert.match(css, /\.ab-fv \{[^}]*position: absolute;/, 'the view stands over the Abdomen view\'s parts, so the pane never resizes');
  assert.match(css, /\.ab\[data-view="fluid"\] > :not\(\.ab-head\):not\(\.ab-fv\) \{[^}]*opacity: 0;/, 'the Abdomen view\'s parts fade out');
  assert.match(css, /\.ab-fv\[data-on\] \{[^}]*opacity: 1;/, 'and the card fades in');
  assert.ok(SEG_H >= 44, 'the head is a tap-sized switch');
});

test('the live card follows every engine frame at no cost a frame: built only on the frame a printed number changes, its figures tabular and written in place', () => {
  // (10 Dec 2026, his ?perf readout and his "why can't it update like in real time": the card was built on every engine frame with its numbers rolling, the words 5 to 10 ms of each, the glide
  //  restarted each time, so the numbers flickered, and the clock never went idle. Now it reads the model every frame and builds only when a digit it prints changes.)
  const live = src('src/ui/tests/abdomen/FluidLive.tsx');
  assert.match(live, /useEngine\(\(s\) => \(on \? s\.frames : 0\)\)/, 'it follows the engine frames, while its view is on and never out of sight');
  assert.match(live, /if \(!on\) return;/, 'and does nothing out of sight');
  assert.match(live, /window forces live \/>/, 'the card is told its numbers run live');
  assert.match(src('src/ui/charts/fluid/FluidCard.tsx'), /glide=\{!running\}/, 'no blend restarts between builds');
  const avg = new ForcesAverage(), p = { albumin: 3, cirrhosis: 1 };
  let raw = 0, built = 0, last = '', lastBuilt = '';
  for (let fr = 0; fr < 7200; fr++) {   // two minutes of the model's frames at 60 a second, a breath of a fifth of a mmHg every four seconds
    const t = fr / 60, swing = 0.2 * Math.sin(2 * Math.PI * t / 4), r = { ...F, pc: F.pc + swing, pi: F.pi + swing / 2 };
    const k0 = settledKey(f, r, p); raw += k0 === last ? 0 : 1; last = k0;
    const k = settledKey(f, avg.next(r, fr * 1000 / 60), p);
    if (k !== lastBuilt) built++;
    lastBuilt = k;
  }
  assert.ok(raw > 200, `the raw numbers change on most frames (${raw})`);
  assert.ok(built <= 60, `the card is built ${built} times in 7,200 frames`);
  assert.equal(settledKey(f, F, p), settledKey(f, { ...F, pc: F.pc + 0.02 }, p), 'a change under what the card prints is not a change');
  assert.notEqual(settledKey(f, F, p), settledKey(f, { ...F, pc: F.pc + 0.2 }, p), 'a printed digit is');
  // a build and its drawing's meshes cost well under a millisecond (the browser's cost was the words' rolls, not this)
  const c = ctxOf('dark', 326, 'desktop'), n = 300;
  for (let i = 0; i < 30; i++) tessellate(fluidFrame(f, F, c, { window: true, forces: true, live: true }));
  const build = () => { for (let i = 0; i < n; i++) tessellate(fluidFrame(f, { ...F, pc: F.pc + i * 0.01 }, c, { window: true, forces: true, live: true })); };
  const ms = steady(() => timeOf(build) / n, (t) => t < 1, (t) => t);
  stopwatch(ms < 1, `a live build and its mesh: ${ms.toFixed(3)} ms`);
});

test('live figures are tabular, so a number that changes leaves the words round it where they stand; a slide\'s card is as it was', () => {
  const at = (o: { live?: boolean }, pc: number) => fluidFrame(f, { ...F, pc, pi: 5 }, ctxOf('dark', 326, 'desktop'), { window: true, forces: true, ...o });
  const words = (fr: ReturnType<typeof fluidFrame>) => fr.shapes.filter((s): s is TextShape => s.k === 'text');
  const net = (fr: ReturnType<typeof fluidFrame>) => words(fr).find((s) => s.s === 'Net filtration')!.x;
  // net 1.1 (pc 12.2) against 8.8 (pc 19.9): every digit is one width (measure.ts), so a changing figure moves nothing
  assert.equal(net(at({ live: true }, 12.2)), net(at({ live: true }, 19.9)), 'a live card does not move its words as the digits change');
  const lw = words(at({ live: true }, 12.2)), sw = words(at({}, 12.2));
  assert.ok(lw.filter((s) => /\d/.test(s.s) && s.font !== 'math').every((s) => s.tab), 'every live figure is tabular');
  assert.ok(sw.every((s) => !s.tab), 'a slide\'s card has none');
  assert.equal(lw.length, sw.length, 'the same words');
});
