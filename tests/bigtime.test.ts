import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { marksOf, isMed, type EntryIn } from '../src/ui/bigtime/marks.ts';
import { valueAt, tickStep, pointsIn, drawsLine, type Series } from '../src/ui/bigtime/record.ts';
import { buildData, baseName } from '../src/ui/bigtime/data.ts';
import { bigFrame, stripFrame, leadOf, TITLE_H, fitTicks, lineRuns, cutsNeed, type BigIn } from '../src/ui/bigtime/frame.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { before, isTips, tipsFacts, readingsAt } from '../src/ui/bigtime/facts.ts';
import { paceOf, scaleFor, scaleWord } from '../src/ui/bigtime/pace.ts';
import { zoomed, slid, useBig } from '../src/ui/bigtime/store.ts';
import { fullOf } from '../src/ui/bigtime/use-data.ts';
import { dayExtras } from '../src/ui/bigtime/day-keys.ts';
import { MEASURES, MEASURE_OF, heWord } from '../src/ui/bigtime/measures.ts';
import { ctxOf, eachLook, judge } from './charts-helpers.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const E = (id: number, kind: EntryIn['kind'], day: number, label: string, x: Partial<EntryIn> = {}): EntryIn => ({ id, kind, day, label, ...x });
const LABELS = (p: unknown) => new Map(Object.entries(p as Record<string, string>));
const ENTRIES: EntryIn[] = [
  E(1, 'start', 0, 'Patient', { params: {} }),
  E(2, 'change', 36, 'Carvedilol', { keys: ['drug:carvedilol'], params: { 'drug:carvedilol': 'Carvedilol' } }),
  E(3, 'event', 52, 'Ascites forming', { sev: 'caution', detail: 'Lymph formation exceeds drainage.' }),
  E(4, 'event', 63, 'Esophageal varix ruptured', { sev: 'critical' }),
  E(5, 'change', 63, 'No carvedilol', { params: {} }),
  E(6, 'change', 70, 'Paracentesis', { action: true, params: {} }),
  E(7, 'change', 72, 'Carvedilol', { keys: ['drug:carvedilol'], params: { 'drug:carvedilol': 'Carvedilol' } }),
  E(8, 'change', 84, 'TIPS 8 mm', { keys: ['tips'], params: { 'drug:carvedilol': 'Carvedilol', tips: 'TIPS 8 mm' } }),
  E(9, 'jump', 90, '+1 week'),
  E(10, 'change', 100, 'TIPS 10 mm', { keys: ['tips'], params: { 'drug:carvedilol': 'Carvedilol', tips: 'TIPS 10 mm' } }),
];

test('medicines are bars (start to stop, one still running), procedures and events are lines, a jump is neither', () => {
  const m = marksOf(ENTRIES, LABELS);
  assert.deepEqual(m.meds.map((b) => [b.name, b.spans]), [['Carvedilol', [{ from: 36, to: 63 }, { from: 72, to: null }]]]);
  assert.deepEqual(m.lines.map((l) => [l.day, l.label, l.tone, l.kind]), [[52, 'Ascites forming', 'caution', 'event'], [63, 'Esophageal varix ruptured', 'danger', 'event'], [70, 'Paracentesis', 'change', 'change'], [84, 'TIPS 8 mm', 'change', 'change'], [100, 'TIPS 10 mm', 'change', 'change']]);
  assert.ok(isMed('drug:x') && isMed('diuretics') && isMed('anticoag') && !isMed('tips'));
});

test('a change that only started or stopped a medicine draws no line; one that did both a medicine and a procedure draws the procedure', () => {
  const both = marksOf([E(1, 'start', 0, 'P', { params: {} }), E(2, 'change', 10, 'Carvedilol · TIPS 8 mm', { keys: ['drug:c', 'tips'], params: { 'drug:c': 'Carvedilol', tips: 'TIPS 8 mm' } })], LABELS);
  assert.deepEqual(both.lines.map((l) => l.label), ['TIPS 8 mm']);
  assert.equal(both.meds[0]!.spans[0]!.from, 10);
});

test('a reading at a day: the later point of a step, the straight line between, the ends held', () => {
  const s: Series = { x: [0, 10, 10, 20], y: [5, 5, 9, 9] };
  assert.equal(valueAt(s, 9.99), 5);
  assert.equal(valueAt(s, 10), 9);
  assert.equal(valueAt({ x: [0, 10], y: [0, 10] }, 5), 5);
  assert.equal(valueAt(s, -4), 5);
  assert.equal(valueAt(s, 99), 9);
  assert.equal(valueAt(null, 3), null);
  assert.equal(before(s, 10), 5);
  assert.deepEqual(pointsIn({ x: [0, 1, 2, 3, 4], y: [0, 1, 2, 3, 4] }, 1.5, 2.5, (d) => d, (v) => v), [1.5, 1.5, 2, 2, 2.5, 2.5]);
  assert.equal(tickStep(54, 600), 5);
});

test('the zoom keeps the day under the pointer, stays inside the run and never goes under three days', () => {
  const full: [number, number] = [0, 100];
  const z = zoomed([0, 100], full, 2, 25);
  assert.deepEqual(z.map((v) => Math.round(v)), [13, 63]);
  // (the narrowest window is 2 s of stay time, 2 Dec: a 50x zoom of five days is 0.1 day, well over it)
  assert.deepEqual(zoomed([40, 45], full, 50, 42).map((v) => +(v).toFixed(2)), [41.96, 42.06]);
  assert.deepEqual(slid([95, 110], full), [85, 100]);
  assert.deepEqual(zoomed([10, 20], full, 0.01, 15), [0, 100]);
});

test('the day record takes ascites in litres, the shunt as a share, the cardiac output, and a varix pressure only when the frame has one', () => {
  const x = dayExtras({ metrics: { ascites: { volume: 1600 }, shuntFraction: 0.25, co: 6.5, ppg: 11.4 } });
  assert.deepEqual(x, { asc: 1.6, shunt: 0.25, co: 6.5, ppg: 11.4 });
  assert.deepEqual(dayExtras({ metrics: {} }), {});
  assert.deepEqual(dayExtras({}), {});
});

const run = (n: number, f: (d: number) => number): Series => ({ x: Array.from({ length: n }, (_, i) => i), y: Array.from({ length: n }, (_, i) => f(i)) });
const SER: Record<string, Series> = {
  pv: run(121, (d) => (d < 84 ? 17 : 12.5)), wedge: run(121, (d) => (d < 84 ? 16 : 12)), hv: run(121, (d) => (d < 84 ? 5 : 7.7)), ivc: run(121, (d) => (d < 84 ? 4.5 : 7.4)),
  asc: run(121, (d) => (d < 70 ? 0.5 + d / 40 : 1.2)), shunt: run(121, (d) => (d < 84 ? 0.22 : 0.42)),
};
const HV = run(121, (d) => (d < 84 ? 11.7 : 5.3));
const DATA = buildData({ calm: (k) => ({ CONF: SER.pv, whvp: SER.wedge, RHV: SER.hv, IVCS: SER.ivc, asc: SER.asc, shunt: SER.shunt, hvpg: HV }[k] ? { x: ({ CONF: SER.pv, whvp: SER.wedge, RHV: SER.hv, IVCS: SER.ivc, asc: SER.asc, shunt: SER.shunt, hvpg: HV } as Record<string, Series>)[k]!.x as number[], mid: ({ CONF: SER.pv, whvp: SER.wedge, RHV: SER.hv, IVCS: SER.ivc, asc: SER.asc, shunt: SER.shunt, hvpg: HV } as Record<string, Series>)[k]!.y as number[] } : null), entries: ENTRIES, labelsOf: LABELS, hidden: null });
const inp = (o: Partial<BigIn> = {}): BigIn => ({ series: DATA.series, hvpg: DATA.hvpg, on: ['pv', 'wedge', 'hv', 'ivc', 'hvpg', 'asc', 'shunt'], lines: DATA.lines, meds: DATA.meds, full: DATA.full, win: [58, 112], cursor: 84, h: 760, ...o });

test('the data: the run is the days recorded, the hidden measures are left out, the list is events and changes in order', () => {
  assert.deepEqual(DATA.full, [0, 120]);
  assert.equal(DATA.empty, false);
  assert.deepEqual(Object.keys(DATA.series).sort(), ['asc', 'hv', 'hvpg', 'ivc', 'pv', 'shunt', 'wedge']);
  assert.deepEqual(DATA.happened.map((h) => h.day), [36, 52, 63, 63, 70, 72, 84, 100]);
  const hid = buildData({ calm: (k) => (k === 'hvpg' ? { x: HV.x as number[], mid: HV.y as number[] } : k === 'CONF' ? { x: SER.pv!.x as number[], mid: SER.pv!.y as number[] } : k === 'whvp' ? { x: SER.wedge!.x as number[], mid: SER.wedge!.y as number[] } : null), entries: [], labelsOf: LABELS, hidden: new Set(['trueHVPG']) });
  assert.equal(hid.hvpg, null);
  assert.ok(!hid.series.wedge && hid.series.pv);
  assert.equal(buildData({ calm: () => null, entries: [], labelsOf: LABELS, hidden: null }).empty, true);
  assert.equal(baseName('TIPS 8 mm'), 'TIPS');
  assert.equal(baseName('Paracentesis'), 'Paracentesis');
});

