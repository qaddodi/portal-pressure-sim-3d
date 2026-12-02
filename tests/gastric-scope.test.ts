// The retroflexed stomach in Tests › Endoscopy (owner, 2 Dec 2026, from the approved mocks): which varix the view shows and how it is typed are read from what the model HAS, never from a preset's
// flag; the scope opens on the lesion that bleeds, or on the only one there is; the learner's choice holds until the model's state it was made under changes; Glue refuses as the figure's glue play does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gastricReadings, gastricType, glueWhy, siteKey, siteOf, siteShown, GASTRIC_WORDS } from '../src/ui/tests/endo/gastric.ts';
import { GASTRIC_LAYOUT, SARIN_TYPES, LOBES, CAPS } from '../src/ui/tests/endo/gastric-layout.ts';
import { GastricMotion, type GastricIn } from '../src/ui/tests/endo/gastric-motion.ts';
import { gastricUniforms } from '../src/ui/tests/endo/gastric-under.ts';
import { gastricShaderSource, GL_PROGRAMS } from '../src/ui/tests/endo/gastric-shader.ts';
import { bleedShapes } from '../src/ui/tests/endo/bleed.ts';
import { scopeFrame } from '../src/ui/tests/endo/frame.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { parseColour } from '../src/ui/charts/colour.ts';
import { SCOPE_TOKENS } from '../src/ui/tests/copied/scope-tokens.copied.js';
import { procLabel } from '../src/scene/procedures/copied/procedure-names.js';
import { programsOfModule } from '../src/debug/gl-auto.ts';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { computeMetrics } from '../src/engine/hales/portal/metrics.js';

const vx = (o: Record<string, unknown> = {}) => ({ present: false, closed: false, d: 2, w: 1, redWale: false, grade: { label: 'None' }, ...o });
const GV = vx({ present: true, d: 9, w: 0.4, redWale: true, grade: { label: 'Large' } });
const EV = vx({ present: true, d: 6, grade: { label: 'Large' } });
type Vx = ReturnType<typeof vx>;
const frame = (m: { varix?: Vx; gastricVarix?: Vx; bleeding?: unknown }, params: Record<string, unknown> = {}) => ({ metrics: { varix: vx(), gastricVarix: vx(), ...m }, params: { spontaneous: { C5: true }, occluded: {}, ...params } });

test('the Sarin type is what the model has: the fundal varix alone is IGV1, with esophageal varices GOV2, none without a fundal varix; a glued one keeps its type', () => {
  assert.equal(gastricType(frame({ gastricVarix: GV }).metrics), 'IGV1');
  assert.equal(gastricType(frame({ gastricVarix: GV, varix: EV }).metrics), 'GOV2');
  assert.equal(gastricType(frame({ varix: EV }).metrics), null);
  assert.equal(gastricType(frame({ gastricVarix: vx({ closed: true, d: 1.9 }) }).metrics), 'IGV1');
  // the owner's ruling (card, 2 Dec 2026): a clean cardia, never GOV1, which the model cannot tell apart
  assert.deepEqual([...SARIN_TYPES], ['GOV2', 'IGV1']);
});

test('the type is read from the model\'s two varices, not a preset flag: splenic vein thrombosis (no isolatedGV flag) reads IGV1, as in the clinic', () => {
  for (const id of ['svt', 'gastric-varix']) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const e: any = new Engine(); e.loadPreset(id); e.settle();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const m: any = computeMetrics(e);
    assert.equal(gastricType(m), 'IGV1', `${id}: ${m.gastricVarix.d.toFixed(1)} mm fundal, esophageal ${m.varix.present}`);
    assert.equal(siteOf({ metrics: m, params: e.params }), 'gas', `${id}: the scope opens in the stomach`);
  }
});

test('the scope opens on the bleeding varix, else on the only one there is, else the esophagus', () => {
  const bleed = (site: string) => ({ site, rate: 60, total: 100 });
  assert.equal(siteOf(frame({ gastricVarix: GV, varix: EV, bleeding: bleed('GV') })), 'gas');
  assert.equal(siteOf(frame({ gastricVarix: GV, varix: EV, bleeding: bleed('VAR') })), 'eso');
  assert.equal(siteOf(frame({ gastricVarix: GV })), 'gas');
  assert.equal(siteOf(frame({ gastricVarix: GV, varix: EV })), 'eso');
  assert.equal(siteOf(frame({})), 'eso');
});

test('a tap holds while the state it was made under holds: a new patient or a bleed starting gives the choice back to the model', () => {
  const calm = frame({ gastricVarix: GV, varix: EV }), bleeding = frame({ gastricVarix: GV, varix: EV, bleeding: { site: 'GV' } });
  const tap = { site: 'gas' as const, key: siteKey(calm, 'p1') };
  assert.equal(siteShown(calm, 'p1', null), 'eso');
  assert.equal(siteShown(calm, 'p1', tap), 'gas');
  assert.equal(siteShown(calm, 'p2', tap), 'eso', 'another patient');
  assert.equal(siteShown(bleeding, 'p1', { site: 'eso', key: siteKey(calm, 'p1') }), 'gas', 'the fundal varix bleeds: the scope goes to it');
  assert.equal(siteShown(calm, 'p1', { site: 'gas', key: null }), 'gas', 'a card\'s ask takes the state it lands in');
});

