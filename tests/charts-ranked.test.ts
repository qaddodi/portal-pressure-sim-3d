// The ranked chart (visual: 'ranked'): the treatments' before and after, lowest dot first, as the numbers on the screen print them. The rule it pins is general: a row is a ring and a dot
// from the slide's own points, whichever deck, look or width draws it; no word is under the floor, none leaves its box, every colour reads on the card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankedRows, rankedMax, changeText, rankedWords } from '../src/ui/charts/ranked/model.ts';
import { rankedFrame } from '../src/ui/charts/ranked/frame.ts';
import { CHARTS } from '../src/ui/charts/registry.ts';
import { TREATMENT } from '../src/decks/rw/copied/treatment.ts';
import { VISUALS } from '../src/decks/author.ts';
import { CHART_VISUALS } from '../src/decks/charts.ts';
import { ctxOf, eachLook, judge } from './charts-helpers.ts';

const pt = (name: string, from: number | null, to: number | null) => ({ name, f: { ppg: to }, from: from === null ? null : { ppg: from } }) as never;
const POINTS = [pt('Prop.', 17.83, 15.46), pt('Shunt', 17.83, 8.2), pt('Carv.', 17.83, 14.3), pt('No ring', null, 9)];

test('the rows are those with a ring and a dot, the lowest dot first, and the change is the difference of the printed numbers', () => {
  const rows = rankedRows(POINTS);
  assert.deepEqual(rows.map((r) => r.name), ['Shunt', 'Carv.', 'Prop.']);
  const shunt = rows[0]!;
  assert.equal(shunt.from, 17.8);
  assert.equal(shunt.to, 8.2);
  assert.equal(shunt.d, -9.6);
  assert.equal(shunt.pct, -54);
  assert.equal(rows[2]!.d, -2.3);   // 15.5 less 17.8, as the screen prints them, never the unrounded difference
  assert.equal(changeText(shunt), '−9.6 mmHg (−54%)');
  assert.equal(changeText({ name: 'x', from: 10, to: 10, d: 0, pct: 0 }), '0.0 mmHg (0%)');
  assert.match(rankedWords(rows), /Shunt 17\.8 to 8\.2 mmHg/);
});

test('the scale starts at zero and tops out at the next 5 over the highest reading', () => {
  assert.equal(rankedMax(rankedRows(POINTS)), 20);
  assert.equal(rankedMax([]), 5);
  assert.equal(rankedMax(rankedRows([pt('a', 20, 12)])), 20);
  assert.equal(rankedMax(rankedRows([pt('a', 20.1, 12)])), 25);
});

test('the frame passes the chart checks in every look, on a phone and a wide card', () => {
  const rows = rankedRows(POINTS);
  for (const W of [300, 360, 560, 900]) eachLook((look) => {
    const f = rankedFrame(rows, ctxOf(look, W));
    judge(f, look);
    assert.ok(f.h > 0 && f.shapes.length > 0);
    // one dot and one ring for each row
    assert.equal(f.shapes.filter((s) => s.k === 'circle').length, rows.length * 2);
  });
  judge(rankedFrame([], ctxOf('dark', 330)), 'dark');
});

test('the treatments deck has the ranked slide: its rows are every treatment, each from the baseline, and the visual is a registered chart', () => {
  const s = TREATMENT.slides.find((x) => x.id === 'ranked') as { visual?: string; of?: { id: string; from?: string }[] };
  assert.equal(s?.visual, 'ranked');
  assert.deepEqual(s?.of?.map((r) => r.id), ['prop', 'carv', 'terli', 'oct', 'vs']);
  assert.ok(s?.of?.every((r) => r.from === 'target'));
  assert.ok(VISUALS.has('ranked'));
  assert.ok((CHART_VISUALS as readonly string[]).includes('ranked'));
  assert.equal(CHARTS.find((c) => c.kind === 'ranked')?.status, 'done');
});

test('every "Compared" step slide shows one treatment from the baseline on the same axes, and a drug that fades or is fitted carries its caution', () => {
  const steps = TREATMENT.slides.filter((x) => x.id.startsWith('step-')) as { id: string; visual?: string; caveat?: string; of?: { id: string; from?: string }[]; plane?: { x?: unknown; y?: unknown } }[];
  assert.deepEqual(steps.map((x) => x.id), ['step-prop', 'step-carv', 'step-terli', 'step-oct', 'step-vs']);
  for (const x of steps) {
    assert.equal(x.visual, 'plane');
    // (the slide's own treatment is the first row, in full ink; Treatment 16, 9 Dec, his "do all 5": carvedilol's step carries propranolol beside it as a faint dot, so "furthest left" can be seen)
    const own = x.of!.filter((r) => !(r as { faint?: boolean }).faint);
    assert.equal(own.length, 1);
    assert.equal(own[0], x.of![0]);
    assert.equal(x.of![0]!.from, 'target');
    assert.deepEqual(x.of!.filter((r) => (r as { faint?: boolean }).faint).map((r) => r.id), x.id === 'step-carv' ? ['prop'] : [], `${x.id}: a faint comparison only where the slide compares`);
    assert.deepEqual(x.plane?.x, (steps[0]!.plane as { x: unknown }).x);
  }
  for (const id of ['step-terli', 'step-oct']) assert.ok(steps.find((x) => x.id === id)?.caveat, `${id} has a caution`);
});