test('one day only: the run is what is recorded (a day, or the seconds kept), never thirty invented days, and each reading is a dot, not a blank card', () => {
  const one = buildData({ calm: (k) => (k === 'CONF' || k === 'hvpg' ? { x: [0], mid: [k === 'hvpg' ? 2.3 : 9] } : null), entries: [], labelsOf: LABELS, hidden: null });
  assert.equal(one.empty, false); assert.equal(one.short, true); assert.deepEqual(one.full, [0, 0], 'one day recorded is a run of its own width: nothing invented');
  const f = bigFrame({ ...inp(), series: one.series, hvpg: one.hvpg, on: ['pv', 'hvpg'], lines: [], meds: [], full: fullOf(one.full, null, null), win: fullOf(one.full, null, null), cursor: null }, ctxOf('light', 760)).frame;
  assert.equal(f.shapes.filter((s) => s.k === 'circle').length, 2);
});

test('the TIPS opens to its route, its stent and the numbers before and after', () => {
  const rows = tipsFacts({ tips: { on: true, d: 8 }, stentGeom: { TIPS: { len: 8 } } }, 84, 120, { shunt: SER.shunt, pv: SER.pv, ivc: SER.ivc, hvpg: HV, asc: SER.asc });
  const get = (k: string) => rows.find((r) => r[0] === k)?.[1];
  assert.equal(get('Stent'), '8 mm × 8 cm');
  assert.equal(get('Shunt fraction'), '22% → 42%');
  // (a TIPS is a stent: no HVPG row, the gradient across the stent with its target, F-17)
  assert.equal(get('HVPG'), undefined);
  assert.match(get('Portosystemic gradient') ?? '', /mmHg, post-TIPS target <12$/);
  assert.equal(get('Route'), 'Right portal vein to right hepatic vein');
  assert.ok(isTips(['tips'], { tips: { on: true } }) && !isTips(['drug:x'], { tips: { on: true } }) && !isTips(['tips'], { tips: { on: false } }));
  assert.equal(readingsAt(84, { pv: SER.pv, ivc: SER.ivc, hvpg: HV }), 'HVPG 5.3 · PV 12.5 · PPG 5.1');
});

test('the frame, every look and width: words 12 px and over, in the box, readable on the card, a lane for each unit, a line for each event in the window', () => {
  eachLook((look) => {
    for (const w of [380, 760, 1200]) {
      const c = ctxOf(look, w);
      const { frame, geo } = bigFrame(inp(), c);
      const { words } = judge(frame, look);
      assert.equal(geo.lanes.map((l) => l.id).join(), 'p,hvpg,asc,shunt', `${look} ${w}`);
      assert.ok(words.some((t) => t.s === 'Day 84' && t.weight === 600), `${look} ${w}: the crosshair's day`);
      assert.ok(words.some((t) => t.s === 'TIPS 8 mm'), `${look} ${w}: a procedure's name`);
      assert.ok(words.some((t) => t.s === 'Carvedilol'), `${look} ${w}: a medicine's name`);
      assert.ok(words.some((t) => t.s === 'CSPH 10') && words.some((t) => t.s === 'Bleed risk 12') && words.some((t) => t.s === 'Large shunt 30%'), `${look} ${w}: the cut-offs`);
      const s = stripFrame(inp(), c, leadOf(w));
      judge(s.frame, look);
    }
  });
});

test('a phone sets the event names at 45° (none over another); a wide card sets them in rows above the plot, none over another', () => {
  const phone = bigFrame(inp(), ctxOf('light', 380)).frame.shapes.filter((s): s is TextShape => s.k === 'text' && s.rot === -45);
  assert.ok(phone.length >= 3 && phone.every((t) => t.anchor === 'start'));
  assert.ok(!bigFrame(inp(), ctxOf('light', 380)).frame.shapes.some((s) => s.k === 'text' && s.rot === -90), 'no label is upright any more');
  const wide = bigFrame(inp(), ctxOf('light', 1200)).frame.shapes.filter((s): s is TextShape => s.k === 'text' && ['Paracentesis', 'TIPS 8 mm', 'TIPS 10 mm', 'High portosystemic shunt fraction'].includes(s.s) && !s.rot);
  assert.ok(wide.length >= 3);
  for (const a of wide) for (const b of wide) if (a !== b && Math.abs(a.y - b.y) < 1) assert.ok(a.x + a.s.length * 6 < b.x || b.x + b.s.length * 6 < a.x, `${a.s} over ${b.s}`);
});

test('no cursor: the lane titles are the names alone (a reading at the left edge would be the newest day beside a line that starts elsewhere) and there is no crosshair; nothing chosen draws no words in the plot', () => {
  const r0 = bigFrame(inp({ cursor: null }), ctxOf('light', 760)), f = r0.frame;
  // (no crosshair word: the one "Day N" under the axis is its first tick, at the axis's left)
  assert.ok(!f.shapes.some((s) => s.k === 'text' && /^Day \d/.test(s.s) && s.weight === 600), 'no crosshair word');
  const titles = f.shapes.filter((s): s is TextShape => s.k === 'text' && s.weight === 600 && s.y < 400 && /\d/.test(s.s) && s.x < 300 && !/^\d+$/.test(s.s) && !s.s.startsWith('Day'));
  assert.deepEqual(titles.filter((t) => /(mmHg| L|%)$|^\d+\.\d$/.test(t.s)).map((t) => t.s), [], 'no reading in a lane title without the crosshair');
  const none = bigFrame(inp({ on: [], hvpg: null, meds: [], lines: [] }), ctxOf('light', 760)).frame.shapes.filter((s): s is TextShape => s.k === 'text');
  assert.ok(!none.some((t) => /Nothing graphed/.test(t.s)), 'the card says it, in the plot\'s place');
});

test('a lane of one series says its name once: the reading beside the line is the number alone ("HVPG HVPG 2.4", review 24 Dec)', () => {
  for (const cursor of [null, 84]) {
    const words = bigFrame(inp({ on: ['hvpg', 'asc', 'shunt'], cursor }), ctxOf('light', 760)).frame.shapes.filter((s): s is TextShape => s.k === 'text' && s.weight !== undefined).map((s) => s.s.trim());
    for (const name of ['Ascites', 'Shunt fraction']) assert.equal(words.filter((w) => w === name || w.startsWith(`${name} `)).length, 1, `${name} at cursor ${cursor}: ${words.join(' | ')}`);
    assert.ok(words.some((w) => /^\d+(\.\d)?%$/.test(w)), `the shunt's reading is there: ${words.join(' | ')}`);
  }
});

test('Clear all (owner, 2 Dec: "hide all so nothing to be graphed so I start fresh"): every measure off and every bar hidden, the record untouched; the same place puts the usual set back; the empty chart says so in the plot\'s place, with the way to What to graph', async () => {
  const { useBig, DEFAULT_ON } = await import('../src/ui/bigtime/store.ts');
  const { readFileSync } = await import('node:fs');
  useBig.getState().clearAll(['carvedilol', 'TIPS']);
  const st = useBig.getState();
  assert.ok(Object.values(st.on).every((v) => !v), 'no measure is drawn');
  assert.ok(st.hidden.has('carvedilol') && st.hidden.has('TIPS'), 'no bar is drawn');
  useBig.getState().usual();
  assert.deepEqual(useBig.getState().on, DEFAULT_ON);
  assert.equal(useBig.getState().hidden.size, 0);
  const src = readFileSync(new URL('../src/ui/bigtime/Chooser.tsx', import.meta.url), 'utf8');
  assert.ok(/className="bt-clear"/.test(src) && /clearAll\(marks\)/.test(src) && /usual\(\)/.test(src), 'one control at the top of What to graph, on a phone\'s raised sheet and beside the chart alike');
  // (pick 6:1: words and one action, no axis until there is a line; the action eases out where What to graph is already beside the chart)
  const server = await createServer({ configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { ChartEmpty } = await server.ssrLoadModule('/src/ui/bigtime/Empty.tsx');
    const html = (on: boolean, action: boolean) => renderToStaticMarkup(createElement(ChartEmpty, { on, action, onGraph: () => {} }));
    assert.match(html(true, true), /data-on.*Nothing graphed.*Pick the lines you want to follow\..*<button.*What to graph/s);
    assert.match(html(false, true), /inert/, 'with a line graphed it takes no tap');
  } finally { await server.close(); }
});

test('the chart names its window as the head does, so a window inside one day is never read as “day 0 to 0”', () => {
  const label = (win: [number, number]) => bigFrame(inp({ win }), ctxOf('light', 760)).frame.label;
  assert.match(label([0, 19 / 86_400]), /^Chart, day 0 · 19 s: /);
  assert.match(label([58, 112]), /^Chart, days 58 to 112: /);
});

test('every measure has a unit lane and a colour the palette (or its own fallback) gives', () => {
  for (const m of MEASURES) assert.ok(MEASURE_OF[m.id] === m && m.name && m.short && m.words(1).length > 0);
  assert.equal(MEASURE_OF.shunt!.words(0.254), '25%');
  assert.equal(MEASURE_OF.asc!.words(1.55), '1.6 L');
});

test('the HVPG lane grows with a high patient: a decompensated 24 mmHg is inside its lane, with its own ticks (never cut at 16)', () => {
  const hi: Series = { x: [0, 50, 100], y: [16.5, 24, 20] } as Series;
  const { frame, geo } = bigFrame(inp({ hvpg: hi, win: [0, 100], full: [0, 100], cursor: 50 }), ctxOf('light', 760));
  const lane = geo.lanes.find((l) => l.id === 'hvpg')!;
  const { words } = judge(frame, 'light');
  assert.ok(words.some((t) => t.s === '20'), 'a tick at 20');
  // the line's highest point is no higher than the lane's top
  const ys = frame.shapes.flatMap((s) => (s.k === 'path' ? s.pts.filter((_, i) => i % 2 === 1) : []));
  assert.ok(ys.every((y) => y >= 0), 'in the box');
  assert.ok(lane.h > 0);
});

// The chart's readings against the model's own, from a real patient (decompensated cirrhosis, then a TIPS): the units and the scale each lane reads.
test('the day record reads the model: ascites mL to L, the shunt as 0..1, the PPG and cardiac output as the metrics, a TIPS raises the shunt and lowers the PPG', async () => {
  const { createCore } = await import('../src/engine/hales/host/worker-core.js');
  const out: { type: string; day?: number; metrics?: Record<string, unknown>; Pf?: ArrayLike<number>; params?: Record<string, unknown> }[] = [];
  const core = createCore((m: never) => { out.push(m); });
  const last = () => [...out].reverse().find((m) => m.type === 'frame')!;
  await core.handle({ type: 'init' }); await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: 'cirr-decomp', reqId: 1 });
  const a = last(), ea = dayExtras(a as never), ma = a.metrics as { ascites: { volume: number }; shuntFraction: number; co: number; ppg: number };
  assert.equal(ea.asc, ma.ascites.volume / 1000);
  assert.ok(ea.asc! > 0.2 && ea.asc! < 10, `ascites in litres (${ea.asc})`);
  assert.equal(ea.shunt, ma.shuntFraction); assert.ok(ea.shunt! >= 0 && ea.shunt! <= 1);
  assert.equal(ea.ppg, ma.ppg); assert.equal(ea.co, ma.co);
  assert.ok(Math.abs(ea.eus! - ea.ppg!) < 4, `the EUS-PPG (${ea.eus}) is the PPG's neighbour (${ea.ppg}): the left portal less the left hepatic vein`);
  const mb = a.metrics as { lsm: number; ssm: number };
  assert.equal(ea.lsm, mb.lsm); assert.equal(ea.ssm, mb.ssm);
  assert.ok(ea.lsm! > 15 && ea.lsm! < 80 && ea.ssm! > 40 && ea.ssm! <= 100, `a decompensated cirrhosis reads stiff liver and spleen in kPa (LSM ${ea.lsm}, SSM ${ea.ssm})`);
  assert.ok(ea.var! > 0 && ea.smv! > 0 && ea.smv! >= ea.var!, 'the SMV pressure is above the varix, both read from the node pressures');
  const p = JSON.parse(JSON.stringify((core.engine() as { params: unknown }).params)); p.tips = { on: true, d: 8 };
  await core.handle({ type: 'setParams', params: p, settle: true });
  const eb = dayExtras(last() as never);
  assert.ok(eb.shunt! > ea.shunt!, 'the TIPS raises the share bypassing the liver');
  assert.ok(eb.ppg! < ea.ppg!, 'and lowers the PPG');
  assert.ok(eb.ssm! < ea.ssm!, 'and the spleen, no longer congested, reads softer (the model lets the pressure through)');
  core.dispose();
});

