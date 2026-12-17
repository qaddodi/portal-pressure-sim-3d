import { test } from 'node:test';
import assert from 'node:assert/strict';
import { artWidth, ART_MIN_W, isChartPanel, flexesArt } from '../src/ui/cards/art-flex.ts';

// Ascites 8 on an iPhone (440 x 736): the two walls stood past the card; then the card zoomed its words (0.76 to 0.89). A chart panel never does (17 Dec): the drawings take the width the room leaves.
test('the drawings give back exactly what the card is over its room, never under their least width', () => {
  // two drawings 0.46 as tall as wide, 354 px at full width: 163 px each; the panel 100 px over its room takes 108.7 px off each width
  assert.equal(artWidth(800, 800, 2, 0.46, 354), 354);
  assert.equal(artWidth(700, 800, 2, 0.46, 354), 354);
  const w = artWidth(900, 800, 2, 0.46, 354);
  assert.ok(Math.abs(354 - w - 100 / (2 * 0.46)) < 1e-9 && w > ART_MIN_W);
  // a card too far over keeps the least width: the split table's cut takes the rest
  assert.equal(artWidth(1100, 800, 2, 0.46, 354), ART_MIN_W);
  // a box narrower than the least is never drawn wider than itself
  assert.equal(artWidth(1100, 800, 2, 0.46, 150), 150);
  // nothing known: the full width
  assert.equal(artWidth(900, 0, 2, 0.46, 354), 354);
});

test('only chart visuals never zoom their words; walls alone takes the drawing width', () => {
  for (const v of ['plane', 'ladders', 'allpatients', 'walls', 'ranked']) assert.ok(isChartPanel(v), v);
  for (const v of ['table', 'outline', 'check', undefined]) assert.ok(!isChartPanel(v), String(v));
  assert.ok(flexesArt('walls') && !flexesArt('ranked') && !flexesArt('ladders'));
});
