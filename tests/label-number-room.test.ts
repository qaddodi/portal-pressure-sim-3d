// The room a station's number is laid out in holds every text its formatter writes (UI review 4 Dec, B-09: the flow lens reserved "0.0" and a slow vein wrote "< 0.1" or "−< 0.1",
// which ran out of its box), for every lens, in Inter's own widths.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WIDEST, fmtChange, fmtFlow, reservedNumber, type ReadingLens } from '../src/scene/labels/readings.ts';
import { interWidth } from '../src/scene/labels/inter-width.ts';

const fmt1 = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
const SAMPLES: Record<ReadingLens, string[]> = {
  pressure: [-2.4, 0, 4.9, 18.8, 74.9].map(fmt1), drop: [0, 2.1, 14.3].map(fmt1), heat: [0, 6, 19.4].map(fmt1), delta: [-12.3, -0.04, 0, 7.9, 24.6].map(fmtChange),
  flow: [0, 0.001, 0.04, -0.04, 0.4, 1.2, -1.2, 5.6].map(fmtFlow), velocity: ['0', '9', '112'], oxygen: ['55', '97', '100'],
};

test('every number a lens writes fits the room the layout reserves for it', () => {
  for (const lens of Object.keys(SAMPLES) as ReadingLens[]) {
    for (const t of SAMPLES[lens]) {
      const room = interWidth(reservedNumber(lens, t), 12, 600, true), w = interWidth(t, 12, 600, true);
      assert.ok(w <= room + 0.5, `${lens} "${t}" ${w.toFixed(1)} px in a room of ${room.toFixed(1)} px ("${reservedNumber(lens, t)}")`);
    }
  }
  assert.equal(reservedNumber('flow', '1.2'), WIDEST.flow, 'a number within the widest keeps the one box');
});

test('the key and the labels are measured in the tabular digits they are drawn in (B-16: a "1" counted 0.41 em, drawn as wide as a "0")', () => {
  assert.equal(interWidth('11', 12, 400, true), interWidth('00', 12, 400, true));
  assert.ok(interWidth('11', 12, 400, true) > interWidth('11', 12));
});