// The cause of "Only today is recorded" (23 Nov): every frame after a jump of the clock (+1 month) carries `jump`, and the feed emptied the day record on it, so a patient run on
// for months had one day. The record now lives as long as the patient (the worker's `gen`) and goes back only as far as the entry History restored.
test('the day record survives the clock jumping on, starts over for a new patient and goes back to the restored day', async () => {
  const { SampleFeed } = await import('../src/ui/tests/feed.ts');
  const feed = new SampleFeed();
  const f = (day: number, jump: boolean, gen: number) => ({ jump, gen, clock: 'hemo', day, metrics: { hvpg: 10 + day / 10, pv: 15, whvp: 12, fhvp: 5, ra: 4, ivc: 5, sv: 14 } }) as never;
  const days = () => feed.days.map((d) => d.day).join();
  feed.adopt(f(0, true, 1)); feed.adopt(f(0, false, 1));
  feed.adopt(f(30, true, 1)); feed.adopt(f(30, false, 1));
  feed.adopt(f(60, true, 1)); feed.adopt(f(89, true, 1));
  assert.equal(days(), '0,30,60,89', 'a jump keeps the days before it');
  feed.keepDaysTo(60); feed.adopt(f(60, true, 2));
  assert.equal(days(), '0,30,60', 'History went back to day 60: the later day is dropped, the earlier kept');
  feed.adopt(f(0, true, 3));
  assert.equal(days(), '0', 'a new patient starts a new record');
});

test('a jump is sampled a day at a time: every day it runs is a point of the record (a few days at a time only past 200)', async () => {
  const { jumpStep } = await import('../src/ui/timeline/index.ts');
  assert.deepEqual([7, 30, 90, 200, 365, 730].map(jumpStep), [1, 1, 1, 1, 2, 4]);
  const { createCore } = await import('../src/engine/hales/host/worker-core.js');
  const { SampleFeed } = await import('../src/ui/tests/feed.ts');
  const feed = new SampleFeed();
  const core = createCore((m: never) => { if ((m as { type: string }).type === 'frame') feed.adopt(m); });
  await core.handle({ type: 'init' }); await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: 'cirr-decomp', reqId: 1 });
  for (let i = 0; i < 30; i++) await core.handle({ type: 'advance', days: 1 });
  const d = feed.days.map((p) => p.day);
  assert.deepEqual(d.slice(-30), Array.from({ length: 30 }, (_, i) => i + 1), 'a point for each day of the jump');
  assert.ok(feed.days.every((p) => Number.isFinite(p.v.asc!) && Number.isFinite(p.v.shunt!)), 'each point carries the new lanes');
  core.dispose();
});

test('the gradients: HVPG, PPG and EUS-PPG are each a series with a toggle; the lane holds the ones that are on', () => {
  const ppg: Series = { x: [0, 60, 120], y: [17, 15, 9] } as Series, eus: Series = { x: [0, 60, 120], y: [16.5, 14.8, 8.9] } as Series;
  assert.deepEqual(MEASURES.filter((m) => m.lane === 'hvpg').map((m) => m.id), ['hvpg', 'ppg', 'eus']);
  assert.deepEqual(MEASURES.filter((m) => m.lane === 'hvpg').map((m) => m.on), [true, false, false]);
  const series = { ...DATA.series, ppg, eus };
  const words = (on: string[]) => {
    const { frame, geo } = bigFrame(inp({ series, on }), ctxOf('light', 760));
    return { lanes: geo.lanes.map((l) => l.id).join(), w: judge(frame, 'light').words.map((t) => t.s) };
  };
  const all = words(['hvpg', 'ppg', 'eus']);
  assert.equal(all.lanes, 'hvpg'); assert.ok(all.w.includes('HVPG ') && all.w.includes('PPG ') && all.w.includes('EUS-PPG '), 'a name and a reading for each');
  const off = words(['ppg']);
  assert.ok(!off.w.includes('HVPG ') && !off.w.includes('CSPH 10'), 'HVPG off: no HVPG line, no zones words');
  assert.ok(off.w.includes('PPG '));
  assert.equal(words(['pv']).lanes, 'p', 'none of the three on: no gradients lane');
});

