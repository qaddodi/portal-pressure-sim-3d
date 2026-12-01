// Owner, 1 Dec 2026 (Fable rec 37): the Ascites and Portal vein clot paths are gallery cards lit from the model's own ascites, TIPS and clot. Node only.
// Held: (1) each state of the model lights the right branch (Baveno VIII 6.3 to 6.11, 9.3); (2) no ascites / no clot lights nothing and says so; (3) a slide's own patient is exactly as it was
// (the model flag is the only way in); (4) the card keeps its size whatever the model holds (every outcome, every width, the phone's map too).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATHS, pathLayout, patientOf, litOf, outcomeOf, readingFor, chipsOf, OUTCOMES, LIVE_PATHS } from '../src/ui/charts/path/model.ts';
import { REGISTRY } from '../src/ui/widgets/catalogue-list.ts';

const M = { model: true };
const fp = (o: Record<string, number | null>) => ({ asc: 0, tipsFlow: null, clot: 0, ...o });
const outOf = (of: string, patient: unknown) => outcomeOf(of, litOf(of, patient));

const asc = (o: Record<string, unknown>, f: Record<string, number | null>) => patientOf('ascites', { model: true, ...o }, fp(f));
test('the ascites path: the model\'s grade, diuretics, fluid balance and TIPS pick the state (Baveno VIII 6.3 starts at recurrent or refractory ascites)', () => {
  const o = (p: object) => outOf('ascites', p);
  assert.equal(o(asc({ grade: 0 }, { asc: 100 })), 'none');
  assert.equal(o(asc({ grade: 1, diur: false }, { asc: 1000 })), 'g1', 'grade 1: no specific treatment');
  assert.equal(o(asc({ grade: 2, diur: false, rate: 100 }, { asc: 3000 })), 'first', 'grade 2, no diuretics: first line, not TIPS');
  assert.equal(o(asc({ grade: 3, diur: false, rate: 100 }, { asc: 9000 })), 'first');
  assert.equal(o(asc({ grade: 3, diur: true, rate: -100 }, { asc: 9000 })), 'resp', 'on diuretics and falling: responding');
  assert.equal(o(asc({ grade: 3, diur: true, rate: 0 }, { asc: 9000 })), 'resp');
  assert.equal(o(asc({ grade: 3, diur: true, rate: 100 }, { asc: 9000 })), 'tips', 'on diuretics and still building: TIPS first (6.3, 6.5)');
  assert.equal(o(asc({ grade: 3, diur: true, rate: 100 }, { asc: 9000, tipsFlow: 1.2 })), 'lt', 'a TIPS in place and still building: TIPS not enough (6.10)');
  for (const k of ['none', 'g1', 'first', 'resp']) assert.deepEqual([...litOf('ascites', asc({ grade: k === 'g1' ? 1 : 3, diur: k === 'resp' }, { asc: k === 'none' ? 0 : 5000 }))].filter((x) => x !== 'root').length <= 1, true);
  const open = asc({ grade: 3, diur: true, rate: 100 }, { asc: 3200 });
  assert.match(chipsOf('ascites', open).join(' '), /Grade 3 ascites, 3\.2 L.*Diuretics on.*No TIPS/);
  assert.match(readingFor('ascites', 'tips', open)!.why, /one diuretic switch and no doses/);
  assert.match(readingFor('ascites', 'lt', open)!.why, /no transplant list/);
  assert.doesNotMatch(readingFor('ascites', 'tips', patientOf('ascites', null, null))!.why, /switch/, 'a slide\'s words are as they were');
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
      for (const [f, x] of [[fp({}), { grade: 0 }], [fp({ asc: 500, clot: 0.1 }), { grade: 1 }], [fp({ asc: 9000, tipsFlow: 2, clot: 0.7 }), { grade: 3, diur: true, rate: 90 }], [fp({ asc: 6000, clot: 1 }), { grade: 3, diur: false }], [fp({ asc: 4000 }), { grade: 2, diur: true, rate: -50 }]] as const) {
        hs.add(pathLayout(id, patientOf(id, { ...M, ...x }, f), W, { phone }).H);
      }
      assert.equal(hs.size, 1, `${id} ${W} ${phone ? 'map' : 'chart'}: ${[...hs].join(', ')}`);
    }
    for (const k of OUTCOMES[id as 'ascites']) for (const p of [patientOf(id, M, fp({ asc: 3000, clot: 0.4 })), PATHS[id as 'ascites'].algo.worst]) assert.ok(readingFor(id, k, p), `${id} ${k}`);
  }
});

test('both are paths of the one Baveno VIII path card in Decide (rec 80d), and the other paths stay on slides', () => {
  const ids = REGISTRY.filter((r) => r.group === 'Decide').map((r) => r.id) as string[];
  assert.ok(ids.includes('path') && !ids.includes('ascites') && !ids.includes('pvtocc'));
  assert.ok((LIVE_PATHS as readonly string[]).includes('ascites') && (LIVE_PATHS as readonly string[]).includes('pvtocc'));
  for (const no of ['bleed', 'gastric', 'secprop', 'pvtdur', 'pvtgrid', 'recomp']) assert.ok(!ids.includes(no) && !(LIVE_PATHS as readonly string[]).includes(no));
});
