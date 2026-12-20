// The 3D app's card rules are the original, per device: iPhone, iPhone on its side, iPad both ways, Mac (and the sizes between).
// tests/fixtures/card-rules-baseline.json is what the original modules and its stylesheet's own formulas give (scripts/gen-parity-the original.mjs, Node only);
// src/ui/layout/card-rules.ts must give the same numbers on every size. A rule that differs here is a rule the owner would see differ on a device.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  layoutOf, isSideways, sideColW, isShortSide, pzh, bodyB, margin, padding, cardWidth, cardScale, scaleAt, bandK, FIG_MIN, figFloorOf, phonePlan, SHUF, shufCol, shufMaxH, shufTop,
  titleFloorK, SHORT_H, SIDEWAYS_MAX_H, GRIP, WIDE, TITLE_RATIO, WALLET_STEPS,
} from '../src/ui/layout/card-rules.ts';

const fx = JSON.parse(readFileSync(new URL('./fixtures/card-rules-baseline.json', import.meta.url), 'utf8'));
const near = (a: number, b: number, what: string, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${what}: 3D ${a} vs the original ${b}`);

test('the constants are the original ones', () => {
  assert.equal(SHORT_H, fx.constants.SHORT_H);
  assert.equal(SIDEWAYS_MAX_H, fx.constants.SIDEWAYS_MAX_H);
  assert.equal(GRIP, fx.constants.GRIP);
  assert.deepEqual(WIDE, fx.constants.WIDE);
  assert.equal(TITLE_RATIO, fx.constants.TITLE_RATIO);
  const s = fx.constants.SHUF;
  assert.deepEqual({ strip: SHUF.strip, gapTight: SHUF.gapTight, colsUsual: SHUF.colsUsual, edge: SHUF.edge, gap: SHUF.gap }, { strip: s.strip, gapTight: s.gapTight, colsUsual: s.colsUsual, edge: s.edge, gap: s.gap });
  assert.equal(SHUF.cols.length, s.cols.length);
});

for (const z of fx.sizes) {
  test(`${z.id} ${z.w}×${z.h}: layout, type, geometry and wallet equal the original`, () => {
    assert.equal(layoutOf(z.w, z.h), z.layout, 'layout');
    assert.equal(isSideways(z.w, z.h), z.sideways, 'sideways');
    assert.equal(isShortSide(z.w, z.h), z.shortSide, 'short side');
    near(pzh(z.w, z.h), z.pzh, 'pzh');
    near(bodyB(z.w, z.h), z.b, 'the card body --pz-b');

    // floating cards: margin, padding and width are the stylesheet's (a stacked screen takes its own rules, tested by the stack's geometry below)
    if (z.layout === 'wide' || z.layout === 'short') {
      near(margin(z.w, z.h, z.layout), z.geometry.cm, 'margin --pz-cm');
      near(padding(z.w, z.h, z.layout), z.geometry.cp, 'padding --pz-cp');
      // an iPhone on its side leaves the original one wide card: two side columns (docs/approved/landscape-phone.md, Mohammad 23 Nov)
      if (!z.sideways) near(cardWidth(z.w, z.h, z.layout), z.geometry.cw, 'width --pz-cw');
      else near(cardWidth(z.w, z.h, z.layout), sideColW(z.w), 'a sideways card is a side column');
    } else {
      assert.equal(margin(z.w, z.h, z.layout), 8, 'a stacked card is 8 px from the edge');
      near(cardWidth(z.w, z.h, z.layout), z.layout === 'tab' ? z.w * 0.7 : z.w - 16, 'a stacked card is the screen less 8 px each side (an upright iPad: 70 %)');
    }

    for (const [key, want] of Object.entries(z.roles) as [string, Record<string, number>][]) {
      const [part, kind] = key.split(':');
      const got = scaleAt({ vw: z.w, vh: z.h, layout: z.layout, part: part as 'text', card: kind === 'card' });
      for (const [role, v] of Object.entries(want)) near((got as unknown as Record<string, number>)[role], v, `type ${key}.${role}`, 1e-9);
    }

    assert.equal(FIG_MIN(z.h), z.figMin, 'the figure keeps this share of a phone');
    assert.equal(figFloorOf(z.h), z.figFloor, 'and gives way to this');
    for (let r = 0; r < 3; r++) near(shufMaxH(z.h, r), z.maxH[r], `wallet room ${r}`);
    for (let i = 0; i < z.shufCols.length; i++) if (!z.sideways) near(shufCol(i, z.w), z.shufCols[i], `wallet column ${i}`);
    for (const t of z.shufTop) near(shufTop(z.h, t.h), t.top, `wallet top for a card ${t.h} tall`);
  });
}

test('the phone stack plans the same as the original over every height and card size', () => {
  assert.ok(fx.phonePlans.length > 100);
  for (const { in: i, out } of fx.phonePlans) assert.deepEqual(phonePlan(i), out, JSON.stringify(i));
});

test('a title keeps its floor over its words as the original does', () => {
  for (const t of fx.titleFloor) near(titleFloorK(t.title, t.body), t.k, `title ${t.title} over body ${t.body}`);
});

test('the wallet tries its columns in the original order: three usual widths in each of two rooms, then every width in the last room', () => {
  assert.deepEqual(WALLET_STEPS.map((s) => `${s.room}.${s.col}`), ['0.0', '0.1', '0.2', '1.0', '1.1', '1.2', '2.0', '2.1', '2.2', '2.3', '2.4', '2.5', '2.6']);
});

test('the app departs from the original step only inside the 800 to 900 band, and only by a blend of the two sizes (docs/approved/type-smooth.md)', () => {
  for (const h of [801, 820, 860, 861, 880, 899]) {
    const k = bandK(1440, h), lay = layoutOf(1440, h);
    const s = scaleAt({ vw: 1440, vh: h, layout: 'short', part: 'data' }), w = scaleAt({ vw: 1440, vh: h, layout: 'wide', part: 'data' }), got = cardScale({ vw: 1440, vh: h, layout: lay, part: 'data' });
    for (const r of ['cap', 'lab', 'body', 'val', 'big'] as const) near(got[r], s[r] + (w[r] - s[r]) * k, `${h} ${r}`, 1e-9);
  }
});