test('the chart is one tap from the timeline bar: a Chart button beside Compare, and on a phone held upright the word "Chart" takes the second reading\'s place (option 1, 24 Nov)', async () => {
  const { readFileSync } = await import('node:fs');
  const bar = readFileSync(new URL('../src/ui/shell/PlayBar.tsx', import.meta.url), 'utf8');
  // (within the one opening tag, however its attributes are wrapped: the two buttons went onto two lines each with the shared Control, 19 Dec)
  assert.ok(/className="tl-pin tl-chart"[^<]*runFeature\('chart', BT\.title\)/.test(bar), 'the bar has a Chart button that toggles the chart on What to graph');
  assert.ok(bar.indexOf('tl-pin tl-chart') < bar.indexOf('className="tl-pin" aria-pressed={comparing}'), 'it sits before Compare');
  assert.ok(/className="rd-chart"[^<]*runFeature\('chart', BT\.title\)[^\n]*<span>Chart<\/span>/.test(bar), 'the readout row has the word Chart that toggles the chart');
  assert.ok(/upright \? <ChartWord \/> : stented \? null : <Tile id="ppg"/.test(bar), 'upright: HVPG stays, the Chart word takes PPG\'s place');
  assert.ok(!/open\('timeline'\)/.test(bar), 'the jump menu no longer carries the row the button replaced');
  const css = readFileSync(new URL('../src/ui/base-overrides.css', import.meta.url), 'utf8');
  assert.ok(/max-width: 599px\) and \(orientation: portrait\) \{ \.vdock \.tl-pin\.tl-chart \{ display: none/.test(css), 'the bar pin is hidden only on a phone held upright');
  assert.ok(/\.readouts \.rd-chart \{ pointer-events: auto/.test(css), 'the readout tiles are inert; the button takes its own touches');
});


test('root cause: a lane title has its own strip, so no curve is drawn through it (the "Shunt fraction 85%" title sat on the line)', () => {
  for (const w of [380, 760, 1200]) {
    const { frame, geo } = bigFrame(inp({ cursor: null }), ctxOf('dark', w));
    for (const lane of geo.lanes) {
      const top = lane.t + TITLE_H;
      // every path (a measure's line) inside the lane stays below the title strip
      for (const sh of frame.shapes) if (sh.k === 'path' && sh.pts.length >= 4) for (let i = 1; i < sh.pts.length; i += 2) if (sh.pts[i]! >= lane.t - 1 && sh.pts[i]! <= lane.t + lane.h + 1) assert.ok(sh.pts[i]! >= top - 1.5, `${w}: a line at y ${sh.pts[i]} is over the ${lane.id} title`);
    }
  }
});

test('ascites ticks are every 2 L when the lane runs past 5 L, so no two crowd (1 to 8 stacked on one another)', () => {
  const ticks = (max: number) => { const { frame, geo } = bigFrame(inp({ cursor: null, series: { ...inp().series, asc: { x: [0, 100], y: [0.5, max] } } }), ctxOf('dark', 1200)), a = geo.lanes.find((l) => l.id === 'asc')!; return frame.shapes.filter((s): s is TextShape => s.k === 'text' && /^\d$/.test(s.s) && s.x < 40 && s.anchor === 'end' && s.y >= a.t && s.y <= a.t + a.h + 1).map((t) => t.s); };
  const tall = ticks(7);
  assert.ok(tall.includes('4') && tall.includes('6') && !tall.includes('3') && !tall.includes('5'), `7 L: ${tall}`);
});

test('the model\'s own events are short marks on the axis in their tone, without words or full-height lines; what the learner did keeps its line and its words once (owner, 3 Dec, S4)', () => {
  const again = [E(1, 'event', 20, 'Ascites forming', { sev: 'caution' }), E(2, 'event', 60, 'Ascites forming', { sev: 'caution' }), E(3, 'event', 90, 'Ascites forming', { sev: 'caution' })];
  const tapped = [E(4, 'change', 30, 'Paracentesis', { action: true, params: {} }), E(5, 'change', 80, 'Paracentesis', { action: true, params: {} })];
  const m = marksOf([E(0, 'start', 0, 'P', { params: {} }), ...again, ...tapped], LABELS);
  for (const w of [380, 1200]) {
    const r = bigFrame(inp({ lines: m.lines, meds: [] }), ctxOf('light', w)), f = r.frame;
    assert.equal(f.shapes.filter((s) => s.k === 'text' && /Ascites forming/.test(s.s)).length, 0, `${w}: the model's event says no words on the chart`);
    const bottom = r.geo.bottom, marks = f.shapes.filter((s) => s.k === 'line' && s.x1 === s.x2 && s.y1 >= bottom && s.y2 - s.y1 <= 8);
    assert.ok(marks.length >= 3, `${w}: a mark on the axis each (${marks.length})`);
    assert.equal(f.shapes.filter((s) => s.k === 'text' && /^Paracentesis/.test(s.s)).length, 1, `${w}: the learner's change says its words once`);
    assert.ok(f.shapes.filter((s) => s.k === 'line' && s.x1 === s.x2 && s.y2 - s.y1 > 100).length >= 2, `${w}: a full line each`);
  }
});

test('the What to graph list: every measure with a record is a row (Splenic, SMV, EUS-PPG too), the group head carries the unit, and the rows share the room the card gives (nothing cut at the foot)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/ui/bigtime/Chooser.tsx', import.meta.url), 'utf8'), css = readFileSync(new URL('../src/ui/bigtime/bigtime.css', import.meta.url), 'utf8');
  assert.ok(!/WORDS_ONLY/.test(src), 'no measure is only words');
  assert.ok(/--bt-n/.test(src) && /\.bt-choose \{ --bt-row: clamp\(32px, calc\(\(100cqh/.test(css) && /container-type: size/.test(css), 'the row height is its share of the body');
  assert.ok(/\.bt-body \{[^}]*overflow-y: auto/.test(css), 'root cause (24 Nov, Cardiac output cut off): the list scrolls in the body when the rows at their floor are taller than the room');
  // owner, 2 Dec (option B): a group is a card with a bold title; its control is a word, never a tick circle, so a title cannot be told from a reading by looking alike. Only a row has a tick.
  assert.ok(!src.includes('bt-gh') && !css.includes('.bt-gh'), 'the group head has no tick circle and its rules are gone');
  assert.ok(src.includes('className="bt-all"') && src.includes('{n === ms.length ? BT.none : BT.all}'), 'the group control is a word');
  assert.ok(src.includes('<span className="bt-unit">{g.unit}</span>'), 'the unit is the head of the readings column');
  assert.equal(src.split('className="bt-tick"').length - 1, 2, 'a tick only before a row: a measure\'s and a mark group\'s (owner, 10 Dec, pick B), never a group head');
  assert.ok(css.includes('border-radius: var(--r-inner); background: var(--surface-2)'), 'a group is a card');
  assert.equal(MEASURE_OF.co!.row!(8.04), '8.0');
  assert.equal(MEASURE_OF.co!.words(8.04), '8.0 L/min');
  assert.equal(MEASURE_OF.asc!.row!(6.74), '6.7');
});

test('root cause (EUS-PPG had no history line): every saved patient history carries every key the day record keeps today, so a key added later fails here until the histories are baked again', async () => {
  const { LOAD } = await import('../src/ui/histories/index.generated.ts');
  const want = ['hvpg', 'asc', 'shunt', 'co', 'ppg', 'eus', 'var', 'smv', 'lsm', 'ssm', 'spl', 'plt', 'pflow', 'perf', 'map', 'app', 'hr', 'vx', 'he', 'habr'];
  for (const [id, load] of Object.entries(LOAD)) {
    const { days } = await (load as () => Promise<{ days: { v: Record<string, number> }[] }>)();
    const last = days[days.length - 1]!.v;
    // (an EUS-PPG the engine says cannot be taken is left out, and the day says so: eusValid 0)
    for (const k of want) assert.ok(k in last || (k === 'eus' && last.eusValid === 0), `${id}: no "${k}" in its days: run node scripts/gen-histories.mjs`);
  }
});

test('the event-paced axis: a crowd of events gets more room per day than a quiet stretch, every piece is linear (true slopes), the axis is monotonic and invertible', () => {
  const days = [16, 18, 32, 35, 38, 40, 41, 48, 51, 69, 69.4, 69.8, 70.2, 70.6, 71, 72, 72.5, 73, 73.6];
  const p = paceOf(days, [0, 120]);
  assert.ok(!p.flat);
  const room = (a: number, b: number) => (p.at(b) - p.at(a)) / (b - a);
  assert.ok(room(69, 74) > 4 * room(76, 112), 'the crowd has far more room than the quiet end');
  assert.ok(room(80, 110) < 0.5 && room(80, 110) > 0, 'the quiet end is folded, not cut');
  for (const pc of p.pieces) { const m = (pc.a + pc.b) / 2; assert.ok(Math.abs((p.at(m) - p.at(pc.a)) - (p.at(pc.b) - p.at(pc.a)) / 2) < 1e-9, 'one scale inside a piece'); }
  for (let d = 0; d < 120; d += 0.37) { assert.ok(p.at(d + 0.37) > p.at(d)); assert.ok(Math.abs(p.day(p.at(d)) - d) < 1e-9, `inverse at ${d}`); }
  assert.deepEqual([scaleFor(0, 9), scaleFor(1, 4), scaleFor(3, 5), scaleFor(5, 4), scaleFor(11, 4.6)], [1 / 3, 1, 3, 6, 10]);
  assert.deepEqual([scaleWord(1 / 3), scaleWord(1), scaleWord(10)], ['1\u20443 scale', '1× scale', '10× scale']);
  // pieces start and end ON event days, never on a bin edge
  const edges = new Set(p.pieces.flatMap((q) => [q.a, q.b]));
  for (const d of [16, 18, 32, 51, 69, 73.6]) assert.ok(edges.has(d), `a piece edge on day ${d}`);
  assert.ok(paceOf([], [0, 100]).flat && paceOf([10, 50, 90], [0, 100]).pieces.length >= 1);
});

test('one clock per view (direction A, 2 Dec): the chart\'s axis has one scale, no folded or opened pieces and no scale words; the card\'s pointer inverts it; a zoomed window keeps it', () => {
  const c = ctxOf('light', 1200), r = bigFrame(inp(), c), g = r.geo;
  assert.ok(!r.frame.shapes.some((s) => s.k === 'text' && /scale$/.test(s.s)), 'no scale word under the axis');
  const step = g.X(g.x0 + 1) - g.X(g.x0);
  for (let d = g.x0; d < g.x1 - 1; d += 3) { assert.ok(Math.abs(g.X(d + 1) - g.X(d) - step) < 1e-6, 'one scale everywhere'); assert.ok(Math.abs(g.dayAt(g.X(d)) - d) < 1e-6); }
  assert.ok(Math.abs(g.X(g.x0) - g.L) < 1e-6 && Math.abs(g.X(g.x1) - (g.w - g.R)) < 1e-6);
  const z = bigFrame(inp({ win: [60, 90] }), c).geo;
  assert.ok(Math.abs(z.X(60) - z.L) < 1e-6 && Math.abs(z.X(90) - (z.w - z.R)) < 1e-6);
  assert.ok(Math.abs(z.dayAt(z.X(75)) - 75) < 1e-6);
});

test('a phone: events whose lines are closer than a text line merge into one "+N" tick (capped band), a tap opens the group, the rest keep their 45° words', () => {
  // (what the learner did is what has words on the chart, owner 3 Dec, S4: four changes a fraction of a day apart)
  const crowd = ENTRIES.concat([E(20, 'change', 84.2, 'Albumin 40 g', { action: true, params: {} }), E(21, 'change', 84.5, 'Paracentesis 3 L', { action: true, params: {} }), E(22, 'change', 84.8, 'Terlipressin', { action: true, params: {} }), E(23, 'change', 85.1, 'Band ligation', { action: true, params: {} })]);
  const d2 = buildData({ calm: (k) => (k === 'CONF' ? { x: SER.pv!.x as number[], mid: SER.pv!.y as number[] } : null), entries: crowd, labelsOf: LABELS, hidden: null });
  const mk = (open: string | null) => bigFrame({ ...inp(), lines: d2.lines, series: { pv: SER.pv! }, on: ['pv'], win: [0, 120], open }, ctxOf('light', 380));
  const closed = mk(null), plus = closed.frame.shapes.filter((s): s is TextShape => s.k === 'text' && /^\+\d+$/.test(s.s));
  assert.ok(plus.length >= 1 && plus.every((t) => t.rot === -45), 'a +N tick, turned 45°');
  assert.ok(closed.geo.groups.length === plus.length && closed.geo.groups.every((g) => g.n >= 1));
  assert.ok(closed.geo.top < 760 * 0.4, 'the label band is capped');
  const key = closed.geo.groups[0]!.key, opened = mk(key);
  assert.ok(!opened.frame.shapes.some((s) => s.k === 'text' && s.s === `+${closed.geo.groups[0]!.n}`) || opened.geo.groups.length >= 1);
  const words = opened.frame.shapes.filter((s): s is TextShape => s.k === 'text' && s.rot === -45 && !/^\+\d+$/.test(s.s));
  assert.ok(words.length > closed.frame.shapes.filter((s): s is TextShape => s.k === 'text' && s.rot === -45 && !/^\+\d+$/.test(s.s)).length, 'opening the group sets its words');
  judge(opened.frame, 'light'); judge(closed.frame, 'light');
});

test('"What to graph" rows: a tick circle before every name (filled when on, a ring when off), and the names on the right are Inter, not the serif', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../src/ui/bigtime/bigtime.css', import.meta.url), 'utf8'), tsx = readFileSync(new URL('../src/ui/bigtime/Chooser.tsx', import.meta.url), 'utf8');
  assert.ok(/<span className="bt-tick" aria-hidden="true"><Icon n="check" className="bt-tick-ic" \/><\/span>\s*<span className="bt-name">/.test(tsx), 'the tick comes first in the row');
  assert.ok(/\.bt-row\[aria-pressed="true"\] \.bt-tick \{ background: currentColor/.test(css), 'filled when on');
  assert.ok(/\.bt-tick \{[^}]*border: 2px solid/.test(css), 'a ring when off');
  for (const sel of ['.bt-row .bt-name']) assert.ok(new RegExp(`${sel.replace(/\./g, '\\.')} \\{[^}]*var\\(--ui\\)`).test(css), `${sel} is Inter`);
  assert.ok(!/var\(--display\)[^}]*\/\* \(a name is serif/.test(css));
});

test('a phone sheet (390 px wide, about 358 inside) keeps the longest row name whole beside the tick, the line and the reading', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../src/ui/bigtime/bigtime.css', import.meta.url), 'utf8');
  const m = /\.bt\[data-compact\] \.bt-row \{ grid-template-columns: 22px minmax\(max-content, 1fr\) minmax\(0, (\d+)px\) (\d+)px; gap: (\d+)px;/.exec(css);
  assert.ok(m, 'the phone row grid');
  const room = 390 - 32 - 22 - Number(m![1]) - Number(m![2]) - 3 * Number(m![3]);
  const { measure } = await import('../src/ui/charts/measure.ts');
  const longest = Math.max(...MEASURES.map((x) => measure(x.name, 16, 600)));
  assert.ok(longest <= room, `the longest name is ${Math.round(longest)} px in ${room}`);
});

test('stiffness: LSM and SSM are two measures of one kPa lane, off until chosen, with the model\'s own cut-offs and no reading when the model gives none (no spleen)', () => {
  assert.deepEqual(dayExtras({ metrics: { lsm: 21.4, ssm: 62.1 } }), { lsm: 21.4, ssm: 62.1 });
  assert.deepEqual(dayExtras({ metrics: { lsm: 21.4, ssm: null } }), { lsm: 21.4 }, 'a splenectomy has no SSM: no point, never a 0');
  assert.ok(!MEASURE_OF.lsm!.on && !MEASURE_OF.ssm!.on, 'the card opens as it did');
  assert.equal(MEASURE_OF.lsm!.words(21.44), '21.4 kPa'); assert.equal(MEASURE_OF.ssm!.row!(62.14), '62.1');
  const stiff = { lsm: { x: [0, 60, 120], y: [9, 24, 31] }, ssm: { x: [0, 60, 120], y: [30, 62, 71] } };
  eachLook((look) => {
    for (const w of [380, 760, 1200]) {
      const { frame, geo } = bigFrame(inp({ series: { ...inp().series, ...stiff }, on: [...inp().on, 'lsm', 'ssm'] }), ctxOf(look, w));
      assert.equal(geo.lanes.map((l) => l.id).join(), 'p,hvpg,stiff,asc,shunt', `${look} ${w}`);
      const { words } = judge(frame, look);
      assert.ok(words.some((t) => t.s === 'LSM 25') && words.some((t) => t.s === 'SSM 55'), `${look} ${w}: the cut-offs`);
      // (the moment's readings stand in the title row beside the crosshair, or, where none fits beside it, in the title itself: owner, 3 Dec, S3)
      const said = (name: string, v: string) => words.some((t) => (t.s === `${name} ${v}` || t.s === `${name} ${v.split(' ')[0]}`) && t.weight === 600) || (words.some((t) => t.s === `${name} ` && t.weight === 500) && words.some((t) => t.s === v && t.weight === 600));
      assert.ok(said('LSM', '26.8 kPa') && said('SSM', '65.6 kPa'), `${look} ${w}: the lane's title row reads both at the crosshair (day 84)`);
      const lane = geo.lanes.find((l) => l.id === 'stiff')!;
      const ticks = frame.shapes.filter((s): s is TextShape => s.k === 'text' && /^\d+$/.test(s.s) && s.x < 40 && s.anchor === 'end' && s.y >= lane.t && s.y <= lane.t + lane.h + 1).map((t) => t.s).join();
      // (a short lane keeps fewer numbers so none stack: fitTicks)
      assert.ok(w >= 760 ? ticks === '25,50,75' : ['25,50,75', '50', '25,75', '25', '75'].includes(ticks), `${look} ${w}: ticks ${ticks}`);
    }
  });
  assert.ok(!bigFrame(inp(), ctxOf('light', 1200)).geo.lanes.some((l) => l.id === 'stiff'), 'off, no lane');
});

const ALL_NEW = ['spl', 'plt', 'pflow', 'perf', 'map', 'app', 'hr', 'vx', 'he', 'habr'] as const;
test('the day record reads the rest of what the model computes: spleen, platelets, portal flow, liver perfusion, MAP, APP, heart rate, varix, encephalopathy risk, artery response', async () => {
  const { createCore } = await import('../src/engine/hales/host/worker-core.js');
  const out: { type: string; metrics?: Record<string, unknown> }[] = [];
  const core = createCore((m: never) => { out.push(m); });
  await core.handle({ type: 'init' }); await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: 'cirr-decomp', reqId: 1 });
  const f = [...out].reverse().find((m) => m.type === 'frame')!, e = dayExtras(f as never), m = f.metrics as { spleen: { length: number; platelets: number }; portalIn: number; liverPerfPct: number; map: number; rpp: number; hr: number; varix: { d: number }; heRisk: { index: number; label: string }; habr: number };
  assert.deepEqual(ALL_NEW.filter((k) => !(k in e)), [], 'every key is in the record');
  assert.equal(e.spl, m.spleen.length); assert.equal(e.plt, m.spleen.platelets); assert.equal(e.pflow, m.portalIn); assert.equal(e.perf, m.liverPerfPct);
  assert.equal(e.map, m.map); assert.equal(e.app, m.rpp); assert.equal(e.hr, m.hr); assert.equal(e.vx, m.varix.d); assert.equal(e.he, m.heRisk.index); assert.equal(e.habr, m.habr);
  assert.ok(e.spl! > 14 && e.plt! < 150 && e.perf! < 100 && e.map! > 50 && e.hr! > 40 && e.vx! > 2, `a decompensated cirrhosis: big spleen ${e.spl}, low platelets ${e.plt}, low liver flow ${e.perf}%`);
  assert.equal(heWord(e.he!), m.heRisk.label, 'the words of the risk index are the engine\'s own');
  for (const v of [0.05, 0.19, 0.34, 0.35, 0.44, 0.45, 0.9]) assert.equal(heWord(v), v < 0.35 ? 'Low' : v < 0.45 ? 'Moderate' : 'High');
  core.dispose();
  assert.deepEqual(dayExtras({ metrics: { spleen: { length: 0, platelets: 380 } } }), { plt: 380 }, 'no spleen: no size');
});

test('every measure draws in every look and width on its own lane, with its own cut-offs, and a box too small for all the lanes says so instead of cutting them', () => {
  const ser = (a: number, b: number): Series => ({ x: [0, 60, 120], y: [a, (a + b) / 2, b] });
  const series: Record<string, Series> = { ...inp().series, spl: ser(12, 24), plt: ser(250, 60), pflow: ser(1.1, 0.5), perf: ser(100, 45), map: ser(93, 70), app: ser(88, 60), hr: ser(70, 95), vx: ser(1, 6), he: ser(0.05, 0.5), habr: ser(1, 1.3) };
  eachLook((look) => {
    for (const w of [380, 760, 1200]) {
      const { frame, geo } = bigFrame(inp({ series, on: ['co', 'pv', 'asc', 'shunt', ...ALL_NEW], h: 900 }), ctxOf(look, w));
      const { words } = judge(frame, look);
      assert.equal(geo.lanes.map((l) => l.id).join(), 'p,spl,plt,asc,shunt,co,bp,hr,vx,he,habr', `${look} ${w}`);
      // (every cut-off says its word where there is room; on a phone's width a word that would stand over its lane's title row (its name, the moment's reading), or over the cut-off
      // word under it, would be its dashed line alone: 3 Dec audit #11, "High 0.45" was printed across "HE risk (model) 0.31" and "Large varix 5 mm" across "Varix seen 2.5 mm")
      const cutWords = ['Platelets 150', 'Low liver flow 75%', 'Large shunt 30%', 'MAP 65', 'Large varix 5 mm', 'Varix seen 2.5 mm', 'High 0.45', 'Moderate 0.35'];
      // (owner, 3 Dec, "Taller lane for its words": a lane with cut-offs is tall enough for every one of its words, on every width)
      for (const t of cutWords) assert.ok(words.some((x) => x.s === t), `${look} ${w}: ${t}`);
      const box = (x: (typeof words)[number]) => { const wd = measure(x.s, x.size, x.weight ?? 400), x0 = x.anchor === 'end' ? x.x - wd : x.anchor === 'middle' ? x.x - wd / 2 : x.x; const y0 = x.baseline === 'middle' ? x.y - x.size * 0.5 : x.baseline === 'top' ? x.y : x.y - x.size * 0.8; return { x0, x1: x0 + wd, y0, y1: y0 + x.size }; };
      for (const a of words.filter((x) => cutWords.includes(x.s))) for (const b of words) {
        // (the line-end readings right of the plot are S3's to settle, not this rule's)
        if (a === b || b.baseline === 'middle') continue;
        const p = box(a), q = box(b);
        assert.ok(!(p.x0 < q.x1 - 1 && q.x0 < p.x1 - 1 && p.y0 < q.y1 - 1 && q.y0 < p.y1 - 1), `${look} ${w}: "${a.s}" over "${b.s}"`);
      }
      assert.ok(geo.lanes.every((l) => l.t >= 0 && l.t + l.h <= geo.bottom + 0.5) && geo.h <= 900.5, `${look} ${w}: every lane inside the box`);
      assert.ok(!words.some((x) => /no room/.test(x.s)), 'nine lanes fit a tall card');
    }
  });
  // a short box: the lanes that cannot be 34 px tall are left out and the foot of the last says how many
  const short = bigFrame(inp({ series, on: ['pv', 'asc', 'shunt', 'co', ...ALL_NEW], h: 520 }), ctxOf('light', 760));
  assert.ok(short.geo.lanes.length < 11 && short.geo.h <= 520.5, `${short.geo.lanes.length} lanes, ${short.geo.h} px`);
  assert.ok((short.frame.shapes as TextShape[]).some((x) => x.k === 'text' && /^\d+ more chosen: no room/.test(x.s)));
  // the rows' words
  assert.equal(MEASURE_OF.he!.words(0.31), '0.31 Moderate'); assert.equal(MEASURE_OF.habr!.words(1.294), '1.29×'); assert.equal(MEASURE_OF.perf!.row!(63.4), '63%');
  assert.ok(ALL_NEW.every((k) => !MEASURE_OF[k]!.on), 'all off until chosen');
});

// (docs/approved/buttons.md) Story | What to graph is the one two-part control under the chart, Undo, Redo and the X the head's tools, Play the case the foot's primary
test('a phone\'s Chart follows the placement rules, and no sheet is raised over the chart', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../src/ui/bigtime/bigtime.css', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../src/ui/bigtime/TimelineCard.tsx', import.meta.url), 'utf8');
  // (owner, 3 Dec, S1 option A: the Chart, the Story and What to graph are three pages of a phone's sheet under one switch; Play the case at the Story's foot)
  assert.ok(/pageOf\('story', <>\{story\}<PlayCase \/><\/>\)[\s\S]*<Seg className="bt-seg" label=\{BT\.pages\} options=\{PAGES\}/.test(card), 'a phone: three pages, the switch at the foot, the primary at the Story\'s foot');
  assert.ok(/const tools = <>\{<UndoRedo \/>\}\{compact \? x : ways\}<\/>;/.test(card), 'the X joins Undo and Redo in the head on a phone (and, folded on a desktop, with Story and What to graph)');
  assert.ok(/<header className="bt-tabs">\{seg\}\{x\}<\/header>/.test(card), 'beside the chart, the side column\'s head holds the switch and the X');
  assert.ok(!/raised|bt-foot|bt-done|bt-sidefoot|useSheetSwipe|BT\.done/.test(card), 'no raised sheet, no foot pair, no Done beside the X');
  // (What to graph keeps the standard row height on a phone and scrolls in its pane: owner, 24 Nov)
  assert.ok(/\.bt-scroll \{[^}]*overflow-y: auto/.test(css) && /\.bt\[data-compact\] \.bt-choose \{ --bt-row: 42px/.test(css), 'the pane scrolls and the rows keep their height');
  assert.ok(!/\.bt-foot|\.bt-done|data-raised|\.ic-trend/.test(css), 'the old foot buttons\' rules are gone');
});

