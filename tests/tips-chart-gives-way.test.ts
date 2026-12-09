// The IR pane's TIPS chart on a short sheet (9 Dec 2026, build 9369d93e capture, his pick "Chart gives way to 150 px"): on a 440 x 736 phone the sheet cannot hold the stent, its numbers and
// a 190 px chart, so the last bracket row ("PSG 11.4") was cut by the pane's scroll edge. The chart now takes what is left under the stent, never under 150 px, and keeps its own height wherever it fits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fitPlace } from '../src/ui/tests/pane-need.ts';
import { HEAD_H } from '../src/ui/tests/place.ts';
import { AROUND } from '../src/ui/tests/pane-need.ts';
import { tipsChartH, TIPS_ABOVE, TIPS_CHART_MIN } from '../src/ui/tests/ir/tips-figure.ts';
import { figLayout } from '../src/ui/tests/ir/copied/figure-parts.copied.js';
import { useCase, CASE_OFF } from '../src/ui/case/store.ts';

const lay = (w: number) => figLayout(w - 32, { labels: true, chart: true }) as { heroH: number; chH: number };

test('a short sheet shortens the chart to what is left, never under its floor; a tall one keeps it whole', () => {
  useCase.setState({ ...CASE_OFF, phase: 'stop' });
  const seen: Record<string, number> = {};
  for (const [w, h, b] of [[440, 736, 0], [402, 780, 0], [402, 874, 34], [440, 956, 34]] as const) {
    const vp = { w, h, safe: { top: 20, right: 0, bottom: b, left: 0 } };
    const { place } = fitPlace(vp as never, 'phone-portrait', { sheetSize: 0 }, 'hvpg', 'liver');
    const room = Math.floor(place.rect.h - HEAD_H - AROUND.pad), L = lay(w);
    const ch = tipsChartH(L.chH, L.heroH, room);
    seen[`${w}x${h}`] = ch;
    assert.ok(ch >= TIPS_CHART_MIN && ch <= L.chH, `${w}x${h}: ${ch}`);
    // (what stands above plus the chart fits the room, or the chart is at its floor)
    assert.ok(TIPS_ABOVE + L.heroH + 6 + ch <= room || ch === TIPS_CHART_MIN, `${w}x${h}: fits or at floor`);
  }
  assert.ok(seen['440x736']! < 190, `the short screen's chart gives way (${seen['440x736']})`);
  assert.equal(seen['402x874'], 190, 'an iPhone 18 Pro keeps the whole chart');
  assert.equal(seen['440x956'], 190, 'an iPhone 18 Pro Max keeps the whole chart');
});

test('no room asked: the chart keeps its own height', () => {
  assert.equal(tipsChartH(190, 80, undefined), 190);
  assert.equal(tipsChartH(190, 80, 100), TIPS_CHART_MIN);
});
