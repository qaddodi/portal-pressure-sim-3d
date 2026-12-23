// new-feature: docs/approved/take-home.md
// The closing quick check: enlarged on a wide screen, with a code that opens the talk and its notes on the audience's phones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { takeLink } from '../src/ui/deck/take/take-link.ts';
import { codePath } from '../src/ui/deck/remote/remote-code.ts';
import { checkSize, CHECK_BIG, TAKE_W, centredBox, panelVisual, planLayout } from '../src/ui/layout/plan.ts';
import { wordsClasses } from '../src/ui/cards/frame-props.ts';
import type { Viewport } from '../src/ui/layout/device.ts';

const vp = (w: number, h: number): Viewport => ({ w, h, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
const WIDE = [vp(1440, 800), vp(1280, 650), vp(1728, 1000), vp(1194, 834), vp(2560, 1440)];
const NARROW = [vp(402, 874), vp(440, 956), vp(874, 402), vp(834, 1194)];

test('the code opens this copy of the app at the talk’s take-home page, and nothing of the screen it was shown on', async () => {
  const url = takeLink('ascites', 'https://example.test/app/preview/?script=ascites&slide=35#s=abc');
  assert.equal(url, 'https://example.test/app/preview/?take=ascites');
  assert.ok((await codePath(url)).n > 20);
});

test('on a computer or an iPad on its side the check stands enlarged, inside the screen; a phone or an upright iPad is as before', () => {
  for (const v of WIDE) {
    const s = checkSize(v, true)!;
    assert.ok(s.k > 1.2 && s.k <= CHECK_BIG, `${v.w}x${v.h} stands ${s.k} times`);
    assert.ok(s.w < v.w, `${v.w}x${v.h}: ${s.w} px fits across`);
    assert.ok(s.w > checkSize(v, false)!.w + TAKE_W, `${v.w}x${v.h}: the code has a column of its own`);
    assert.equal(centredBox(v, 'panel', 'check-take').w, s.w);
  }
  for (const v of NARROW) assert.equal(checkSize(v, true), null, `${v.w}x${v.h}`);
});

test('the planned card is centred on the screen with the code’s width in it', () => {
  const need = { id: 'check' as const, slot: 'words' as const, visual: 'take', h: 600 };
  assert.equal(panelVisual(need), 'check-take');
  const card = planLayout(vp(1440, 800), [need]).cards[0]!.rect;
  assert.equal(card.w, checkSize(vp(1440, 800), true)!.w);
  assert.ok(Math.abs(card.x - (1440 - card.w) / 2) <= 1 && card.y >= 0 && card.y + card.h <= 800, JSON.stringify(card));
});

test('the card wears its enlargement and its code column from what it was let in with', () => {
  const vars: Record<string, string> = { '--pz-big': '1.32' };
  assert.equal(wordsClasses('check', { visual: 'take', vars }, true), 'pz-big pz-take tabbed');
  assert.equal(wordsClasses('check', { visual: undefined, vars: undefined }, true), 'tabbed');
});
