// new-feature: docs/approved/liver-graft.md
// The living-donor graft: what the transplant changes and leaves, the way back, the readings and their lines, and the worked-out options on the real engine.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createAppCore } from './helpers/app-worker.ts';
import { defaultParams } from '../src/engine/model/scenario.ts';
import { GRAFT_ML, HEMI_MM, dipsName, graftMl, isGraft, removeGraft, setGraftMl, transplant } from '../src/ui/graft/transplant.ts';
import { weightRatio } from '../src/ui/graft/recipient.ts';
import { inflowOnly } from '../src/ui/graft/was.ts';
import { OTHERS, TARGETS, inTrouble, verdictOf } from '../src/ui/tests/graft/model.ts';
import { OPTIONS, SWEEP_ML, answerOf, applyOption, curveOf, flowAt, optionNow, optionSteps, rowOf, smallestUnder, sweepSteps, type OptionRow } from '../src/ui/tests/graft/options.ts';
import { activeInterventions } from '../src/ui/action/changes.ts';
import { Vector3 } from 'three';
import { PRESETS } from '../src/engine/hales/portal/scenario.js';
import { setParams } from '../src/engine/store.ts';
import { currentParams, presetStarted, updateParams } from '../src/ui/action/params.ts';
import { procedures, type Env } from '../src/ui/treat/orders.ts';
import { TOAST_WORDS } from '../src/ui/treat/toast-words.ts';
import { useSettings } from '../src/state/settings.ts';
import { beforeMade, engineIdOf, madeParams, patientDef } from '../src/ui/patients/catalog.ts';
import { isCustomCase } from '../src/ui/action/case-name.ts';
import { orderShown } from '../src/ui/treat/orders.ts';
import { commandOffered } from '../src/ui/treat/palette-orders.ts';
import { nameSpot, type Plot } from '../src/ui/tests/graft/point-name.ts';
import { paneShown, tabsNow } from '../src/ui/tests/pane-shown.ts';
import { useTests } from '../src/ui/tests/store.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { setPresetId } from '../src/engine/store.ts';
import { takeGraftOut } from '../src/ui/graft/own-liver.ts';
import { graftPoint, graftScale, RIGHT_LOBE_ML } from '../src/scene/organs/graft-cut.ts';
import { graftHides, setGraftFigure } from '../src/scene/vessels/graft-vessels.ts';
import { organStation, splenicLines, tieStation } from '../src/scene/labels/surgery-names.ts';
import { stationById } from '../src/scene/labels/stations.ts';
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

test('each of the three orders takes itself out when its row is pressed again, and the liver is the one the patient had just before', () => {
  const p0 = (PRESETS as { id: string; apply(p: unknown): unknown }[]).find((x) => x.id === 'cirr-decomp')!.apply(defaultParams()) as Params;
  setParams(p0); presetStarted('cirr-decomp', p0);
  updateParams((p) => { p.cirrhosis = 0.5; return p; }, { label: 'Cirrhosis' });
  const own = structuredClone(currentParams()), said: string[] = [];
  const env: Env = { say: () => undefined, done: (t) => { said.push(t); }, select: () => undefined, action: () => undefined };
  const press = (id: string) => { const o = procedures().find((x) => x.id === id)!; o.run(env); return o.placed!(currentParams()); };
  assert.ok(procedures().filter((o) => ['ldlt', 'spleen3', 'hemi'].includes(o.id)).every((o) => o.again));
  assert.equal(press('ldlt'), true); assert.equal(currentParams().occluded.C3, true);
  assert.equal(press('spleen3'), true); assert.equal(press('spleen3'), false);
  assert.equal(press('hemi'), true); assert.equal(press('hemi'), false);
  assert.equal(press('ldlt'), false);
  assert.deepEqual(said, [TOAST_WORDS.graftDone, TOAST_WORDS.ligationDone, TOAST_WORDS.ligationOut, TOAST_WORDS.hemiDone, TOAST_WORDS.hemiOut, TOAST_WORDS.graftOut]);
  assert.equal(currentParams().cirrhosis, 0.5); assert.equal(currentParams().occluded.C3, undefined); assert.equal(currentParams().liverSize ?? 1, own.liverSize ?? 1);
});

