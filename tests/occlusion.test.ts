// What closes a vessel is said and drawn one way (glue/embolization audit, 2 Dec 2026): procedure-names.js is the one table, and every surface that asks "how was this closed?" reads it.
// This pins the general rule, not one slide: every route that sets params.occluded has a row, the names of a procedure are one string wherever they appear, the scope draws a glue cast only for glue,
// "Obliterated" is for a varix that was treated, and the TIPS's coil is the EUS coil's wire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { computeMetrics } from '../src/engine/hales/portal/metrics.js';
import { PRESETS, defaultParams, deepMerge } from '../src/engine/hales/portal/scenario.js';
import { ENDO, PLUGS, PROCS } from '../src/scene/procedures/copied/proc-anim.js';
import { PROCEDURES } from '../src/scene/procedures/copied/procedure-names.js';
import { OCCLUSIONS, isOcclusionProcedureKey, occlusionOf, treatedVarix, varixGlued } from '../src/scene/procedures/copied/procedure-names.js';
import { activeInterventions } from '../src/ui/action/changes.ts';
import { cardFor } from '../src/ui/action/cards.ts';
import { gastricReadings, GASTRIC_WORDS } from '../src/ui/tests/endo/gastric.ts';
import { GastricMotion, type GastricIn } from '../src/ui/tests/endo/gastric-motion.ts';
import { coilLine, coilVessel } from '../src/scene/devices/glue-cast.ts';
import { geo3 } from '../src/scene/procedures/route-placed.ts';
import { UNITS_PER_SCENE as U } from '../src/scene/frame2d.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

test('every procedure that closes a vessel has a row, and the row names it as the procedures table does', () => {
  const seen = new Set<string>();
  for (const [kind, spec] of Object.entries({ ...PROCS, ...ENDO, ...PLUGS }) as [string, Any][]) {
    const after = spec.apply?.({ occluded: {}, tips: {}, spontaneous: {} });
    for (const id of Object.keys(after?.occluded ?? {})) {
      seen.add(id);
      assert.ok(occlusionOf(id), `${kind} closes ${id}, which has no row in procedure-names.js`);
    }
  }
  assert.deepEqual([...seen].sort(), ['C1a', 'C2', 'C5', 'C6'], 'the routes the app plays close C1a, C2, C5 and C6');
  for (const r of OCCLUSIONS) {
    assert.ok((PROCEDURES as Any)[r.procedure], `${r.vessel}: procedure ${r.procedure} is in procedure-names.js`);
    assert.ok(r.change, `${r.vessel} has the Treat list's words`);
  }
});

test('one procedure, one name: the plays carry the table\'s words, and the Treat list says a closure as its row does', () => {
  const P = PROCEDURES as Record<string, { label: string }>;
  assert.equal(ENDO.eusglue.label, P.eusglue!.label); assert.equal(ENDO.eusglue.name, P.eusglue!.label);
  assert.equal(PLUGS.brtoC6.label, P.shuntEmbolization!.label);
  assert.equal(PLUGS.tipscoil.label, P.tipsCoils!.label);
  for (const r of OCCLUSIONS) {
    const list = activeInterventions({ ...defaultParams(), occluded: { [r.vessel]: true }, ...(r.how ? { occludedBy: { [r.vessel]: r.how } } : {}) } as Any);
    const ch = list.find((c) => c.key === `occ:${r.vessel}`);
    assert.equal(ch?.label, r.change, `${r.vessel}: the Treat list's change`);
    assert.ok(isOcclusionProcedureKey(`occ:${r.vessel}`), `${r.vessel}: the story counts it as a procedure`);
  }
  assert.equal(isOcclusionProcedureKey('occ:C9'), false, 'a plug on a vessel with no procedure of its own is not one');
});

