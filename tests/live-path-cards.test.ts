// Owner, 1 Dec 2026 (Fable rec 37): the Ascites and Portal vein clot paths are gallery cards lit from the model's own ascites, TIPS and clot. Node only.
// Held: (1) each state of the model lights the right branch (Baveno VIII 6.3 to 6.11, 9.3); (2) no ascites / no clot lights nothing and says so; (3) a slide's own patient is exactly as it was
// (the model flag is the only way in); (4) the card keeps its size whatever the model holds (every outcome, every width, the phone's map too).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATHS, pathLayout, patientOf, litOf, outcomeOf, readingFor, chipsOf, OUTCOMES } from '../src/ui/charts/path/model.ts';
import { REGISTRY } from '../src/ui/widgets/catalogue-list.ts';

const M = { model: true };
const fp = (o: Record<string, number | null>) => ({ asc: 0, tipsFlow: null, clot: 0, ...o });
const outOf = (of: string, patient: unknown) => outcomeOf(of, litOf(of, patient));

test('the ascites path: the model\'s fluid and TIPS pick the branch', () => {
  assert.equal(outOf('ascites', patientOf('ascites', M, fp({ asc: 3200 }))), 'tips', 'ascites, no TIPS: TIPS first (6.3)');
  assert.equal(outOf('ascites', patientOf('ascites', M, fp({ asc: 3200, tipsFlow: 1.2 }))), 'lt', 'a TIPS in place and the ascites still there: TIPS not enough (6.10)');
  assert.equal(outOf('ascites', patientOf('ascites', M, fp({ asc: 100 }))), 'none', 'under the tap\'s 150 mL: no ascites');
  assert.deepEqual([...litOf('ascites', patientOf('ascites', M, fp({})))], ['root', 'none']);
  assert.match(chipsOf('ascites', patientOf('ascites', M, fp({ asc: 3200 }))).join(' '), /Ascites 3\.2 L/);
  assert.match(chipsOf('ascites', patientOf('ascites', M, fp({ asc: 3200, tipsFlow: 1 }))).join(' '), /TIPS in place, ascites persists.*assumed/);
});

test('the clot path: the remnant lumen is what the clot leaves of the diameter (9.3)', () => {
  const o = (clot: number) => outOf('pvtocc', patientOf('pvtocc', M, fp({ clot })));
  assert.equal(o(0), 'none');
  assert.equal(o(0.004), 'none');
  assert.equal(o(0.3), 'min');
  assert.equal(o(0.5), 'min', 'RL 50% is minimal (≥50%)');
  assert.equal(o(0.51), 'par');
  assert.equal(o(0.99), 'par');
  assert.equal(o(1), 'com');
  assert.match(chipsOf('pvtocc', patientOf('pvtocc', M, fp({ clot: 0.3 }))).join(' '), /Remnant lumen 70%/);
});

test('a slide\'s patient is untouched: no model flag, no live patient, no new outcome', () => {
  for (const [of, p] of [['ascites', { tips: false, lt: false }], ['ascites', null], ['pvtocc', { rl: 0 }], ['pvtocc', null]] as const) {
    const pt = patientOf(of, p, fp({ asc: 5000, clot: 0.9, tipsFlow: 1 })) as Record<string, unknown>;
    assert.equal(pt.live, undefined, `${of}`);
    assert.notEqual(outOf(of, pt), 'none');
  }
  assert.equal(outOf('ascites', patientOf('ascites', { tips: false, lt: false }, fp({}))), 'drain');
  assert.equal(outOf('pvtocc', patientOf('pvtocc', { rl: 0 }, fp({}))), 'com');
});

test('the card never changes size: every state of the model, every width, the phone\'s map and the whole chart', () => {
  for (const id of ['ascites', 'pvtocc']) {
    for (const W of [320, 380, 420, 560]) for (const phone of [true, false]) {
      const hs = new Set<number>();
      for (const f of [fp({}), fp({ asc: 500, clot: 0.1 }), fp({ asc: 9000, tipsFlow: 2, clot: 0.7 }), fp({ asc: 99000, clot: 1 })]) {
        hs.add(pathLayout(id, patientOf(id, M, f), W, { phone }).H);
      }
      assert.equal(hs.size, 1, `${id} ${W} ${phone ? 'map' : 'chart'}: ${[...hs].join(', ')}`);
    }
    for (const k of OUTCOMES[id as 'ascites']) for (const p of [patientOf(id, M, fp({ asc: 3000, clot: 0.4 })), PATHS[id as 'ascites'].algo.worst]) assert.ok(readingFor(id, k, p), `${id} ${k}`);
  }
});

test('both are gallery cards in Decide, and the others stay on slides', () => {
  const ids = REGISTRY.filter((r) => r.group === 'Decide').map((r) => r.id);
  assert.ok(ids.includes('ascites') && ids.includes('pvtocc'));
  for (const no of ['bleed', 'gastric', 'secprop', 'pvtdur', 'pvtgrid', 'recomp']) assert.ok(!(ids as string[]).includes(no));
});
