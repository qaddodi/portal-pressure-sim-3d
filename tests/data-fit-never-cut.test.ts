// A data card is never left cut off when its zoom can hold it (Recompensation 7 on an iPhone: the criteria and the Child-Pugh rows, capture 2c00c0ce; 8d43bb520 fixed it on 24 Nov,
// b269f1f6e brought the 12 px floor back on 16 Dec and reopened it). The rule, for every screen the planner knows and every height a data card can measure:
//   the fit zooms the card to its room (never past 1); where its room needs less than half the card, half is the last resort; the size of the card's smallest lettering never holds it
//   past its room. This is the model; what the real text measures needs a look on a device (nothing in node knows a deck's data card height, so the heights are swept).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataFitOf } from '../src/ui/cards/pair-ladder.ts';
import { planLayout } from '../src/ui/layout/plan.ts';

const SCREENS = [
  { n: 'iPhone', w: 390, h: 844, safe: { top: 47, bottom: 34, left: 0, right: 0 } },
  { n: 'iPhone 393', w: 393, h: 852, safe: { top: 59, bottom: 34, left: 0, right: 0 } },
  { n: 'iPhone 440 x 736', w: 440, h: 736, safe: { top: 0, bottom: 0, left: 0, right: 0 } },
  { n: 'iPhone SE', w: 375, h: 667, safe: { top: 20, bottom: 0, left: 0, right: 0 } },
  { n: 'iPad up', w: 820, h: 1180, safe: { top: 24, bottom: 20, left: 0, right: 0 } },
  { n: 'iPad side', w: 1180, h: 820, safe: { top: 24, bottom: 20, left: 0, right: 0 } },
  { n: 'Mac', w: 1440, h: 900, safe: { top: 0, bottom: 0, left: 0, right: 0 } },
  { n: 'Mac small', w: 1280, h: 720, safe: { top: 0, bottom: 0, left: 0, right: 0 } },
];
const LETTERING = [8, 11, 12, 12.5, 13, 14, 16, 20, 28];   // the card's smallest lettering at a zoom of 1: above 12 px is what the 16 Dec floor held it by

test('the fit takes a card to its room whenever half can hold it, whatever its smallest lettering (Recompensation 7)', () => {
  for (let h = 40; h <= 1400; h += 7) for (const cap of [120, 200, 354, 383, 437, 520, 700]) for (const minPx of LETTERING) {
    const k = dataFitOf(h, cap, minPx);
    const at = `h ${h}, room ${cap}, lettering ${minPx}`;
    assert.ok(k <= 1 && k >= 0.5, `a zoom between half and 1: ${at}, ${k}`);
    if (h * 0.5 <= cap) assert.ok(h * k <= cap, `the card stands past its room though half would hold it (rows cut off): ${at}, ${k}`);
    else assert.equal(k, 0.5, `past what half can hold, half is the last resort: ${at}`);
  }
});

test('the card\'s lettering size never changes its fit (no floor of its own above half)', () => {
  for (let h = 40; h <= 1400; h += 11) for (const cap of [200, 354, 437, 700]) {
    const same = dataFitOf(h, cap, 12);
    for (const minPx of LETTERING) assert.equal(dataFitOf(h, cap, minPx), same, `h ${h}, room ${cap}, lettering ${minPx}`);
  }
});

test('on every screen the plan\'s room for a data card holds it at its fit, for every height half can hold', () => {
  for (const vp of SCREENS) for (const dh of [80, 146, 213, 318, 400, 563, 600, 800, 1000]) for (const wh of [150, 249, 330, 520]) {
    const needs = [{ id: 'teach', slot: 'words', h: wh }, { id: 'ladder', slot: 'data', h: dh }] as never;
    const p = planLayout(vp as never, needs, 'words', 0, false);
    const room = p.maxH.data;
    if (!(room > 0) || p.sideways) continue;   // (a phone on its side bleeds the instrument off the foot by design)
    for (const minPx of LETTERING) {
      const k = dataFitOf(dh, room, minPx);
      const at = `${vp.n}: data ${dh}, words ${wh}, room ${room}, lettering ${minPx}`;
      if (dh * 0.5 <= room) assert.ok(dh * k <= room + 0.5, `a data card cut off by its own fit: ${at}, zoom ${k}`);
    }
  }
});
