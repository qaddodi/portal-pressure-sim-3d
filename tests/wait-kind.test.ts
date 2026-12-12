// The snapshot's still check gives each kind of wait its own patience (readiness.ts WAIT_CAPS: data 15 s, a camera 4 s, motion 3 s). The kind is read from the reason's
// own table (settle-why.ts WHY), never from its wording: the chart reason said "working out" where the pattern looked for "working this out", so a chart's data was
// waited for as motion and the picture was refused at 3 s (12 Dec review).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WHY, whyKind } from '../src/ui/debug/audit/settle-why.ts';
import { waitKind, WAIT_CAPS } from '../src/debug/snapshot/readiness.ts';

test('a chart still working out the patient is data, waited for to the data cap', () => {
  assert.equal(waitKind(WHY.chart), 'data');
  assert.ok(WAIT_CAPS[waitKind(WHY.chart)] >= 10000);
});

test('every reason the page gives for data or a camera keeps its kind', () => {
  for (const k of Object.keys(WHY) as (keyof typeof WHY)[]) {
    const kind = waitKind(WHY[k]);
    assert.equal(kind, k === 'camera' ? 'camera' : 'data', `${k}: "${WHY[k]}" read as ${kind}`);
  }
  assert.equal(waitKind(`${WHY.press} (the Carvedilol chip)`), 'data');
  assert.equal(waitKind('the Circuit change is moving'), 'camera');
  assert.equal(waitKind(`${WHY.chart}; moving: card`), 'data');
});

test('motion and readings that changed are not data', () => {
  for (const why of ['moving: card-glide', 'a reading on a card changed', 'a card is leaving', 'fade is running on div.dk-card']) {
    assert.equal(whyKind(why), '');
    assert.equal(waitKind(why), 'other');
  }
});

test("a kit's own reason still reads by its words", () => {
  assert.equal(waitKind('the Tests card is not up yet'), 'data');
  assert.equal(waitKind('the chart has not opened yet'), 'data');
});

test("the reasons that fail a picture as not the slide's own state are made from the same words", async () => {
  const { STATE_WHY } = await import('../src/ui/debug/audit/settle-why.ts');
  for (const k of ['press', 'figure', 'beat', 'menu'] as const) assert.ok(STATE_WHY.test(WHY[k]), k);
  for (const k of ['chart', 'cue', 'camera', 'noCard'] as const) assert.ok(!STATE_WHY.test(WHY[k]), k);
});
