// new-feature: docs/approved/liver-graft.md
// The living-donor graft: what the transplant changes and leaves, the way back, the readings and their lines, and the worked-out options on the real engine.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createAppCore } from './helpers/app-worker.ts';
import { defaultParams } from '../src/engine/model/scenario.ts';
import { GRAFT_ML, HEMI_MM, dipsName, graftMl, isGraft, removeGraft, setGraftMl, transplant } from '../src/ui/graft/transplant.ts';
import { weightRatio } from '../src/ui/graft/recipient.ts';
import { inflowOnly } from '../src/ui/graft/was.ts';
import { RULERS, inTrouble, placeOf } from '../src/ui/tests/graft/model.ts';
import { OPTIONS, SWEEP_ML, applyOption, flowAt, optionNow, optionSteps, rowOf, smallestUnder, sweepSteps, type OptionRow } from '../src/ui/tests/graft/options.ts';
import { activeInterventions } from '../src/ui/action/changes.ts';
import type { Params } from '../src/shared/params-type.ts';

const sick = (): Params => {
  const p = structuredClone(defaultParams()) as unknown as Params;
  p.cirrhosis = 0.9; p.tips = { ...p.tips, on: true }; p.thrombus.PVH_R = 1; p.thrombus.PV_TRUNK = 0.5; p.stenosis.RHV_IVC = 0.6; p.albumin = 2.6; p.splenicRx = 1;
  return p;
};

test('the transplant takes the old liver with its disease and stents and leaves the recipient as they are', () => {
  const own = sick(), p = transplant(structuredClone(own));
  assert.equal(graftMl(p), GRAFT_ML.start); assert.equal(isGraft(p), true); assert.equal(isGraft(own), false);
  assert.equal(p.cirrhosis, 0); assert.equal(p.tips.on, false); assert.equal(p.thrombus.PVH_R, undefined); assert.equal(p.stenosis.RHV_IVC, undefined);
  assert.equal(p.thrombus.PV_TRUNK, 0.5); assert.equal(p.albumin, 2.6); assert.equal(p.splenicRx, 1);
});

test('Remove the graft puts the patient’s own liver back and keeps what was done outside it', () => {
  const own = sick(), p = transplant(structuredClone(own)); p.albumin = 3.4; p.dips = { ...p.dips, on: true, d: HEMI_MM };
  removeGraft(p, own);
  assert.deepEqual({ ...p, albumin: own.albumin }, own); assert.equal(p.albumin, 3.4);
  const bare = removeGraft(transplant(structuredClone(own)), null);
  assert.equal(isGraft(bare), false); assert.equal(bare.cirrhosis, 0);
});

test('every size the slider offers is a graft and reads back as itself', () => {
  for (let ml: number = GRAFT_ML.min; ml <= GRAFT_ML.max; ml += GRAFT_ML.step) { const p = setGraftMl(sick(), ml); assert.equal(graftMl(p), ml); assert.equal(isGraft(p), true); }
});

test('the ratio of graft to recipient weight, and the four lines judged as the readings print', () => {
  assert.equal(weightRatio(600, 75).toFixed(2), '0.80');
  const by = Object.fromEntries(RULERS.map((r) => [r.id, r]));
  assert.deepEqual([by.flow!.cut, by.pv!.cut, by.weight!.cut, by.spleen!.cut], [250, 15, 0.8, 0.7]);
  assert.equal(inTrouble(by.flow!, 249.4), false); assert.equal(inTrouble(by.flow!, 251), true);
  assert.equal(inTrouble(by.weight!, 0.8), false); assert.equal(inTrouble(by.weight!, 0.79), true);
  assert.equal(inTrouble(by.spleen!, 0.704), true); assert.equal(inTrouble(by.spleen!, 0.71), false); assert.equal(inTrouble(by.spleen!, null), false);
  for (const r of RULERS) { assert.equal(placeOf(r, -99), 0); assert.equal(placeOf(r, 9999), 1); assert.ok(placeOf(r, r.cut) > 0.1 && placeOf(r, r.cut) < 0.9); }
});

test('an inflow change is a splenic procedure or the shunt on a graft, and nothing else', () => {
  const g = transplant(sick()), lig = structuredClone(g), alb = structuredClone(g);
  lig.splenicRx = 3; alb.albumin = 4;
  assert.equal(inflowOnly(g, lig), true); assert.equal(inflowOnly(g, alb), false); assert.equal(inflowOnly(sick(), g), false);
});