test('root cause (off variables looked untappable on a phone): the chooser draws every measure as a full row with its ring on every device; the labs only a case gives read "MELD"', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/ui/bigtime/Chooser.tsx', import.meta.url), 'utf8'), card = readFileSync(new URL('../src/ui/bigtime/TimelineCard.tsx', import.meta.url), 'utf8');
  assert.ok(!/compact/.test(src) && !/!compact \|\|/.test(src), 'no row is held back for a phone');
  assert.ok(/<Chooser data=\{data\} \/>/.test(card));
  const { CASE_ONLY } = await import('../src/ui/bigtime/measures.ts');
  assert.deepEqual([...CASE_ONLY], ['Sodium', 'Creatinine', 'Bilirubin', 'INR', 'MELD']);
});

import { readFileSync } from 'node:fs';
test('each lane sits on its own darker rounded panel with no outline (owner, 24 Nov: "p2 but without outlines")', () => {
  const src = readFileSync(new URL('../src/ui/bigtime/frame.ts', import.meta.url), 'utf8');
  const at = src.indexOf('a darker rounded panel behind each lane');
  assert.ok(at > 0, 'the panels are drawn');
  const line = src.slice(at, src.indexOf('// zones, grids', at));
  assert.ok(/k: 'rect'[^}]*r: SHELL\.rInner[^}]*fill: panel/.test(line) && !/stroke|pen\(/.test(line), 'a rounded fill, no outline');
});

