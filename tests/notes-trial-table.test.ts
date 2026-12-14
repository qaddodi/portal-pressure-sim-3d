// A trial prints in the notes as a textbook table: rows of words and numbers, no giant shares, no bars, no line about a slide's patient (his round-2 critic, 14 Dec:
// "86% 61%", progress bars and "This patient would qualify" printed app-style). Every trial of the record is laid out at the print width.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRIALS } from '../src/ui/charts/trial/trials.generated.ts';
import { trialPaperLayout } from '../src/ui/charts/trial/paper.ts';
import { trialFrame } from '../src/ui/charts/trial/frame.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { chartType } from '../src/ui/charts/type.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { paperPalette } from '../src/ui/charts/paper-ink.ts';
import type { ChartCtx } from '../src/ui/charts/Chart.tsx';

const F = 12, W = 420;

test('every trial is a table on paper: only the table looks, every word inside the width, the shares stay numbers', () => {
  for (const t of Object.values(TRIALS)) {
    const L = trialPaperLayout(t, W, F, measure);
    assert.ok(L.H > 0 && L.paths.length === 0, `${t.id}: a table has rows and no strokes but its rules`);
    assert.ok(L.texts.every((x) => !/pct|big/.test(x.look)), `${t.id}: no giant number`);
    assert.ok(L.rects.every((r) => r.h <= 1), `${t.id}: no bar, only rules`);
    assert.ok(!L.texts.some((x) => /qualify/.test(x.t)), `${t.id}: nothing about a slide's patient`);
    for (const a of t.arms) assert.ok(L.texts.some((x) => x.t.startsWith(`${a.rate}%`)), `${t.id}: ${a.label} share is in the table`);
    for (const x of L.texts) assert.ok(x.x >= 0 && x.x <= W, `${t.id}: "${x.t}" starts inside the table`);
  }
});

test('the card on paper is the table; on screen it keeps its bars', () => {
  const t = TRIALS.predesci!;
  const base: ChartCtx = { w: W, pal: paperPalette(paletteOf('light')), type: chartType('desktop'), look: 'light', still: true };
  assert.ok(trialFrame(t, null, { ...base, paper: true }).shapes.every((s) => s.k !== 'rect' || s.h <= 1));
  assert.ok(trialFrame(t, null, base).shapes.some((s) => s.k === 'rect' && s.h > 1));
});