test('the figure: the left lobe closes on the cut, the graft is sized by its volume, and the left lobe’s vessels and the paraumbilical vein go', () => {
  const whole = [[-0.9, 0.7, 0], [0.5, 0.8, 0.1], [0.7, 0.9, 0]], at = (v: number[], g: number, s: number) => { const a = Float32Array.from(v); graftPoint(a, 0, g, s); return a; };
  for (const v of whole) assert.deepEqual([...at(v, 0, 0.5)], [...Float32Array.from(v)], 'a whole liver is not touched');
  assert.deepEqual([...at(whole[0]!, 1, 1)].map((x) => +x.toFixed(5)), whole[0], 'the right lobe stays');
  for (const v of whole.slice(1)) assert.ok(at(v, 1, 1)[0]! < 0.1, 'the left lobe is drawn in to the cut');
  assert.equal(graftScale(RIGHT_LOBE_ML), 1); assert.ok(graftScale(300) < graftScale(600) && graftScale(600) < 1 && graftScale(1200) > 1);
  setGraftFigure(false); assert.equal(graftHides('PVH_L'), false);
  setGraftFigure(true);
  for (const id of ['PVH_L', 'LHV_IVC', 'MHV_IVC', 'C3']) assert.equal(graftHides(id), true, id);
  for (const id of ['PVH_R', 'RHV_IVC', 'PV_TRUNK']) assert.equal(graftHides(id), false, id);
  assert.equal(graftHides('PVH_L', true), false, 'the Circuit keeps both lobes'); assert.equal(graftHides('C3', true), true);
  setGraftFigure(false);
});

test('the figure says Graft, and names and draws the splenic artery only while it is ligated', () => {
  const liver = stationById('organ:liver')!, project = (p: Vector3, o: { x: number; y: number }) => { o.x = p.x; o.y = p.y; return o; };
  assert.equal(organStation(liver, { graft: true, tie: false }).word, 'Graft'); assert.equal(organStation(liver, undefined), liver);
  assert.deepEqual(tieStation({ graft: true, tie: false }), []); assert.equal(splenicLines(undefined, project).length, 0);
  assert.equal(tieStation({ graft: false, tie: true })[0]!.name, 'Splenic artery ligated');
  const l = splenicLines({ graft: false, tie: true }, project);
  for (let i = 1; i < l.length; i++) assert.deepEqual(l[i]!.slice(0, 2), l[i - 1]!.slice(2), 'one unbroken course');
});

test('How much liver answers in a sentence that says which artery is ligated', () => {
  const line = (k: number) => SWEEP_ML.map((ml) => ({ ml, flow: k / ml }));
  const a = answerOf({ none: line(189000), sal: line(91000) } as never);
  assert.equal(a.lead, 'About 760 mL'); assert.match(a.rest, /With the splenic artery ligated, a graft as small as 370 mL stays under\./);
  for (const o of OPTIONS) if (/ligation/i.test(o.name)) assert.match(o.name, /Splenic artery ligation/);
});

test('every size the slider offers is a graft and reads back as itself', () => {
  for (let ml: number = GRAFT_ML.min; ml <= GRAFT_ML.max; ml += GRAFT_ML.step) { const p = setGraftMl(sick(), ml); assert.equal(graftMl(p), ml); assert.equal(isGraft(p), true); }
});

const ORDERS = ['ldlt', 'hemi'];
const start = (id: string) => { const p = patientDef(id)!.apply(defaultParams()); setParams(p); presetStarted(id, p); setPresetId(id); return p; };
const offered = () => [paneShown('graft'), tabsNow().includes('graft'), ...ORDERS.map(orderShown),
  commandOffered('Treat', 'Living-donor transplant'), commandOffered('Treat', 'Hemiportocaval shunt')];
test('the graft is out of Tests, Treat and Search until its switch is on or the patient has one', () => {
  start('cirr-decomp');
  assert.deepEqual(new Set(offered()), new Set([false]), 'a learner with no graft sees none of it');
  assert.ok(['tips', 'spleen1', 'spleen2', 'spleen3', 'dips'].every(orderShown), 'the other orders stand');
  assert.ok(commandOffered('Treat', 'Splenic artery ligation'), 'tying the splenic artery is for every patient (his card, 1 Jan 2027)');
  useSettings.getState().setUnsaved({ graftTools: true });
  assert.deepEqual(new Set(offered()), new Set([true]), 'the switch');
  useSettings.getState().setUnsaved({ graftTools: false });
  updateParams((p) => transplant(p));
  assert.deepEqual(new Set(offered()), new Set([true]), 'a patient with a graft');
  useTests.setState({ pane: 'graft', second: null, open: false });
  start('healthy'); useTests.getState().leave('graft');
  assert.equal(useTests.getState().pane, 'profile'); assert.equal(useTests.getState().open, false);
  assert.deepEqual(new Set(offered()), new Set([false]), 'and it goes with them');
});
test('the list’s transplant recipient: the decompensated patient with a graft in, and their own liver behind it', () => {
  const row = UI.presets.find((x) => x.id === 'ldlt')!, def = patientDef('ldlt')!, from = patientDef(engineIdOf('ldlt'))!;
  assert.equal(def.label, row.label); assert.equal(def.group, row.group); assert.equal(from.id, 'cirr-decomp');
  const p = start('ldlt');
  assert.ok(isGraft(p)); assert.deepEqual(madeParams('ldlt', from.apply(defaultParams())), p); assert.equal(isCustomCase('ldlt', p), false);
  assert.deepEqual(new Set(offered()), new Set([true]));
  takeGraftOut();
  assert.equal(currentParams().cirrhosis, beforeMade('ldlt')!.cirrhosis); assert.ok(!isGraft(currentParams()));
  assert.deepEqual(new Set(offered()), new Set([true]), 'the graft can be put back');
  for (const x of UI.presets) assert.ok(patientDef(x.id), x.id);
  assert.equal(madeParams('healthy', p), null); assert.equal(engineIdOf('healthy'), 'healthy');
});
test('this graft stands on the curve of its treatment: none, the ligated one, or its own run', () => {
  const on = (rx: number, mm = 0) => curveOf({ splenicRx: rx, dips: { on: mm > 0, d: mm || 8 } } as unknown as Params);
  assert.deepEqual([on(0), on(3), on(2), on(1), on(0, 6), on(3, 6)], ['none', 'sal', null, null, null, null]);
});

