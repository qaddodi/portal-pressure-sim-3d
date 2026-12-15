// A procedure step's monitor prints in a panel of its figure group (handout.ts, figures/proc-steps.ts). Laid out at the width of a column chart it printed its words at 4 pt there, and the
// first step's monitor printed the screen's waiting line (HVPG Fig. 10, review item 15, 14 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEP_CHART_W, MONITOR_WAITS, stepChartW } from '../src/ui/deck/figures/step-monitor.ts';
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

test('a wider panel lays its monitor out wider, so the plot fills the panel and the words stay at the page size (ten-years Fig 22)', () => {
  const pt = (panelMm: number): number => CARD_WORDS_PX * PX_MM * (panelMm / (stepChartW(panelMm) * PX_MM)) * PT_PER_MM;
  for (const mm of [50, 70, 90, 120]) assert.ok(pt(mm) >= FLOOR_PT && pt(mm) <= 7.2, `${mm} mm: ${pt(mm).toFixed(2)} pt`);
  assert.equal(stepChartW(40), STEP_CHART_W, 'a small panel keeps the floor width');
  assert.ok(stepChartW(90) > 1.6 * stepChartW(50), 'the frame grows with the panel');
});

test('the notes lay every step monitor out at the width of the least panel a group prints at, so its words are at the floor or larger in any panel (stepChartW is wired)', async () => {
  const { stepW } = await import('../src/ui/deck/figures/step-monitor.ts');
  const { PANEL_MIN_SHARE, sheetBox } = await import('../src/ui/deck/notes-pages.ts');
  const { roomOf } = await import('../src/ui/deck/notes-wrap.ts');
  const least = PANEL_MIN_SHARE * Math.min(roomOf(sheetBox('letter', true)).w, roomOf(sheetBox('letter', false)).w);
  const pt = (panelMm: number): number => CARD_WORDS_PX * PX_MM * (panelMm / (stepW() * PX_MM)) * PT_PER_MM;
  assert.equal(stepW(), stepChartW(least));
  assert.ok(pt(least) >= FLOOR_PT, `${pt(least).toFixed(2)} pt in a ${least.toFixed(0)} mm panel`);
  assert.ok(stepW() >= STEP_CHART_W, 'never narrower than the old fixed frame (the iOS sheet\'s safe margins, 15 Dec 2026, make its least panel the floor itself)');
});
