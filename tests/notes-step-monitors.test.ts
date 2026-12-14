// A procedure step's monitor prints in a panel of its figure group (handout.ts, figures/proc-steps.ts). Laid out at the width of a column chart it printed its words at 4 pt there, and the
// first step's monitor printed the screen's waiting line (HVPG Fig. 10, review item 15, 14 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEP_CHART_W, MONITOR_WAITS } from '../src/ui/deck/figures/step-monitor.ts';
const PRINT_CHART_W = 420;
import { colsOf, GAP_SHARE } from '../src/ui/deck/figures/group.ts';

const PX_MM = 25.4 / 96, PT_PER_MM = 72 / 25.4, CARD_WORDS_PX = 12, FLOOR_PT = 6.5, PANEL_MIN_MM = 50;

test('a step monitor is laid out narrow enough that the card\'s words print at the floor in the smallest panel a group gives it', () => {
  const pt = (w: number, panelMm: number): number => CARD_WORDS_PX * PX_MM * (panelMm / (w * PX_MM)) * PT_PER_MM;
  assert.ok(pt(STEP_CHART_W, PANEL_MIN_MM) >= FLOOR_PT, `${pt(STEP_CHART_W, PANEL_MIN_MM).toFixed(2)} pt`);
  assert.ok(pt(PRINT_CHART_W, PANEL_MIN_MM) < FLOOR_PT, 'at a column chart\'s width it would not');
  // (a group of four steps is two panels across: a panel is under half the group's width)
  assert.equal(colsOf(4), 2);
  assert.ok(1 / 2 - GAP_SHARE < 0.5);
});

test('the words a monitor shows before its tracing starts are known, so a step that shows them prints no monitor', () => {
  for (const w of ['The tracing starts once the needle is in the portal vein.', 'The tracing starts once the tip is in the hepatic vein.', 'Waiting for the hepatic vein.']) {
    assert.ok(MONITOR_WAITS.includes(w), w);
  }
});
