// A varix under the model's floor reads "None" on every surface: the tile, every chart's printed value, the table and the words (owner H2, 14 Dec 2026:
// "whatever is below threshold? what the citation says"). Neither Baveno VIII nor AASLD 2024 defines "no varices" by a size, so the floor is the model's own
// (fact varix.none, the engine's VARIX_NONE_MM); the 5 mm small/large cut-off is Baveno VIII 7.5/7.6 (facts varix.small, varix.large).
// The rule is one function (shared/cuts.ts varixFloorWord), decided by the engine's own grade on the printed number; this file holds each surface to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
// @ts-ignore the pinned engine copy is plain JS
import { VARIX_NONE_MM, VARIX_LARGE_MM, varixGrade } from '../src/engine/hales/portal/grades.js';
import { varixFloorWord, absentWord, VARIX_KEYS } from '../src/shared/cuts.ts';
import { FACTS } from '../src/clinical/facts.ts';
import { flowTimeSeries, lineValue, LINE } from '../src/ui/charts/flowtime/model.ts';
import { flowTimeFrame, flowTimeLabel } from '../src/ui/charts/flowtime/frame.ts';
import { evgraphEntry } from '../src/ui/charts/evgraph/entry.ts';
import { tableModel, type ResolvedRow } from '../src/ui/talk/table-model.ts';
import { MEASURES } from '../src/ui/bigtime/measures.ts';
import { ctxOf } from './charts-helpers.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const texts = (shapes: readonly { k: string }[]) => shapes.filter((s): s is TextShape => s.k === 'text').map((s) => s.s);
/** A printed size under the floor: "2.0 mm", "0.4 mm" (a number under 2.5 and a mm). */
const UNDER = /^(?:[01]\.\d|2\.[0-4]) mm$/;

test('the floor is the engine\'s grade on the printed number, for every varix reading and no other', () => {
  for (let i = 0; i <= 700; i++) {
    const v = i / 100, none = (varixGrade(v) as { label: string }).label === 'None';
    for (const k of VARIX_KEYS) assert.equal(varixFloorWord(k, v), none ? 'None' : null, `${k} ${v}`);
  }
  assert.equal(varixFloorWord('varix', 2.46), null, '2.46 prints 2.5 mm, a small varix, never "None"');
  assert.equal(varixFloorWord('hvpg', 2), null, 'only a varix has a floor');
  assert.equal(absentWord('vx', 2), 'None', 'the histories\' day record (vx) is a varix too');
});

test('the facts carry the engine\'s numbers and say where each comes from', () => {
  assert.equal(FACTS['varix.none'].value, VARIX_NONE_MM);
  assert.equal(FACTS['varix.none'].source.doc, 'house', 'no guideline gives a size for "no varices": the floor is the model\'s definition');
  for (const k of ['varix.small', 'varix.large'] as const) {
    assert.equal(FACTS[k].value, VARIX_LARGE_MM);
    // the 5 mm size is Baveno VII 7.5 and 7.6 (read in full 16 Dec 2026); Baveno VIII 7.5 and 7.6 are about recompensation
    assert.equal(FACTS[k].source.doc, 'Baveno VII');
    assert.match(FACTS[k].source.quote ?? '', /5 mm/);
  }
});

test('a time-lapse chart prints "None", never a size, where its varix line ends under the floor', () => {
  const keys = ['hvpg', 'varix'];
  assert.ok(LINE.varix && LINE.gv);
  // (a varix that regresses from 3.8 mm to 2.0 mm over 60 days, as Cause treated and Gastric varices plot it)
  const trail = Array.from({ length: 61 }, (_, d) => [d, 12 - d / 10, 3.8 - (1.8 * d) / 60]);
  const ser = flowTimeSeries(trail, 'days', keys)!;
  assert.ok(ser);
  for (const [w, d] of [[300, 'phone-portrait'], [430, 'tablet-portrait'], [330, 'desktop']] as const) {
    const said = texts(flowTimeFrame({ ser, clock: 'days', keys }, ser.ax.end, { ...ctxOf('light', w, d), paper: true }).frame.shapes);
    assert.ok(said.includes('3.8 mm'), `${w}: the first value is a size`);
    assert.ok(said.includes('None'), `${w}: the head under the floor reads None`);
    assert.deepEqual(said.filter((t) => UNDER.test(t)), [], `${w}: no size under the floor is printed`);
    // (on screen the values stand without their unit, the unit in the name under the reading)
    const on = texts(flowTimeFrame({ ser, clock: 'days', keys }, ser.ax.end, ctxOf('light', w, d)).frame.shapes);
    assert.ok(on.includes('3.8') && on.includes('None') && !on.includes('2.0'), `${w}: on screen ${on.join(' | ')}`);
  }
  assert.match(flowTimeLabel(ser, keys, 'days'), /varix 3\.8 mm to none$/);
  assert.equal(lineValue('varix', 2, 1, 'mm'), 'None');
  assert.equal(lineValue('hvpg', 2, 1, 'mmHg'), '2.0 mmHg');
});

test('the event graph prints "None" where the fundal varix closes', () => {
  const brto = evgraphEntry.specimens.find((s) => s.id === 'brto-done')!;
  const said = texts(brto.build(ctxOf('light', 400)).shapes);
  assert.ok(said.includes('None'), 'the closed fundal varix reads None');
  assert.deepEqual(said.filter((t) => UNDER.test(t)), []);
});

test('a table cell under the floor is the word, and a word never wears an arrow', () => {
  const big = { pv: 20, whvp: 20, fhvp: 4, ivc: 4, ra: 4, hvpg: 16, ppg: 16, asc: 0, saag: 0, tp: 0, varix: 6 };
  const row = (id: string, f: Record<string, number>, o: object = {}): ResolvedRow => ({ spec: { id, ...o }, i: 1, f, title: id, kicker: 'Levels' });
  for (const vs of [{ vs: 'first' }, {}]) {
    const m = tableModel({ ...vs, cols: ['hvpg', 'varix'], asc: false, of: ['a', 'b'] }, [row('a', big, { ref: true }), row('b', { ...big, hvpg: 9, varix: 2 })]);
    const cell = m.rows[1]!.cells[1]!;
    assert.equal(cell.text, 'None');
    assert.equal(cell.kind, 'floor');
    assert.equal(cell.arrow, 0, '"None ↓↓" put an arrow on a word (review 14 Dec, F3)');
    if ('vs' in vs) assert.match(cell.sr, /^none, (much )?lower$/, 'the direction stays in what a screen reader hears');
  }
});

test('the timeline\'s varix reading prints "None" under the floor', () => {
  const vx = MEASURES.find((m) => m.key === 'vx')!, row = vx.row!;
  assert.equal(vx.words(2), 'None');
  assert.equal(row(2), 'None');
  assert.equal(vx.words(3), '3.0 mm');
});