test('“This graft, 137” is printed clear of both curves, the dots on the line and “Too much flow”, at every size', () => {
  for (const [k, tied] of [[1850, 920], [1200, 900], [700, 550]] as const) {
    const flow = (n: number) => (ml: number) => (n * 100) / ml, top = flow(k)(300) <= 400 ? 400 : 600;
    const y = (f: number) => 1 - Math.min(top, f) / top, x = (ml: number) => (ml - 300) / 1200;
    const line = (f: (ml: number) => number) => Array.from({ length: 49 }, (_, i) => ({ x: i / 48, y: y(f(300 + 25 * i)) }));
    const p: Plot = { curves: [line(flow(k)), line(flow(tied))], cut: y(250), marks: [k, tied].map((n) => x((n * 100) / 250)).filter((v) => v >= 0) };
    for (const f of [flow(k), flow(tied)]) {
      for (const ml of [300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1500]) assert.ok(nameSpot(p, x(ml), y(f(ml))), `${k}: ${ml} mL has no name`);
    }
  }
});

test('the ratio of graft to recipient weight, and the four targets judged as the readings print', () => {
  assert.equal(weightRatio(600, 75).toFixed(2), '0.80');
  const by = Object.fromEntries(TARGETS.map((r) => [r.id, r]));
  assert.deepEqual([by.flow!.cut, by.pv!.cut, by.weight!.cut, by.spleen!.cut], [250, 15, 0.8, 0.7]);
  assert.deepEqual(TARGETS.map((r) => r.target), ['<250', '<15', '≥0.8%', '>0.70']);
  assert.deepEqual([...TARGETS, ...OTHERS].map((r) => r.id).sort(), ['artery', 'flow', 'ppg', 'pv', 'shunted', 'spleen', 'weight']);
  assert.equal(inTrouble(by.flow!, 249.4), false); assert.equal(inTrouble(by.flow!, 251), true);
  assert.equal(inTrouble(by.weight!, 0.8), false); assert.equal(inTrouble(by.weight!, 0.79), true);
  assert.equal(inTrouble(by.spleen!, 0.704), true); assert.equal(inTrouble(by.spleen!, 0.71), false); assert.equal(inTrouble(by.spleen!, null), false);
  const read = (flow: number, spleen: number | null) => ({ flow, pv: 11, ppg: 6, artery: 200, weight: 0.86, spleen, shunted: 0 });
  assert.equal(verdictOf(read(136, 2.79)), 'All four are on target.'); assert.equal(verdictOf(read(310, 2.79)), 'One of four is off target.');
  assert.equal(verdictOf(read(310, 0.59)), 'Two of four are off target.'); assert.equal(verdictOf(read(169, null)), 'All three are on target.');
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
  assert.ok(by.spx!.flow < by.sal!.flow - 10, 'a tied artery still feeds the spleen by collaterals, so a splenectomy takes more');
});

test('on the engine: a bigger graft takes less flow for its weight, and the curve and the table agree at this size', () => {
  const n = SWEEP_ML.length, none = sweep.slice(0, n), sal = sweep.slice(n);
  for (const line of [none, sal]) for (let i = 1; i < n; i++) assert.ok(line[i]!.flow < line[i - 1]!.flow, `${SWEEP_ML[i]} mL`);
  const k = SWEEP_ML.indexOf(GRAFT_ML.start);
  assert.ok(Math.abs(none[k]!.flow - rows[0]!.flow) < 3 && Math.abs(sal[k]!.flow - rows[1]!.flow) < 3, `${none[k]!.flow} ${rows[0]!.flow}, ${sal[k]!.flow} ${rows[1]!.flow}`);
});