test('Glue refuses as the figure\'s glue play does, and says what it does', () => {
  assert.equal(glueWhy(frame({})), GASTRIC_WORDS.noGlue);
  assert.equal(glueWhy(frame({ gastricVarix: GV })), '');
  assert.match(glueWhy(frame({ gastricVarix: vx({ closed: true }) }, { occluded: { C2: true } })), /already closed/);
  assert.equal(procLabel('glue'), 'Glue (cyanoacrylate)');
  const r = gastricReadings(frame({ gastricVarix: GV }))!;
  assert.equal(r.type, 'IGV1'); assert.equal(r.grade, 'Large'); assert.equal(r.diam, '9.0 mm'); assert.equal(r.redOn, true);
  const g = gastricReadings(frame({ gastricVarix: vx({ closed: true, d: 1.9 }) }, { occluded: { C2: true } }))!;
  assert.equal(g.grade, GASTRIC_WORDS.glued); assert.equal(g.redOn, false); assert.equal(g.diam, '—');
});

test('a glued varix keeps the size it had; a new type grows in as the old one sinks; Reduce Motion lands at once', () => {
  const m = new GastricMotion(), at = (inp: GastricIn, from: number, ms: number) => { let busy = true; for (let t = from; t < from + ms; t += 33) busy = m.step(inp, t); return busy; };
  const open: GastricIn = { type: 'IGV1', d: 9, closed: false, glued: false, red: true, bleeding: false, snap: false };
  at(open, 1000, 3000);
  const big = m.state.grow;
  assert.ok(big > 0.9 && m.state.lay.IGV1 === 1 && m.state.red === 1);
  assert.equal(at({ ...open, closed: true, glued: true, d: 1.9 }, 5000, 3000), false);
  assert.equal(m.state.grow, big, 'the cast hardens it, it does not empty');
  assert.equal(m.state.glue, 1); assert.equal(m.state.red, 0);
  m.step({ ...open, type: 'GOV2' }, 9000); m.step({ ...open, type: 'GOV2' }, 9033);
  assert.ok(m.state.lay.GOV2 > 0 && m.state.lay.GOV2 < 1 && m.state.lay.IGV1 < 1, 'eases, never pops');
  m.step({ ...open, type: null, snap: true }, 9066);
  assert.equal(m.state.lay.GOV2, 0); assert.equal(m.state.lay.IGV1, 0);
});

test('the shader\'s lobes and columns: only the shown type stands, each sized by the varix; the tear lies on a lobe', () => {
  assert.ok(LOBES > 10 && CAPS > 10);
  const st = { grow: 1, lay: { GOV2: 0, IGV1: 1 }, red: 0, glue: 0, blood: 0, tear: { x: 0, y: 0 }, cast: { x: 0, y: 0, r: 0 } };
  const u = gastricUniforms(st);
  const w = (a: Float32Array) => Array.from({ length: a.length / 4 }, (_, i) => a[i * 4 + 3]!);
  assert.ok(w(u.lobe).some((x) => x > 0) && w(u.lobe).some((x) => x === 0), 'the IGV1 cluster stands, GOV2\'s lobes are flat');
  assert.ok(Array.from({ length: CAPS }, (_, i) => u.capR[i * 4 + 2]!).every((x) => x === 0), 'IGV1 has no columns');
  const small = gastricUniforms({ ...st, grow: 0 });
  assert.ok(small.lobe[2]! < u.lobe[2]!, 'a small varix: smaller lobes');
  for (const t of SARIN_TYPES) {
    const L = GASTRIC_LAYOUT[t], on = L.clusters.some((c) => c.lobes.some((l) => Math.hypot(l.x - L.tear.x, l.y - L.tear.y) < l.r));
    assert.ok(on, `${t}: the tear is on a lobe`);
  }
});

test('the program is raw GLSL ES 3.00, found by the scan as one (gl-auto raw), with its sizes written in', () => {
  const fs = gastricShaderSource();
  assert.match(fs, /^#version 300 es\n/);
  assert.match(fs, new RegExp(`uLobe\\[${LOBES}\\]`)); assert.match(fs, new RegExp(`uCapA\\[${CAPS}\\]`));
  const [p] = programsOfModule('ui/tests/endo/gastric-shader.ts', { GL_PROGRAMS });
  assert.equal(p!.kind, 'raw'); assert.equal(p!.fragmentGlsl, fs, 'given to WebGL as it stands: no three.js prefix');
});

test('the stomach\'s bleed is the jet, its drops and the tear over the field\'s own blood: no rivulet round a tube, no pool at the bottom of a lumen', () => {
  const base = { cx: 100, cy: 100, R: 90, jx: 70, jy: 105, t: 3, a: 1, rate: 80, fill: 0.6, hr: 90 };
  const eso = bleedShapes(base), gas = bleedShapes({ ...base, wall: false });
  const pool = parseColour((SCOPE_TOKENS as Record<string, string>)['scope-blood-pool']!);
  const pooled = (ss: typeof eso) => ss.filter((s) => s.k === 'path' && (s as { fill?: number[] }).fill?.slice(0, 3).every((c, i) => Math.abs(c - pool[i]!) < 1e-6)).length;
  // (the jet's own ink is the pool's colour too: the pool is the two wedge fills the esophagus has and the stomach has not)
  assert.equal(pooled(eso) - pooled(gas), 2, 'the stomach has no pool drawn over the field');
  assert.ok(gas.length > 4, 'the jet and the tear are drawn');
  const f = scopeFrame({ over: { balloon: 0, jet: 1, pool: 0.5, rate: 80, hr: 90, seconds: 3, tearGrow: 0, tear: GASTRIC_LAYOUT.IGV1.tear } }, 200, paletteOf('light'), 'x');
  assert.equal(f.label, 'x');
  assert.ok(f.shapes.some((s) => s.k === 'circle' && Math.abs((s as { cx: number }).cx - (100 + GASTRIC_LAYOUT.IGV1.tear.x * 96)) < 1), 'the tear is drawn where the layout puts it');
});
