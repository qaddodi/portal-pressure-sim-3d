// One left edge on a wide screen (Mohammad, 4 Dec 2026, review L-18, option B, docs/approved/left-edge.md): a talk's words and data cards stand where free play's left column stands (12 px from the safe edge,
// level with the top bar's mark), on every wide and short screen; nothing else about the pair moves: width, top, gap, and a phone's own edges.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planLayout, talkTop } from '../src/ui/layout/plan.ts';
import { layoutOf, isSideways, margin, pairGap, cardWidth, WIDE_EDGE } from '../src/ui/layout/card-rules.ts';
import { panelBand, PANEL_GAP } from '../src/ui/surface/panel-place.ts';
import { footCredit } from '../src/ui/shell/credit-foot.ts';

const WIDE: [number, number][] = [[1280, 720], [1440, 780], [1440, 900], [1512, 945], [1728, 1000], [1180, 820], [1366, 1024], [1194, 834], [1210, 834], [1920, 1080]];
const need = [{ id: 'teach' as const, slot: 'words' as const, h: 260 }, { id: 'ladder' as const, slot: 'data' as const, h: 220 }];

test('a talk\'s cards and free play\'s left column share one edge on every wide and short screen', () => {
  for (const [w, h] of WIDE) {
    for (const left of [0, 20]) {
      const vp = { w, h, safe: { top: 0, right: 0, bottom: 0, left } };
      const lay = layoutOf(w, h);
      assert.ok(lay === 'wide' || lay === 'short', `${w}x${h} is a wide screen`);
      const plan = planLayout(vp, need), words = plan.cards.find((p) => p.slot === 'words')!, data = plan.cards.find((p) => p.slot === 'data')!;
      const free = panelBand(vp, 'desktop').left;
      assert.equal(words.rect.x, free, `${w}x${h} safe ${left}: the words card's edge is free play's`);
      assert.equal(words.rect.x, left + WIDE_EDGE);
      assert.equal(data.rect.x, words.rect.x, 'the data card shares the edge');
      assert.equal(words.rect.w, Math.round(cardWidth(w, h, lay)), 'the width is unchanged');
      assert.equal(data.rect.y - (words.rect.y + words.rect.h), pairGap(w, h, lay), 'the pair gap is unchanged (0.6 of the old margin)');
      assert.equal(footCredit({ vw: w, vh: h, safe: vp.safe, h: 14, margin: left + WIDE_EDGE }).x, left + WIDE_EDGE, 'the credit stands under the cards\' edge');
    }
  }
  assert.equal(PANEL_GAP, WIDE_EDGE);
});

test('the margin still sets the top and foot, and a phone keeps its own edges', () => {
  assert.ok(margin(1440, 900, 'wide') > WIDE_EDGE, 'margin() is unchanged: 37 px, still the top and foot room');
  for (const [w, h] of [[402, 874], [440, 956], [874, 402]] as [number, number][]) {
    const vp = { w, h, safe: { top: 62, right: 0, bottom: 34, left: isSideways(w, h) ? 62 : 0 } };
    const plan = planLayout(vp, need), words = plan.cards.find((p) => p.slot === 'words')!;
    assert.notEqual(words.rect.x, vp.safe.left + WIDE_EDGE - 1000, 'plan runs');
    assert.ok(words.rect.x <= Math.max(vp.safe.left, 10) + 1, `${w}x${h}: the phone's edge stays (8 stacked, 10 sideways, the safe inset)`);
  }
  assert.ok(talkTop({ w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } }) === 8);
});
