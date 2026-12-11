// From readings takes Doppler readings and a TIPS (9 Dec 2026, Mohammad: "what if I have splenic vein, TIPS information, TIPS velocities ... keep everything optional").
// One new step, Doppler: the portal vein velocity (moved here from the fluid step), the splenic vein, the hepatic artery, then a TIPS question and its stent rows.
// The stent rows are always on the step (dimmed until the answer is Yes), so the step never changes size. A TIPS and its diameter are facts the search is told, never
// readings. Every one stays optional.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, FACT_ROWS, NEEDS_TIPS, readingsOf, keyboardFor } from '../src/ui/readings/copied/from-readings.copied.js';
import { createInverseRemote } from '../src/ui/readings/copied/inverse-remote.copied.js';
import { READINGS } from '../src/engine/hales/portal/inverse.js';

const step = STEPS.find((s) => s.id === 'doppler')!;

test('the Doppler step follows the fluid step and holds every Doppler reading once', () => {
  assert.equal(STEPS.map((s) => s.id).join(), 'facts,pressures,stiffness,size,fluid,doppler');
  assert.ok(!STEPS.find((s) => s.id === 'fluid')!.keys.includes('pvVel'), 'the portal vein velocity moved out of the fluid step');
  const all = STEPS.flatMap((s) => s.keys);
  assert.equal(new Set(all).size, all.length, 'a row is on one step only');
  for (const k of ['pvVel', 'svVel', 'haPsv', 'haEdv', 'tipsMid', 'tipsProx', 'tipsDist']) assert.ok(step.keys.includes(k), k);
});

test('the TIPS question and its diameter are on the first step (11 Dec 2026), the stent velocities stay on the Doppler step', () => {
  const facts = STEPS[0]!.keys as string[];
  assert.ok(facts.indexOf('tips') >= 0 && facts.indexOf('tips') < facts.indexOf('tipsd'));
  for (const k of ['tips', 'tipsd']) assert.ok(!step.keys.includes(k), `${k} left the Doppler step`);
  const at = (k: string) => step.keys.indexOf(k);
  assert.ok(at('tipsMid') < at('tipsProx'));
});

test('a TIPS and its diameter are facts, with the stent slider\'s range; the stent points are readings', () => {
  assert.equal(FACT_ROWS.tips.kind, 'fact');
  assert.deepEqual(FACT_ROWS.tips.options!.map(([, t]: readonly [string, string]) => t), ['No', 'Yes']);
  assert.equal(FACT_ROWS.tipsd.unit, 'mm');
  assert.ok(FACT_ROWS.tipsd.min === 6 && FACT_ROWS.tipsd.max === 12);
  for (const k of ['tipsMid', 'tipsProx', 'tipsDist']) assert.equal((READINGS as Record<string, { needs?: string }>)[k].needs, 'tips');
});

test('the search is told the TIPS and its diameter, and a stent reading without a TIPS is left out and said', () => {
  const remote = createInverseRemote(null);
  const raw = readingsOf({ pvVel: '42', svVel: '22.5', tips: 'yes', tipsd: '12', tipsMid: '61' });
  assert.deepEqual({ ...raw, tips: undefined }, { pvVel: 42, svVel: 22.5, tips: undefined, tipsd: 12, tipsMid: 61 });
  assert.ok(raw.tips === 'yes' || raw.tips === 1, 'Yes is a TIPS (said the old way until the engine sync)');
  const withTips = remote.peek(raw);
  assert.ok(withTips.facts.tips && withTips.facts.d === 12);
  assert.ok(!withTips.waiting && withTips.families.length > 0 && withTips.families.every((f: { best: { p: Record<string, number> } }) => f.best.p.tipsd === 12), 'a 12 mm stent ranks from the shipped grid at once, stent patients only');
  const odd = remote.peek(readingsOf({ pvVel: '42', svVel: '22.5', tips: 'yes', tipsd: '9', tipsMid: '61' }));
  assert.ok(odd.waiting && odd.families.length === 0, 'a 9 mm stent is not in the grid: the screen says it is fitting, it never shows no-stent patients');
  const without = remote.peek(readingsOf({ pvVel: '42', svVel: '22.5', tips: 'no', tipsMid: '61' }));
  assert.ok(!without.facts.tips && !('tipsMid' in without.readings) && without.dropped.some((d: { key: string }) => d.key === 'tipsMid'));
  assert.ok(!without.waiting && without.ready, 'with no TIPS the shipped library answers at once');
});

test('every Doppler row is optional: one reading alone is accepted and nothing else is required', () => {
  const remote = createInverseRemote(null);
  const res = remote.peek(readingsOf({ svVel: '22' }));
  assert.equal(res.n, 1);
  assert.ok(!res.ready, 'one reading is not enough to search, as for every reading');
  assert.equal(res.dropped.length, 0);
});

test('the stent rows are the ones a TIPS unlocks, and the diameter is one of them', () => {
  assert.deepEqual([...NEEDS_TIPS].sort(), ['tipsMid', 'tipsProx', 'tipsDist', 'tipsd'].sort());
  for (const k of NEEDS_TIPS) assert.ok(step.keys.includes(k) || (k === 'tipsd' && STEPS[0]!.keys.includes(k)), k);
});

test('the stent readings count only while a TIPS is said to be there: set back to No, what was typed in them is no reading (audit 10 Dec)', async () => {
  const { liveRaw } = await import('../src/ui/readings/copied/from-readings.copied.js');
  const raw = { tips: 1, tipsMid: '150', tipsProx: '120', pv: '14' };
  assert.deepEqual(Object.keys(liveRaw(raw)).sort(), ['pv', 'tips', 'tipsMid', 'tipsProx']);
  assert.deepEqual(Object.keys(liveRaw({ ...raw, tips: 0 })).sort(), ['pv', 'tips']);
  assert.deepEqual(Object.keys(liveRaw({ pv: '14', tipsd: '10' })), ['pv']);
});

test('a row that may be negative asks for a keyboard with a minus (audit 10 Dec: iOS\'s decimal pad has none, so hepatofugal flow could not be typed on an iPhone)', () => {
  assert.equal(keyboardFor(READINGS.pvVel), 'text', 'the portal vein velocity: negative is hepatofugal');
  assert.ok(READINGS.pvVel.min < 0);
  for (const s of STEPS) for (const k of s.keys) {
    const r = (READINGS as Record<string, { min?: number }>)[k] ?? (FACT_ROWS as Record<string, { min?: number }>)[k];
    if (r && typeof r.min === 'number') assert.equal(keyboardFor(r as { min: number }), r.min < 0 ? 'text' : 'decimal', k);
  }
  assert.equal(readingsOf({ pvVel: '\u221212' }).pvVel, -12, 'the true minus sign reads as a minus'); assert.equal(readingsOf({ pvVel: '-12' }).pvVel, -12);
});