test('treated and glued are read from what was done, never from the engine\'s closed flag', () => {
  assert.equal(treatedVarix({ occluded: {} }, 'GV'), null);
  assert.equal(treatedVarix({ occluded: { C2: true } }, 'GV')?.material, 'cyanoacrylate');
  assert.equal(treatedVarix({ occluded: { C5: true } }, 'GV')?.material, 'sclerosant');
  assert.equal(treatedVarix({ occluded: { C2: true, C5: true } }, 'GV')?.material, 'sclerosant', 'glue, then BRTO: the BRTO closes the chain');
  assert.equal(treatedVarix({ occluded: { C1a: true } }, 'VAR')?.material, 'coil');
  assert.equal(treatedVarix({ occluded: { C1a: true } }, 'GV'), null);
  assert.equal(varixGlued({ occluded: { C2: true } }), true);
  assert.equal(varixGlued({ occluded: { C2: true, C5: true } }), true, 'the cast stays after the BRTO');
  assert.equal(varixGlued({ occluded: { C5: true } }), false);
});

test('an isolated fundal varix\'s esophageal varices were never treated: their card prints the bed\'s pressure, not "Obliterated"', () => {
  const e = new Engine() as Any, base = (PRESETS as Any[]).find((p) => p.id === 'gastric-varix');
  e.loadPreset('gastric-varix', { preset: base });
  const m = computeMetrics(e) as Any;
  assert.equal(m.varix.closed, true, 'the engine reads them closed (no feeder yet): the quirk this test is about');
  assert.equal(treatedVarix(e.params, 'VAR'), null);
  const val = (id: string, p: Any) => cardFor({ type: 'organ', id } as Any)!.value({ f: { ...e.frame?.(), metrics: computeMetrics(e), P: e.P, Q: e.Q, params: p } as Any, p, ref: null } as Any);
  const v = val('varices', e.params) as { v: string };
  assert.notEqual(v.v, 'Obliterated');
  e.setParams({ ...e.params, occluded: { ...e.params.occluded, C1a: true } }); e.settle();
  assert.equal((val('varices', e.params) as { v: string }).v, 'Obliterated', 'coils in the coronary vein did treat them');
});

test('the scope draws a glue cast and says "Glued" only for glue; a varix closed by BRTO is obliterated, no cast, and collapses as the model\'s does', () => {
  const closed = { present: false, closed: true, d: 1.9, w: 1, redWale: false, grade: { label: 'None' } };
  const fr = (occluded: Record<string, boolean>) => ({ metrics: { varix: { ...closed, closed: false }, gastricVarix: closed }, params: { spontaneous: { C5: true }, occluded } });
  assert.equal(gastricReadings(fr({ C2: true }))!.grade, GASTRIC_WORDS.glued);
  assert.equal(gastricReadings(fr({ C5: true }))!.grade, GASTRIC_WORDS.obliterated);
  assert.equal(gastricReadings(fr({ C5: true }))!.glued, false);
  assert.match(gastricReadings(fr({ C5: true }))!.label, /obliterated/);
  assert.match(gastricReadings(fr({ C2: true }))!.label, /glued/);
  const run = (glued: boolean) => {
    const m = new GastricMotion(), open: GastricIn = { type: 'IGV1', d: 9, closed: false, glued: false, red: true, bleeding: false, snap: false };
    let t = 1000; for (; t < 4000; t += 33) m.step(open, t);
    const big = m.state.grow;
    for (t = 5000; t < 9000; t += 33) m.step({ ...open, closed: true, glued, d: 1.9 }, t);
    return { big, m };
  };
  const g = run(true), b = run(false);
  assert.equal(g.m.state.glue, 1); assert.equal(g.m.state.grow, g.big, 'a cast holds the size');
  assert.equal(b.m.state.glue, 0, 'no glue, no cast');
  assert.ok(b.m.state.grow < b.big, 'closed by BRTO it follows the model down');
});

test('the TIPS\'s coil and the EUS coil are one wire: layCoil on the vein\'s drawn course, not a routine of the catheter\'s own', () => {
  const id = 'LGV_CONF', cur = geo3()[id]!.cur, rad = NETWORK_BY_ID.get(id)!.radius * U;
  const line = coilLine(1, coilVessel(cur, 0.83, rad, -1));
  assert.ok(line.length > 8, 'a coil is drawn in the coronary vein');
  // the wire stays inside the vein: every sample within a lumen of the vein's course
  for (const q of line) { let best = Infinity; for (const p of cur) best = Math.min(best, Math.hypot(p[0]! - q[0], p[1]! - q[1])); assert.ok(best <= rad + 1e-6, `the coil leaves the vein by ${(best - rad).toFixed(2)}`); }
  assert.equal(coilLine(0, coilVessel(cur, 0.83, rad, -1)).length, 0, 'none before it is pushed out');
});

