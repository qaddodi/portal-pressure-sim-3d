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
import { studyPaperLayout } from '../src/ui/charts/study/paper.ts';
import { saagLayout, saagWords, SAAG_PORTAL, TP_HIGH, SAAG_MAX, TP_MAX } from '../src/ui/charts/saag/model.ts';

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


test('a paper prints as a table too: its numbers sit beside their words, none set large', () => {
  const s = { authors: 'Feu', year: 1995, journal: 'Lancet', who: '69 patients', counted: 'rebleeding', found: 'fewer rebled', limit: 'a cohort', where: 'Barcelona, Spain.',
    result: { what: 'Rebled within the study', numbers: [{ value: '2 of 25', label: 'HVPG fell 20% or more' }, { value: '23 of 44', label: 'it did not' }] } };
  const L = studyPaperLayout(s, W, F, measure);
  assert.ok(L.texts.every((x) => !/hero/.test(x.look)) && L.rects.every((r) => r.h <= 1), 'no large number, no bar');
  assert.ok(L.texts.some((x) => x.t === '2 of 25' && x.anchor === 'end') && L.texts.some((x) => x.t === 'Barcelona, Spain.'), 'the numbers and the place are in the table');
});

test('the SAAG plane\'s labels stand clear of its two cut-off lines, and its caption names the plane alone', () => {
  const pts = [{ name: 'Cirrhosis', saag: 2.2, tp: 1.1 }, { name: 'Right heart failure', short: 'Heart failure', saag: 1.4, tp: 4.3 }, { name: 'Budd–Chiari syndrome', short: 'Budd–Chiari', saag: 1.5, tp: 4.2 },
    { name: 'Peritoneal carcinomatosis', saag: 0.6, tp: 4.1, modeled: false }].map((p) => ({ own: false, modeled: true, ...p }));
  const L = saagLayout(W, F, measure, pts);
  const { L: x0, T, pw, ph } = L.plot, xc = x0 + (TP_HIGH / TP_MAX) * pw, yc = T + (1 - SAAG_PORTAL / SAAG_MAX) * ph;
  for (const t of L.texts.filter((q) => pts.some((p) => q.t === p.name || q.t === p.short || p.name.includes(q.t)) && q.look === 'saag.pl')) {
    const w = measure(t.t, 12, 600), left = t.anchor === 'end' ? t.x - w : t.x, right = left + w;
    assert.ok(!(left < xc && right > xc && t.y > T && t.y < T + ph), `"${t.t}" is not struck by the protein cut-off line`);
    assert.ok(!(t.y - 12 < yc && t.y + 4 > yc && right > x0 && left < x0 + pw), `"${t.t}" does not sit on the SAAG cut-off line`);
  }
  assert.ok(saagWords(pts).startsWith('SAAG against ascitic fluid protein, g/dL: '), 'the title ends at its colon');
});
