import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import type { EngineFrame } from '../src/engine/hales/host/protocol.d.ts';
import { rateText, abView, riseTxt, RATE_ARROW, albuminText, albuminTip, albuminLine } from '../src/ui/tests/abdomen/model.ts';

async function frameFor(preset: string): Promise<{ frame: EngineFrame & { params: unknown } }> {
  const out: Array<{ type: string } & Record<string, unknown>> = [];
  const core = createCore((m: never) => out.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: preset, reqId: 1 });
  core.dispose();
  const frames = out.filter((m) => m.type === 'frame');
  const loaded = out.find((m) => m.type === 'presetLoaded') as unknown as { params: unknown };
  return { frame: { ...(frames[frames.length - 1] as unknown as EngineFrame), params: loaded.params } };
}

test('a decompensated patient has ascites to tap: the litres, its grade, SAAG as serum − fluid albumin, the pressure band', async () => {
  const { frame } = await frameFor('cirr-decomp');
  const v = abView(frame.metrics, frame.params, 300)!;
  assert.ok(v.tapped && v.fluid, 'there is fluid');
  assert.equal(v.grade, 'Ascites'); assert.ok(!/Grade/.test(v.grade + v.gradeTip), 'a gauge gives the volume, never a clinical grade');
  assert.match(v.trend, /mL a day · (steady|building up|resolving)$/);
  const [saag, prot, alb] = [v.saag, v.protein, v.albumin];
  assert.ok(+saag >= 1.1, `SAAG ${saag} g/dL is portal`);
  assert.ok(+prot < 3 && +alb < 2);
  assert.match(v.tipSaag!, /^SAAG \d\.\d − \d\.\d = \d\.\d g\/dL\. SAAG ≥1\.1 g\/dL indicates portal hypertension\.$/);
  assert.equal(v.rate, '300 mL/day'); assert.equal(v.rateDir, 'up');
  assert.ok(v.fill > 0.15 && v.fill <= 0.85, `the belly fills to ${v.fill}`);
});

test('a healthy patient has no fluid: dashes in the tiles, the empty belly, the Drain button off', async () => {
  const { frame } = await frameFor('healthy');
  const v = abView(frame.metrics, frame.params, null)!;
  assert.equal(v.tapped, false); assert.equal(v.fill, 0);
  assert.deepEqual([v.saag, v.protein, v.albumin], ['—', '—', '—']);
  assert.equal(v.tipSaag, null); assert.equal(v.rate, '');
  assert.equal(v.iapSev, 'ok');
  assert.equal(abView(null, null, null), null);
});

test('the belly is 2D\'s own element, its fluid written as 2D writes it; the pressure is one figure row with its rating word only when it is high', async () => {
  const { frame } = await frameFor('cirr-decomp');
  const v = abView(frame.metrics, frame.params, 300)!;
  // 2D instruments.js riseTxt: the fluid risen by whole percents
  assert.equal(riseTxt(0), '0px 100%'); assert.equal(riseTxt(0.85), '0px 15%'); assert.equal(riseTxt(v.fill), `0px ${100 - Math.round(v.fill * 100)}%`);
  assert.deepEqual(RATE_ARROW, { up: '▲', down: '▼', steady: '' });
  assert.equal(v.iapNum, `${v.iapV} mmHg`);
  assert.equal(v.iapRate, v.iapSev === 'ok' ? '' : v.iapSev === 'caution' ? 'High' : 'Very high');
});

test('albumin: optional up to 5 L, advised above it unless given, 8 g a litre', () => {
  assert.equal(albuminText(5, false), 'Optional'); assert.equal(albuminText(6, false), 'Advised'); assert.equal(albuminText(6, true), '48 g');
  assert.match(albuminTip(7, true), /^For >5 L, give albumin \(56 g, 8 g per liter/);
  // the Albumin settings row's small line: the grams when it is on, and what the rule says for these litres
  assert.equal(albuminLine(5, true), '40 g · optional for ≤5 L'); assert.equal(albuminLine(6, true), '48 g · advised for >5 L');
  assert.equal(albuminLine(5, false), 'Optional for ≤5 L'); assert.equal(albuminLine(6, false), 'Advised for >5 L');
});

test('the balance is a plain "N mL/day" once there is fluid, and nothing while the pool is under 0.5 L (C15)', () => {
  assert.equal(rateText(2100, 1.2), '2,100 mL/day');
  assert.equal(rateText(-300, 1.2), '300 mL/day');
  assert.equal(rateText(0, 1.2), 'Steady');
  assert.equal(rateText(2100, 0.2), '');
  assert.equal(rateText(null, 1.2), '');
});

test('a slide\'s paracentesis says the litres removed and the albumin: 6 to 8 g per liter over 5 L, optional under it', async () => {
  const { tapWords } = await import('../src/ui/tests/abdomen/model.ts');
  assert.deepEqual(tapWords(0), { removed: '0.0 L removed', dose: 'Albumin optional under 5 L' });
  assert.equal(tapWords(5).dose, 'Albumin optional under 5 L');
  assert.deepEqual(tapWords(5.9), { removed: '5.9 L removed', dose: 'Albumin 35 to 47 g (6 to 8 g per liter)' });
  assert.equal(tapWords(6).dose, 'Albumin 36 to 48 g (6 to 8 g per liter)');
});
