// Owner's pick 4 (UI critique, 5 Dec 2026: "Yes, 40 ms steps"): numbers that change in one moment roll in the order the change travels along the circuit, gut to heart, one rail
// stagger per station from the site of the change. These pin the rule for every card and slide that rolls a reading (src/ui/cards/roll-next.ts, read by Roll on tiles and lines).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { causalDelays, numberIn, ROLL_STEP_MS, ROLL_MAX_STEPS, STATION } from '../src/ui/cards/roll-next.ts';
import { STAGGER } from '../src/ui/cards/rail.ts';

test('the step is the rail stagger, 40 ms', () => {
  assert.equal(ROLL_STEP_MS, STAGGER);
  assert.equal(ROLL_STEP_MS, 40);
});

test('a sinusoidal change rolls the sinusoid and the wedge first, the portal side one step later, the gut after', () => {
  const d = causalDelays([
    { k: 'smv', from: 8, to: 14 },
    { k: 'pv', from: 8, to: 16 },
    { k: 'whvp', from: 6, to: 16 },
    { k: 'hvpg', from: 4, to: 12 },
  ]);
  assert.deepEqual(d, [2 * STAGGER, STAGGER, 0, 0]);
});

test('the site is the reading that moved most for its size, wherever it stands in the list', () => {
  const d = causalDelays([{ k: 'ra', from: 4, to: 4.2 }, { k: 'pv', from: 10, to: 20 }, { k: 'ivc', from: 5, to: 5.1 }]);
  assert.equal(d[1], 0);
  assert.equal(d[2], 3 * STAGGER);
  assert.equal(d[0], ROLL_MAX_STEPS * STAGGER, 'the far end waits no more than the cap');
});

test('a reading off the circuit, or a batch with no reading on it, starts at once', () => {
  assert.deepEqual(causalDelays([{ k: 'meld', from: 10, to: 14 }, { k: 'pv', from: 8, to: 12 }]), [0, 0]);
  assert.deepEqual(causalDelays([{ k: null, from: 1, to: 2 }, { k: 'meld', from: 1, to: 3 }]), [0, 0]);
  assert.deepEqual(causalDelays([{ k: 'pv', from: NaN, to: NaN }, { k: 'ra', from: NaN, to: NaN }]), [0, 0]);
});

test('no delay exceeds the cap, and every station lies gut to heart', () => {
  const keys = Object.keys(STATION);
  for (const site of keys) {
    const d = causalDelays(keys.map((k) => ({ k, from: 10, to: k === site ? 20 : 10.01 })));
    for (const x of d) assert.ok(x >= 0 && x <= ROLL_MAX_STEPS * STAGGER && x % STAGGER === 0);
    assert.equal(d[keys.indexOf(site)], 0);
  }
  assert.ok(STATION.smv! < STATION.pv! && STATION.pv! < STATION.sin! && STATION.sin! < STATION.hv! && STATION.hv! < STATION.ivc! && STATION.ivc! < STATION.ra!);
});

test('numberIn reads the first number of a reading, in either minus sign', () => {
  assert.equal(numberIn('16.4'), 16.4);
  assert.equal(numberIn('−2.1'), -2.1);
  assert.equal(numberIn('114/68'), 114);
  assert.ok(Number.isNaN(numberIn('—')));
});
