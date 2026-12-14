// Owner's ruling H4 (14 Dec 2026, "Mark it indeterminate"): the LSM rule-in (≥25 kPa) is for a BMI under 30 (Baveno VIII 1.16b), so a case at a BMI of 30 or more whose LSM alone puts it
// in the CSPH zone of the stiffness plane is indeterminate, on the chart and in its words (Stiffness case 4, BMI 36, printed as CSPH). The rule-out zone and every other plane are unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANES, planeOf, planeReading, planeWords, withPatient, zoneOf } from '../src/ui/charts/plane/model.ts';
import { factValue } from '../src/clinical/facts.ts';
import { copiedDecks } from './helpers-deck-chain.ts';

const csph = PLANES.csph!;

test('on the stiffness plane a BMI of 30 or more turns the LSM rule-in into indeterminate, and nothing else', () => {
  const at = (lsm: number, plt: number, bmi?: number) => zoneOf(csph, { lsm, plt, ...(bmi == null ? {} : { bmi }) })?.t;
  assert.equal(at(32.9, 100), 'CSPH');
  assert.equal(at(32.9, 100, 36), 'Indeterminate');
  assert.equal(at(32.9, 100, factValue('lsm.rulein.bmi') - 1), 'CSPH', 'under 30 the rule-in holds');
  assert.equal(at(12, 200, 36), 'No CSPH', 'the rule-out holds at any BMI');
  assert.equal(at(18, 120, 36), 'Indeterminate');
  const hp = planeOf('hvpg-ppg')!;
  assert.equal(zoneOf(hp, { hvpg: 14, ppg: 15, bmi: 36 })?.t, zoneOf(hp, { hvpg: 14, ppg: 15 })?.t, 'a plane without the stiffness rules ignores the BMI');
});

test('the reading under the plot and the chart\'s spoken words say indeterminate and why', () => {
  const fp = withPatient({ lsm: 32.9, plt: 100 }, { bmi: 36 });
  assert.match(planeReading(csph, fp), /· Indeterminate, BMI 36$/);
  assert.doesNotMatch(planeWords(csph, [], fp), /\bCSPH\b(?! rules)/);
  assert.match(planeReading(csph, { lsm: 32.9, plt: 100 }), /· CSPH$/);
});

test('every stiffness-plane case whose words give a BMI of 30 or more carries it to its card, and a card\'s BMI is the words\'', async () => {
  const bad: string[] = [];
  for (const d of await copiedDecks()) for (const s of d.slides as Record<string, any>[]) { // eslint-disable-line @typescript-eslint/no-explicit-any
    const pl = s.tool?.kind === 'plane' ? planeOf(s.tool.plane ?? 'csph') : null;
    if (!pl || pl.x.key !== 'lsm' || pl.y.key !== 'plt') continue;
    const said = /\bBMI of (\d+)/.exec(`${s.vignette ?? ''} ${s.line ?? ''}`)?.[1];
    const card = s.tool.patient?.bmi;
    const need = said != null && Number(said) >= factValue('lsm.rulein.bmi');
    if ((need || card != null) && (said ? Number(said) : undefined) !== card) bad.push(`${d.id}/${s.id}: words say BMI ${said ?? 'none'}, card has ${card ?? 'none'}`);
  }
  assert.deepEqual(bad, []);
});
