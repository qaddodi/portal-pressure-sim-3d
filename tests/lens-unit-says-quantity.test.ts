// Mohammad, 13 Dec (HVPG 13, "Say mmHg drop on every label"): under the Pressure drop, Congestion and Change lenses a label's number is not the vessel's pressure ("PV 10.9" beside the card's
// "PV 21"), so it names its quantity whether the lens key shows or not. Only a plain pressure (and the other lenses' own units) stands bare under a key that names its unit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LENS_UNIT, changeUnit, keyStates, labelUnit, unitSays, namesQuantity } from '../src/scene/labels/unit-rule.ts';

test('a drop, congestion or change reading says its quantity under every key, on a slide or selected', () => {
  for (const key of ['drop', 'heat', 'delta', 'pressure', null]) for (const [unit, name] of [[LENS_UNIT.drop, 'drop'], [LENS_UNIT.heat, 'heat'], [LENS_UNIT.delta, 'delta'], [changeUnit(true), 'vs before'], [changeUnit(false), 'vs healthy']] as const) {
    assert.equal(keyStates(key, unit), false, `${name} under the ${key} key`);
    assert.equal(labelUnit({ selected: false, presenting: true, key, unit }), unit, `${name} on a slide under the ${key} key`);
    assert.equal(labelUnit({ selected: true, presenting: false, key, unit }), unit, `${name} selected under the ${key} key`);
    assert.equal(unitSays({ presenting: true, key, lens: key }, unit), true, `${name} in the lobule and sinusoid under the ${key} key`);
  }
});

test('a plain pressure stays bare under a key that counts in mmHg, and says it where none does', () => {
  assert.equal(labelUnit({ selected: false, presenting: true, key: 'pressure', unit: 'mmHg' }), '');
  assert.equal(labelUnit({ selected: false, presenting: true, key: 'drop', unit: 'mmHg' }), '');
  assert.equal(labelUnit({ selected: false, presenting: true, key: 'flow', unit: 'mmHg' }), 'mmHg');
  assert.equal(labelUnit({ selected: false, presenting: true, key: 'flow', unit: 'L/min' }), '');
});

test('namesQuantity: the units that say which quantity the number is, and no plain unit', () => {
  for (const u of [LENS_UNIT.drop, LENS_UNIT.heat, LENS_UNIT.delta, changeUnit(true), changeUnit(false)]) assert.equal(namesQuantity(u), true, u);
  for (const u of ['mmHg', 'L/min', 'cm/s', '% O₂', '']) assert.equal(namesQuantity(u), false, u);
});
