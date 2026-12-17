// Audit 12 Dec (440 x 736 phone): Ascites 5 and 18 stood their Fluid balance card 54.5 px past its box (box 325, content 389.5). The card keeps its size on every slide (cards/keeps-size.ts, Mohammad 9 Dec), so the layer never
// fits it, and the planner boxed it at 60% of the shared column like any held card: nothing gave, the last rows were clipped. On a 402 x 874 iPhone 18 Pro it was 353 to 367 px, 23 to 37 px short.
// Mohammad's pick (12 Dec, "Figure gives up room instead"): the card is whole, the words keep their 40% of the column, and the figure gives up what the card lacks, down to FIG_GIVE of its floor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planLayout, FIG_GIVE } from '../src/ui/layout/plan.ts';
import { figFloorOf } from '../src/ui/layout/rules2d.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const FLUID_H = 389.5;   // the card at a phone's width (the audit's content height: the chart's 345 and its padding)
const SCREENS = [
  { n: 'iPhone 18 Pro', w: 402, h: 874, safe: { top: 62, bottom: 34, left: 0, right: 0 } },
  { n: 'iPhone 18 Pro Max in Safari', w: 440, h: 736, safe: { top: 0, bottom: 0, left: 0, right: 0 } },
  { n: 'iPhone 393', w: 393, h: 852, safe: { top: 59, bottom: 34, left: 0, right: 0 } },
  { n: 'iPhone 390', w: 390, h: 844, safe: { top: 47, bottom: 34, left: 0, right: 0 } },
  { n: 'iPhone 18 Pro Max', w: 440, h: 956, safe: { top: 62, bottom: 34, left: 0, right: 0 } },
];

test('a data card that keeps its size is boxed whole on every phone, whatever the words ask, and the plan says nothing is held', () => {
  for (const vp of SCREENS) for (const wh of [150, 200, 245, 300, 330]) {
    const p = planLayout(vp as never, [{ id: 'teach', slot: 'words', h: wh }, { id: 'ladder', slot: 'data', h: FLUID_H, hold: true, keeps: true }] as never, 'words', 0, false);
    const d = p.cards.find((c) => c.slot === 'data')!;
    assert.ok(d.rect.h + 0.5 >= FLUID_H, `${vp.n}, words ${wh}: the card is ${d.rect.h} px of ${FLUID_H}`);
    assert.ok(!p.overflow.includes('ladder'), `${vp.n}, words ${wh}: the plan does not call the card held`);
  }
});

test('it is the same box on every slide of a screen, and the figure keeps at least the share of its floor FIG_GIVE leaves it', () => {
  for (const vp of SCREENS) {
    const boxes = new Set<number>(), free: number[] = [];
    for (const wh of [200, 245, 300]) {
      const p = planLayout(vp as never, [{ id: 'teach', slot: 'words', h: wh }, { id: 'ladder', slot: 'data', h: FLUID_H, hold: true, keeps: true }] as never, 'words', 0, false);
      boxes.add(p.cards.find((c) => c.slot === 'data')!.rect.h); free.push(p.free.h);
    }
    assert.ok(Math.max(...boxes) - Math.min(...boxes) <= 1, `${vp.n}: one box height across the slides, to the rounding of a pixel (${[...boxes]})`);
    assert.ok(Math.min(...free) >= (1 - FIG_GIVE) * figFloorOf(vp.h) - 1, `${vp.n}: the figure keeps ${Math.min(...free)} px`);
  }
});

// His 12 Dec pick, "any card already at 12 px": a held card (its fit spent, its words at the floor) takes what it lacks from the figure the same way. Variceal bleed 18's Baveno VIII path
// stood 351 px in a 325 px box at 440 x 736 (audit b057eeac, F-0090a6).
test('a held card is boxed whole the same way, up to FIG_GIVE of the figure; past that it still says it is held, and the layer hands the planner the flag', () => {
  const vp = SCREENS[1]!;
  for (const dh of [351, FLUID_H]) {
    const held = planLayout(vp as never, [{ id: 'teach', slot: 'words', h: 245 }, { id: 'ladder', slot: 'data', h: dh, hold: true }] as never, 'words', 0, false);
    assert.ok(held.cards.find((c) => c.slot === 'data')!.rect.h + 0.5 >= dh, `a held card of ${dh} px is whole`);
    assert.ok(!held.overflow.includes('ladder'), `a held card of ${dh} px is not called held`);
  }
  const tall = planLayout(vp as never, [{ id: 'teach', slot: 'words', h: 245 }, { id: 'ladder', slot: 'data', h: 600, hold: true }] as never, 'words', 0, false);
  assert.ok(tall.overflow.includes('ladder'), 'a spent-fit card past what the figure may give still reports its overflow so the words page');
  assert.ok(tall.free.h >= (1 - FIG_GIVE) * figFloorOf(vp.h) - 1, `the figure keeps its share: ${tall.free.h} px`);
  const plain = planLayout(vp as never, [{ id: 'teach', slot: 'words', h: 245 }, { id: 'ladder', slot: 'data', h: 351 }] as never, 'words', 0, false);
  assert.ok(plain.free.h >= figFloorOf(vp.h) - 1, 'a card that can still zoom never takes the figure\'s floor');
  assert.match(src('src/ui/cards/CardLayer.tsx'), /hold: !!holdMap\[pagesKey\] \|\| keeps, keeps, flexes, floor: flexFloorMap\[pagesKey\] \}/);
});
