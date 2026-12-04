// From readings asks for the two albumins, not the SAAG, and makes the SAAG from them the way it makes HVPG from WHVP and FHVP (Mohammad, 4 Dec:
// "instead of asking for SAAG ask for Ascitic albumin and Serum albumin and make it calculate it just like HVPG"). The made SAAG is the one value the
// search, the review and "Open as patient" read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, ALBUMINS, saagOf, readingsOf, madeText } from '../src/ui/readings/copied/from-readings.copied.js';
import { createInverseRemote } from '../src/ui/readings/copied/inverse-remote.copied.js';
import { READINGS } from '../src/engine/hales/portal/inverse.js';

test('the fluid step asks for serum and ascitic albumin, above the SAAG they make', () => {
  const keys = STEPS.find((s) => s.id === 'fluid')!.keys;
  assert.ok(keys.includes('salb') && keys.includes('aalb'));
  assert.ok(keys.indexOf('salb') < keys.indexOf('saag') && keys.indexOf('aalb') < keys.indexOf('saag'), 'the albumins come before the SAAG, as WHVP and FHVP before HVPG');
  for (const k of ['salb', 'aalb'] as const) assert.equal(ALBUMINS[k].unit, READINGS.saag.unit, 'the albumins are in the SAAG\'s unit (g/dL)');
});

test('SAAG = serum − ascitic albumin, to the hundredth, only when both are numbers in range', () => {
  assert.equal(saagOf({ salb: '3.4', aalb: '1.2' }), 2.2);
  assert.equal(saagOf({ salb: '3,15', aalb: '2.1' }), 1.05, 'a comma is a decimal point; 1.05 stays under 1.1');
  assert.equal(madeText(1.05), '1.05');
  assert.equal(madeText(2.2), '2.2');
  assert.equal(saagOf({ salb: '3.4' }), null);
  assert.equal(saagOf({ salb: '3.4', aalb: 'x' }), null);
  assert.equal(saagOf({ salb: '30', aalb: '1' }), null, 'a serum albumin outside its range makes nothing');
});

test('the search reads the made SAAG and never the albumins; a typed SAAG is used only without both albumins', () => {
  assert.deepEqual(readingsOf({ whvp: '20', salb: '3.4', aalb: '1.2' }), { whvp: 20, saag: 2.2 });
  assert.deepEqual(readingsOf({ saag: '0.8', salb: '3.4', aalb: '1.2' }), { saag: 2.2 });
  assert.deepEqual(readingsOf({ saag: '0.8', salb: '3.4' }), { saag: 0.8 });
  const remote = createInverseRemote(null);
  const res = remote.peek(readingsOf({ whvp: '20', fhvp: '6', salb: '3.4', aalb: '1.2' }));
  assert.equal(res.readings.saag, 2.2, 'the search holds the made SAAG');
  assert.ok(!('salb' in res.readings) && !('aalb' in res.readings));
  const flip = remote.peek(readingsOf({ whvp: '20', fhvp: '6', salb: '1.2', aalb: '3.4' }));
  assert.ok(!('saag' in flip.readings) && flip.dropped.some((d: { key: string }) => d.key === 'saag'), 'albumins the wrong way round are left out, and said');
});