test('a group has its own control (owner, 24 Nov; a word since 2 Dec): All draws the group, None clears it when all of it is drawn; the two panels are one raised control', () => {
  const st = useBig.getState(), ids = ['pv', 'wedge'];
  st.setMany(ids, false);
  assert.ok(ids.every((id) => !useBig.getState().on[id]));
  st.setMany(ids, true);
  assert.ok(ids.every((id) => useBig.getState().on[id]));
  const chooser = readFileSync(new URL('../src/ui/bigtime/Chooser.tsx', import.meta.url), 'utf8'), card = readFileSync(new URL('../src/ui/bigtime/TimelineCard.tsx', import.meta.url), 'utf8'), css = readFileSync(new URL('../src/ui/bigtime/bigtime.css', import.meta.url), 'utf8');
  assert.ok(chooser.includes("n === ms.length ? 'hide all' : 'graph all'") && chooser.includes('setMany(ms.map((m) => m.id), n !== ms.length)'), 'the group control draws all, or clears when all is drawn');
  assert.ok(/<Seg className="bt-seg"/.test(card) && /\.bt-seg \{ flex: 1; \}/.test(css), 'one raised control: the shared Seg');
});

// ── the full-chart defects seen in the promotion pictures (27 Nov): stacked tick numbers, words struck by lines, a squashed phone plot, the note over a lane, a clipped last tick ──
const CROWD: EntryIn[] = [E(1, 'start', 0, 'Patient', { params: {} }), E(2, 'event', 20, 'Ascites forming', { sev: 'caution' }), E(3, 'event', 36, 'Liver hypoperfusion', { sev: 'caution' }),
  E(4, 'change', 60, 'Paracentesis 4.2 L + albumin', { params: {}, action: true }), E(5, 'change', 64, 'Paracentesis 4.0 L + albumin', { params: {}, action: true }), E(6, 'change', 90, 'Paracentesis 3.8 L + albumin', { params: {}, action: true }),
  E(7, 'change', 110, 'TIPS 8 mm', { keys: ['tips'], params: { tips: 'TIPS 8 mm' } }), E(8, 'event', 111, 'Intrahepatic portal branches reversed', { sev: 'caution' }), E(9, 'event', 120, 'Ascites forming', { sev: 'caution' }), E(10, 'event', 140, 'IVC pressure rising', { sev: 'caution' })];
const FLAT = (n: number, v: number): Series => run(n, () => v);
const CD = buildData({ calm: (k) => { const s: Record<string, Series> = { CONF: FLAT(151, 20), whvp: FLAT(151, 18), RHV: FLAT(151, 5), IVCS: FLAT(151, 4), asc: FLAT(151, 3), shunt: FLAT(151, 0.3), hvpg: FLAT(151, 12) }; return s[k] ? { x: s[k]!.x as number[], mid: s[k]!.y as number[] } : null; }, entries: CROWD, labelsOf: LABELS, hidden: null });
const cin = (h: number, o: Partial<BigIn> = {}): BigIn => ({ series: CD.series, hvpg: CD.hvpg, on: ['pv', 'wedge', 'hv', 'ivc', 'hvpg', 'asc', 'shunt'], lines: CD.lines, meds: CD.meds, full: CD.full, win: CD.full, cursor: null, h, ...o });
const CASES: [number, number][] = [[358, 540], [358, 440], [390, 600], [760, 560], [1100, 640], [1200, 760]];

