// (11 Dec 2026: the serum albumin moved to the first step, "What do you already know for sure?", and is held as given; the SAAG is made from it and the ascitic albumin.)
// From readings asks for the two albumins, not the SAAG, and makes the SAAG from them the way it makes HVPG from WHVP and FHVP (Mohammad, 4 Dec:
// "instead of asking for SAAG ask for Ascitic albumin and Serum albumin and make it calculate it just like HVPG"). The made SAAG is the one value the
// search, the review and "Open as patient" read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, ALBUMINS, FACT_ROWS, saagOf, readingsOf, madeText } from '../src/ui/readings/copied/from-readings.copied.js';
import { createInverseRemote } from '../src/ui/readings/copied/inverse-remote.copied.js';
import { READINGS } from '../src/engine/hales/portal/inverse.js';

test('the fluid step asks for the ascitic albumin above the SAAG; the serum albumin is a fact on the first step, asked once', () => {
  const keys = STEPS.find((s) => s.id === 'fluid')!.keys;
  assert.ok(keys.includes('aalb') && keys.indexOf('aalb') < keys.indexOf('saag'), 'the ascitic albumin comes before the SAAG, as WHVP and FHVP before HVPG');
  assert.ok(STEPS[0]!.keys.includes('alb'));
  assert.equal(STEPS.flatMap((s) => s.keys).filter((k) => k === 'alb' || k === 'salb').length, 1, 'no later step asks for the serum albumin again');
  assert.equal(ALBUMINS.aalb.unit, READINGS.saag.unit, 'the albumins are in the SAAG\'s unit (g/dL)');
  assert.equal(FACT_ROWS.alb.unit, READINGS.saag.unit);
});

test('SAAG = serum − ascitic albumin, to the hundredth, only when both are numbers in range', () => {
  assert.equal(saagOf({ alb: '3.4', aalb: '1.2' }), 2.2);
  assert.equal(saagOf({ alb: '3,15', aalb: '2.1' }), 1.05, 'a comma is a decimal point; 1.05 stays under 1.1');
  assert.equal(madeText(1.05), '1.05');
  assert.equal(madeText(2.2), '2.2');
  assert.equal(saagOf({ alb: '3.4' }), null);
  assert.equal(saagOf({ alb: '3.4', aalb: 'x' }), null);
  assert.equal(saagOf({ alb: '30', aalb: '1' }), null, 'a serum albumin outside its range makes nothing');
});

test('the search reads the made SAAG and never the albumins; a typed SAAG is used only without both albumins', () => {
  assert.deepEqual(readingsOf({ whvp: '20', alb: '3.4', aalb: '1.2' }), { whvp: 20, alb: 3.4, saag: 2.2 });
  assert.deepEqual(readingsOf({ saag: '0.8', alb: '3.4', aalb: '1.2' }), { alb: 3.4, saag: 2.2 });
  assert.deepEqual(readingsOf({ saag: '0.8', alb: '3.4' }), { alb: 3.4, saag: 0.8 });
  const remote = createInverseRemote(null);
  const res = remote.peek(readingsOf({ whvp: '20', fhvp: '6', alb: '3.4', aalb: '1.2' }));
  assert.equal(res.readings.saag, 2.2, 'the search holds the made SAAG');
  assert.ok(!('alb' in res.readings) && !('aalb' in res.readings), 'the albumins are not readings: the serum albumin is a fact, held as given');
  const flip = remote.peek(readingsOf({ whvp: '20', fhvp: '6', alb: '1.8', aalb: '3.4' }));
  assert.ok(!('saag' in flip.readings) && flip.dropped.some((d: { key: string }) => d.key === 'saag'), 'albumins the wrong way round are left out, and said');
});