test('Changes names the graft, the ligation and the shunt on a graft', () => {
  const p = transplant(sick()); p.splenicRx = 3; p.dips = { ...p.dips, on: true, d: 6 };
  const names = activeInterventions(p).map((c) => c.label).join(' | ');
  assert.match(names, /Living-donor graft/); assert.match(names, /Splenic artery ligation/); assert.match(names, /Hemiportocaval shunt/); assert.doesNotMatch(names, /DIPS/);
  assert.equal(dipsName(sick()), 'DIPS');
});

test('the option in place is found, and a width on no row is none of them', () => {
  for (const o of OPTIONS) assert.equal(optionNow(applyOption(transplant(sick()), o)), o.id);
  const p = transplant(sick()); p.dips = { ...p.dips, on: true, d: 10 };
  assert.equal(optionNow(p), null);
});

test('the smallest graft under a line is read off flow against 1 / size', () => {
  const line = SWEEP_ML.map((ml) => ({ ml, flow: 120000 / ml }));
  assert.ok(Math.abs(flowAt(line, 480) - 250) < 0.01);
  assert.equal(smallestUnder(line, 250.01), 480); assert.equal(smallestUnder(line, 1000), 'all'); assert.equal(smallestUnder(line, 10), 'none');
});

// The engine itself, on the page's own steps: the decompensated recipient with a 600 mL graft.
type Msg = { type: string; i?: number; fp?: unknown; snap?: unknown; params?: Params };
let rows: OptionRow[], sweep: OptionRow[], live: number;
before(async () => {
  const seen: Msg[] = [], waits: { type: string; done(m: Msg): void }[] = [];
  const core = createAppCore((m) => { seen.push(m as Msg); for (const w of waits) if (w.type === (m as Msg).type) w.done(m as Msg); });
  const next = (type: string) => new Promise<Msg>((done) => { waits.push({ type, done }); });
  const run = async (steps: unknown[], base: unknown) => {
    seen.length = 0; const end = next('sequence');
    await core.handle({ type: 'sequence', steps, reqId: 1, base } as never); await end;
    return seen.filter((m) => m.type === 'seqStep').sort((a, b) => a.i! - b.i!).map((m) => m.fp);
  };
  await core.handle({ type: 'run', running: false } as never);
  await core.handle({ type: 'preset', id: 'cirr-decomp' } as never);
  const own = seen.map((m) => m.params).filter(Boolean).at(-1)!;
  await core.handle({ type: 'setParams', params: transplant(structuredClone(own)), settle: true } as never);
  const snap = next('snapshot'); await core.handle({ type: 'snapshot', reqId: 2 } as never);
  const base = (await snap).snap;
  rows = (await run(optionSteps(), base)).map((f) => rowOf(f, GRAFT_ML.start)!);
  sweep = (await run(sweepSteps(), base)).map((f, i) => rowOf(f, SWEEP_ML[i % SWEEP_ML.length]!)!);
  live = rows[0]!.flow; core.dispose();
});

test('on the engine: every way to lower the inflow lowers it, and the graft alone is over the line', () => {
  assert.equal(rows.length, OPTIONS.length);
  assert.ok(live > 250 && live < 400, `nothing done reads ${live}`);
  for (const [i, r] of rows.entries()) if (i) assert.ok(r.flow < rows[0]!.flow && r.ppg < rows[0]!.ppg, OPTIONS[i]!.id);
  const by = Object.fromEntries(OPTIONS.map((o, i) => [o.id, rows[i]!]));
  assert.ok(by.h8!.flow < by.h6!.flow, 'a wider shunt takes more'); assert.ok(by.sal6!.flow < by.sal!.flow && by.sal6!.flow < by.h6!.flow, 'both together take most');
  assert.ok(by.sal!.artery > by.none!.artery, 'the artery answers ligation');
});

test('on the engine: a bigger graft takes less flow for its weight, and the curve and the table agree at this size', () => {
  const n = SWEEP_ML.length, none = sweep.slice(0, n), sal = sweep.slice(n);
  for (const line of [none, sal]) for (let i = 1; i < n; i++) assert.ok(line[i]!.flow < line[i - 1]!.flow, `${SWEEP_ML[i]} mL`);
  const k = SWEEP_ML.indexOf(GRAFT_ML.start);
  assert.ok(Math.abs(none[k]!.flow - rows[0]!.flow) < 3 && Math.abs(sal[k]!.flow - rows[1]!.flow) < 3, `${none[k]!.flow} ${rows[0]!.flow}, ${sal[k]!.flow} ${rows[1]!.flow}`);
});