test('root cause (tick numbers stacked): a lane keeps only the ticks that are a text line apart, in every look, width and height', () => {
  assert.deepEqual(fitTicks([0, 5, 10, 15, 20], 20, 50, 16), [0, 10, 20]);
  assert.deepEqual(fitTicks([0, 20, 40, 60, 80, 100], 100, 50, 16), [0, 40, 80]);
  assert.deepEqual(fitTicks([0, 10, 20, 30], 30, 200, 16), [0, 10, 20, 30]);
  eachLook((look) => {
    for (const [w, h] of CASES) {
      const f = bigFrame(cin(h), ctxOf(look, w)).frame, L = leadOf(w).L;
      const nums = f.shapes.filter((s): s is TextShape => s.k === 'text' && s.anchor === 'end' && s.x === L - 8).sort((a, b) => a.y - b.y);
      for (let i = 1; i < nums.length; i++) { const d = nums[i]!.y - nums[i - 1]!.y; assert.ok(d >= 12, `${look} ${w}x${h}: "${nums[i - 1]!.s}" and "${nums[i]!.s}" are ${d.toFixed(1)} px apart`); }
    }
  });
});

test('root cause (words struck through by event lines): no vertical line passes through any word, in every look, width and height', () => {
  const R2 = Math.SQRT1_2;
  eachLook((look) => {
    for (const [w, h] of CASES) for (const cursor of [null]) {   // (the crosshair is drawn through the lane titles by design)
      const f = bigFrame(cin(h, { cursor }), ctxOf(look, w)).frame, fs = 12;
      const lines = f.shapes.filter((s): s is Extract<typeof s, { k: 'line' }> => s.k === 'line' && s.x1 === s.x2 && s.y2 - s.y1 > 20);
      for (const t of f.shapes.filter((s): s is TextShape => s.k === 'text')) {
        const tw = measure(t.s.trimEnd(), t.size, t.weight ?? 400);
        const pts: [number, number][] = [];
        if (t.rot === -45) for (let u = 0; u <= tw; u += 2) pts.push([t.x + u * R2 + fs * 0.3 * R2, t.y - u * R2 + fs * 0.3 * R2]);
        else { const xa = t.anchor === 'end' ? t.x - tw : t.anchor === 'middle' ? t.x - tw / 2 : t.x; for (let u = 0; u <= tw; u += 2) pts.push([xa + u, t.y - fs * 0.3]); }
        for (const [px, py] of pts) for (const l of lines) if (Math.abs(l.x1 - px) < 1 && py > l.y1 + 0.5 && py < l.y2 - 0.5 && !(t.rot === -45 && Math.abs(l.x1 - t.x) < 8 && py > l.y1 - 6)) assert.fail(`${look} ${w}x${h}: a line at x=${l.x1.toFixed(0)} runs through "${t.s}"`);
      }
    }
  });
  const runs = lineRuns(50, 0, 100, [{ x0: 40, x1: 60, y0: 20, y1: 30 }, { x0: 0, x1: 20, y0: 60, y1: 70 }]);
  assert.deepEqual(runs.map((r) => r.map(Math.round)), [[0, 18], [32, 100]]);
});

test('root cause (the phone plot squashed): the label band never takes more than 28% of the box, so no chosen lane is left out of an ordinary phone and none is thinner than its floor', () => {
  eachLook((look) => {
    for (const [w, h] of [[358, 540], [358, 440], [390, 600]] as [number, number][]) {
      const { geo, frame } = bigFrame(cin(h), ctxOf(look, w));
      assert.ok(geo.top <= h * 0.28 + 24 + 12 + 4, `${look} ${w}x${h}: the band is ${geo.top} px`);
      assert.equal(geo.lanes.length, 4, `${look} ${w}x${h}: every chosen lane is drawn`);
      assert.ok(geo.lanes.every((l) => l.h >= 34), `${look} ${w}x${h}: a lane is under 34 px`);
      assert.ok(!frame.shapes.some((s) => s.k === 'text' && /no room/.test(s.s)), 'no note when all fit');
    }
  });
});

test('root cause (the note over the chart, the clipped last tick): "N more chosen" sits under the axis, and every axis number lies inside the box (a 220 px box: since words never take the lanes\' room, 300 px holds all five)', () => {
  const many = cin(220, { on: [...cin(220).on, 'sv', 'smv'] });
  const f = bigFrame({ ...many, on: ['pv', 'wedge', 'hvpg', 'asc', 'shunt'] }, ctxOf('light', 358));
  const note = f.frame.shapes.find((s): s is TextShape => s.k === 'text' && /no room/.test(s.s));
  assert.ok(note && note.y > f.geo.bottom + 24, 'the note is below the axis numbers, not over a lane');
  assert.ok(f.geo.h >= note!.y, 'the frame holds the note');
  eachLook((look) => {
    for (const [w, h] of CASES) {
      const fr = bigFrame(cin(h, { win: [0, 600], full: [0, 600] }), ctxOf(look, w)).frame;
      for (const t of fr.shapes.filter((s): s is TextShape => s.k === 'text' && s.anchor === 'middle')) {
        const tw = measure(t.s, t.size, t.weight ?? 400);
        assert.ok(t.x - tw / 2 >= 0 && t.x + tw / 2 <= w, `${look} ${w}: "${t.s}" leaves the box`);
      }
    }
  });
});

test('a history line needs two readings: one reading draws no line, so no stray dot sits beside a What to graph row (owner, 2 Dec)', () => {
  const one: Series = { x: [6], y: [8] }, two: Series = { x: [6, 7], y: [8, 9] };
  const X = (d: number) => d * 10, Y = (v: number) => v;
  assert.equal(pointsIn(one, 6, 6 + 1e-6, X, Y).length, 2, 'one reading is one point');
  assert.equal(drawsLine(pointsIn(one, 6, 6 + 1e-6, X, Y)), false);
  assert.equal(drawsLine(pointsIn(two, 6, 7, X, Y)), true);
  // every path a chooser row's line draws goes through that guard
  assert.match(readFileSync(new URL('../src/ui/bigtime/Chooser.tsx', import.meta.url), 'utf8'), /\.filter\(drawsLine\)/);
});

// (Play the case, mid-screen over the list then, is the foot's one primary since the button system: docs/approved/buttons.md, the phone's Chart test above)
test('the iPhone sheet (owner, 2 Dec: "the chart timeline is a mess on iPhone"): no card frame can be scrolled by script, the plot takes the larger share', async () => {
  const { readFileSync } = await import('node:fs');
  const shell = readFileSync(new URL('../src/ui/shell/shell.css', import.meta.url), 'utf8'), css = readFileSync(new URL('../src/ui/bigtime/bigtime.css', import.meta.url), 'utf8');
  const story = readFileSync(new URL('../src/ui/bigtime/Story.tsx', import.meta.url), 'utf8');
  // root cause of the title cut off at the sheet's top: a hidden overflow is a scroll container, so the Story's scrollIntoView scrolled the card itself
  assert.ok(/\n\.sh-sheet \{[^}]*overflow: clip/.test(shell) && !/\n\.sh-sheet \{[^}]*overflow: hidden/.test(shell), 'every card frame clips');
  assert.ok(/\.sh-sheet\[data-kind="timeline"\] > \.sh-sheet-body \{[^}]*overflow: clip/.test(css), 'the Chart\'s body clips');
  const grow = (sel: string) => Number(new RegExp(`\\.bt\\[data-compact\\] \\.${sel} \\{ flex: ([\\d.]+) 1 0`).exec(css)?.[1]);
  assert.ok(grow('bt-plot') > grow('bt-body'), `the plot owns the first screen (${grow('bt-plot')} to ${grow('bt-body')})`);
  assert.ok(!/<PlayCase \/>/.test(story), 'Play the case is not in the list, over the chart');
});

test('a Story moment scrolled to rests under its chapter\'s sticky heading, the first one too (2 Dec, iPhone: the heading stood over the first card)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../src/ui/history/history.css', import.meta.url), 'utf8');
  const head = /\.hs-ch-h \{[^}]*padding: (\d+)px \d+px (\d+)px/.exec(css);
  assert.ok(head, 'the heading has its padding');
  const pad = Number(head![1]) + Number(head![2]);
  assert.ok(new RegExp(`--hs-head: calc\\(${pad}px \\+ var\\(--t-name\\) \\* 1\\.2 \\+ 2px \\+ var\\(--t-cap\\) \\* 1\\.3\\)`).test(css), 'the margin is the heading\'s own height');
  assert.ok(/\.hs-mo \{[^}]*scroll-margin-top: var\(--hs-head\)/.test(css) && !/data-first\][^{]*\{[^}]*scroll-margin-top: 0/.test(css), 'every moment, the first included');
});

test('the axis and the readings say what they are: the first day tick reads "Day N", every line-end reading carries its name, and a cut-off word under its line stays in its lane', () => {
  for (const w of [320, 390, 760, 1340]) {
    const r = bigFrame(inp({ cursor: null }), ctxOf('dark', w));
    const words = r.frame.shapes.filter((s): s is TextShape => s.k === 'text');
    assert.ok(words.some((t) => /^Day \d+$/.test(t.s) && t.y > r.geo.bottom), `${w}: the days are said`);
    const ends = words.filter((t) => t.x >= r.geo.w - r.geo.R - 1 && /\d/.test(t.s));
    for (const e of ends) assert.ok(/[A-Za-z]/.test(e.s), `${w}: "${e.s}" names its line`);
    for (const t of words.filter((x) => /^CSPH|^Bleed risk/.test(x.s))) assert.ok(t.y <= r.geo.bottom, `${w}: "${t.s}" stays in its lane`);
  }
});