test('the glue is gray in every look and on every surface (the EUS cast, the scope glue, the scope\'s own view); the sclerosant stays a warm white, so the two never read alike', async () => {
  const { DEVICE_TOKENS } = await import('../src/scene/procedures/copied/device-tokens.copied.ts');
  const { SCLEROSANT } = await import('../src/scene/devices/device-object.ts');
  const { SCOPE_TOKENS } = await import('../src/ui/tests/copied/scope-tokens.copied.js') as { SCOPE_TOKENS?: Record<string, string> };
  const rgb = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const spread = (c: number[]): number => Math.max(...c) - Math.min(...c);
  for (const look of ['light', 'soft', 'dark', 'navy', 'black'] as const) {
    const c = rgb(DEVICE_TOKENS[look].glue);
    assert.ok(spread(c) <= 24, `glue is gray in ${look}: ${DEVICE_TOKENS[look].glue}`);
    assert.ok(c.every((x) => x >= 150), `and light enough to read on the vessel in ${look}`);
    assert.notEqual(SCLEROSANT[look], DEVICE_TOKENS[look].glue);
  }
  if (SCOPE_TOKENS?.['gastric-glue']) assert.ok(spread((SCOPE_TOKENS['gastric-glue'].match(/\d+/g) ?? []).map(Number)) <= 24);
});

test('glue stops a bleeding fundal varix as it goes in (like a band), in the pinned engine; BRTO does not stop it at once, and the history says "controlled by glue"', async () => {
  const make = (): Engine => { const e = new Engine(); const p = PRESETS.find((x) => x.id === 'gastric-varix')!; e.setParams(deepMerge(e.params, p.apply(e.params))); e.settle(); e.rupture('GV', 0.6); for (let i = 0; i < 10; i++) e.step(0.1); return e; };
  const glued = make();
  assert.ok(glued.bleed?.active);
  glued.setParams(deepMerge(glued.params, { occluded: { C2: true } }));
  assert.equal(glued.bleed?.active, false);
  const brto = make();
  brto.setParams(deepMerge(brto.params, { occluded: { C5: true } }));
  assert.ok(brto.bleed?.active);
  const { COURSES } = await import('../src/ui/histories/courses.ts');
  assert.equal(COURSES.some((c) => c.steps.some((s) => 'stopsBleed' in s)), false, 'no history scripts a hemostasis the model does not make');
});

test('the gastrorenal shunt is closed three ways (BRTO, PARTO, CARTO): one vessel, one engine switch, and the patient records which; no record reads as BRTO', async () => {
  const C5 = OCCLUSIONS.filter((r) => r.vessel === 'C5');
  assert.deepEqual(C5.map((r) => r.how), ['brto', 'parto', 'carto']);
  assert.equal(occlusionOf('C5')?.how, 'brto', 'a patient who loads closed with no record reads as BRTO');
  assert.equal(occlusionOf('C5', 'parto')?.material, 'plug and gelatin sponge', 'PARTO: plug and gelatin sponge, no sclerosant (Cho 2025)');
  assert.equal(occlusionOf('C5', 'carto')?.material, 'coil and sclerosant');
  assert.equal(occlusionOf('C5', 'nonsense')?.how, 'brto');
  for (const how of ['parto', 'carto']) assert.equal(treatedVarix({ occluded: { C5: true }, occludedBy: { C5: how } }, 'GV')?.vessel, 'C5', `${how} treats the fundal varix as BRTO does`);
  assert.equal(PROCEDURES.parto.label, 'PARTO'); assert.equal(PROCEDURES.carto.label, 'CARTO');
  // (the engine closes the same chain whichever way: C5 closed closes C2 with it, and a recorded way changes no number)
  const a = new Engine(), b = new Engine();
  const set = (e: Engine, by: object): void => { e.setParams(deepMerge(e.params, { ...PRESETS.find((x) => x.id === 'gastric-varix')!.apply(e.params), occluded: { C5: true }, ...by })); e.settle(); };
  set(a, {}); set(b, { occludedBy: { C5: 'carto' } });
  assert.deepEqual(computeMetrics(a), computeMetrics(b));
});