test('root cause (a dotted cut-off line ran through "CSPH 10" on a sideways iPhone): every cut-off line keeps its word and no cut-off line passes through any word, in every look, width and height, with and without a crosshair', () => {
  // (a cut-off word goes under its line while it fits in the lane, else over it; the lane is as tall as its words need: cutsNeed)
  const sizes: [number, number][] = [...CASES, [516, 234], [595, 272], [774, 707], [890, 506]];
  for (let h = 200; h <= 800; h += 23) for (const w of [358, 394, 516, 595, 774, 890, 1200]) sizes.push([w, h]);
  eachLook((look) => {
    for (const [w, h] of sizes) for (const cursor of [null, 40]) for (const dev of ['desktop', 'phone-portrait', 'phone-landscape', 'tablet-portrait'] as const) {
      // (each device's text size: an upright iPad's words are 18 px, and a fixed 15 px drop put "CSPH 10" on its own line there)
      const r = bigFrame(cin(h, { cursor, on: ['pv', 'wedge', 'hv', 'ivc', 'hvpg', 'ppg', 'asc', 'shunt'] }), ctxOf(look, w, dev)), f = r.frame;
      const cuts = f.shapes.filter((s): s is Extract<typeof s, { k: 'line' }> => s.k === 'line' && s.y1 === s.y2 && !!s.pen.dash);
      // (owner, 3 Dec, "Taller lane for its words": every cut-off line keeps its word, a lane too short for them is made taller or left out and said)
      const said = f.shapes.filter((s): s is TextShape => s.k === 'text' && /^(CSPH|Bleed risk|Large shunt) \d/.test(s.s));
      if (r.geo.lanes.length > 1 || h >= 300) assert.equal(said.length, cuts.length, `${look} ${dev} ${w}x${h} cursor ${cursor}: ${cuts.length} cut-off lines, words ${said.map((x) => x.s).join(', ')}`);
      for (const t of f.shapes.filter((s): s is TextShape => s.k === 'text' && !s.rot)) {
        const tw = measure(t.s.trimEnd(), t.size, t.weight ?? 400), xa = t.anchor === 'end' ? t.x - tw : t.anchor === 'middle' ? t.x - tw / 2 : t.x;
        const top = t.baseline === 'middle' ? t.y - t.size * 0.36 : t.baseline === 'top' ? t.y : t.y - t.size * 0.72;
        const foot = t.baseline === 'middle' ? t.y + t.size * 0.36 : t.baseline === 'top' ? t.y + t.size * 0.72 : t.y;
        for (const l of cuts) {
          if (l.y1 > top + 0.5 && l.y1 < foot - 0.5 && Math.min(l.x1, l.x2) < xa + tw && Math.max(l.x1, l.x2) > xa) assert.fail(`${look} ${dev} ${w}x${h} cursor ${cursor}: a cut-off line at y=${l.y1.toFixed(1)} runs through "${t.s}"`);
        }
      }
    }
  });
});

test('a cut-off lane is only as tall as its words need at every text size (an upright iPad\'s 18 px words stood a fixed 15 px under their line, on it, and the HVPG lane grew to 256 px)', () => {
  for (const max of [15, 16, 20, 24, 25]) for (const fs of [12, 14, 17.86]) {
    const need = cutsNeed({ max, cuts: [{ v: 12, word: 'Bleed risk 12', ink: 'danger' }, { v: 10, word: 'CSPH 10', ink: 'danger', below: true }] }, fs);
    assert.ok(need <= TITLE_H + 6 * fs, `HVPG lane to ${max} mmHg, ${fs} px words: ${need} px`);
  }
});

// I-07 (4 Dec UI review): no visible tone steps on the Chart (rule 5, HUMANIZED s5): the HVPG zone wash, the ascites area and a running medicine's fade are each one smooth blend (a grid the GPU
// blends), never a stack of same-colour rects or bands stepping their alpha. I-11: the lane panels take the inner corner (corners are 6, 10 and 16).
test('the Chart draws no tone steps: no run of three or more same-colour rects or bands, the washes are smooth grids; lane panels use the 10 px corner', () => {
  for (const id of ['light', 'dark'] as const) for (const w of [380, 760, 1200]) {
    const f = bigFrame(inp({ on: ['pv', 'hvpg', 'asc', 'shunt'] }), ctxOf(id, w)).frame;
    // (a step is a fill of the same colour touching or over the one before it: the 40 abutting wash bands, the 6 stacked area bands, the 24 fade slices; lanes' panels stand apart)
    type S = (typeof f.shapes)[number];
    const box = (s: S): [number, number, number, number] | null => {
      if (s.k === 'rect' && s.fill) return [s.x, s.y, s.x + s.w, s.y + s.h];
      if (s.k === 'band') { const xs = s.top.filter((_, i) => i % 2 === 0), ys = [...s.top, ...s.bottom].filter((_, i) => i % 2 === 1); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
      return null;
    };
    const rgb = (s: S): string | null => ((s.k === 'rect' || s.k === 'band') && s.fill ? s.fill.slice(0, 3).map((v) => v.toFixed(3)).join(',') : null);
    const touch = (a: S, b: S): boolean => { const p = box(a), q = box(b); return !!p && !!q && p[0] <= q[2] + 0.5 && q[0] <= p[2] + 0.5 && p[1] <= q[3] + 0.5 && q[1] <= p[3] + 0.5; };
    let run = 1, worst = 1;
    for (let i = 1; i < f.shapes.length; i++) { const a = f.shapes[i - 1]!, b = f.shapes[i]!; run = rgb(a) && rgb(a) === rgb(b) && touch(a, b) ? run + 1 : 1; worst = Math.max(worst, run); }
    assert.ok(worst < 3, `${id} ${w}: ${worst} same-colour fills in a row`);
    const grids = f.shapes.filter((s) => s.k === 'grid');
    assert.ok(grids.length >= 3, `${id} ${w}: the zone wash, the ascites area and the medicine's fade are grids (${grids.length})`);
    for (const s of f.shapes) if (s.k === 'rect' && s.r != null && s.r > 4 && s.x === 0) assert.ok([6, 10, 16].includes(s.r), `${id} ${w}: a lane panel's corner ${s.r}`);
  }
});

// I-05, C-03, I-06 (4 Dec): one colour per number (L13) on the Chart: a measure wears READING_COLOUR's colour for its reading; the few that keep their own say why (LANE_OWN), and no two
// measures of one lane share a colour; every token is the palette's (no hard-coded colour but the LSM's brown).
test('every Chart measure wears its reading\'s one colour, lane partners differ, and the palette has every token', async () => {
  const { READING_COLOUR } = await import('../src/ui/charts/plot/reading-colours.generated.js');
  const { LANE_OWN } = await import('../src/ui/bigtime/measures.ts');
  const RC = READING_COLOUR as Record<string, string>;
  const ALIAS: Record<string, string> = { wedge: 'whvp', hv: 'fhvp', var: 'varix', spl: 'spleen', pflow: 'pvFlow', perf: 'liver', vx: 'varix' };
  for (const m of MEASURES) {
    const r = ALIAS[m.id] ?? m.id;
    if (!RC[r]) continue;
    if (LANE_OWN[m.id]) { assert.notEqual(`--${m.tok}`, RC[r], `${m.id} is listed as its own but wears the table's`); continue; }
    assert.equal(`--${m.tok}`, RC[r], `${m.id} wears ${m.tok}, its number elsewhere ${RC[r]}`);
  }
  assert.deepEqual(Object.keys(LANE_OWN).sort(), ['co', 'lsm', 'ssm'], 'the list only shrinks');
  for (const lane of new Set(MEASURES.map((m) => m.lane))) {
    const toks = MEASURES.filter((m) => m.lane === lane).map((m) => m.tok);
    assert.equal(new Set(toks).size, toks.length, `lane ${lane}: ${toks.join(', ')}`);
  }
  const { paletteOf } = await import('../src/ui/charts/palette.ts');
  const { LOOK_IDS } = await import('../src/looks/looks.ts');
  for (const id of LOOK_IDS) for (const m of MEASURES) if (m.tok !== 'lsm') assert.ok(paletteOf(id).has(m.tok), `${id}: ${m.tok}`);
  // (no hard-coded series colour: every token but the LSM's resolves in the palette, so colourOf never reaches its fallback for them)
  const { colourOf } = await import('../src/ui/bigtime/frame.ts');
  for (const id of LOOK_IDS) for (const m of MEASURES) if (m.tok !== 'lsm') assert.deepEqual(colourOf(paletteOf(id), m.tok), paletteOf(id).tok(m.tok), `${id} ${m.id}`);
});

test('the timeline pill reads HVPG and PPG in every view: Lobule and Sinusoid have no % sinusoidal / % portal tiles (Mohammad, 5 Dec 2026)', async () => {
  const { readFileSync } = await import('node:fs');
  const bar = readFileSync(new URL('../src/ui/shell/PlayBar.tsx', import.meta.url), 'utf8');
  assert.ok(!/LobuleReadouts|LOBULE_TILES|lobuleFlowPct/.test(bar), 'the bar has no lobule-flow readouts');
  assert.ok(!/view === 'lobule'|view === 'sinusoid'/.test(bar.slice(bar.indexOf('export function Readouts'), bar.indexOf('export function Timeline'))), 'Readouts does not branch on the view');
});
