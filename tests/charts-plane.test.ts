import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planeOf, fitPlane, zoneOf, shownReading, planeLayout, planeReading, plotHeightOf, stepWalk, toolPlane, planeTitle, PLANES, type PlanePoint, type PlacedName } from '../src/ui/charts/plane/model.ts';
import { planeFrame } from '../src/ui/charts/plane/frame.ts';
import { clearLeads } from '../src/ui/charts/plane/lead-end.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { planeRows, fillRows, pointsOfRows, trailStops, patientKey, patientFp, forgetPatients, loadPoints } from '../src/ui/charts/plane/data.ts';
import { planeEntry } from '../src/ui/charts/plane/entry.ts';
import { ctxOf, eachLook, judge } from './charts-helpers.ts';

const r1 = (v: number) => Math.round(v * 10) / 10;
const rd = (o: unknown) => JSON.parse(JSON.stringify(o, (_k, v) => (typeof v === 'number' ? r1(v) : v)));

// The expected numbers were computed once by running visual-plane.js (its pure functions, in the order its draw() asks for them) in node.
const { ref: REF, misc: MISC } = JSON.parse(readFileSync(new URL('./fixtures/plane-reference.json', import.meta.url), 'utf8'));
// (the cut-off lines of the reference are before the plot's edge takes them on: the test reads them from the layout's own list below)
const CUTS: Record<string, unknown> = {};
for (const k of ['hp', 'flow', 'csph']) { CUTS[k] = REF[k].cuts; delete REF[k].cuts; }
// (The planes once drew the PPG's 12 as a red line with its number on the y axis. The PPG has no red line before a stent, its 12 being the post-TIPS target only
// (ruling Q11 A, 3 Dec 2026; tests/plane-ppg-line.test.ts), so those two marks leave the PPG planes' references; everything else stays as recorded.)
type Mark = [string, number, number, string?];
for (const k of ['hp', 'flow', 'cardHp']) {
  if (REF[k].lines) REF[k].lines = REF[k].lines.filter((l: Mark) => !/^PPG ≥12/.test(l[0]));
  REF[k].nums = REF[k].nums.filter((n: Mark) => !(n[0] === '12' && n[3] === 'start'));
}
// (The PPG's line is 5, read as the HVPG's, not 6: his pick 4 Dec 2026 on Circuit 2, "Line at PPG 5" (tests/ppg-five-line.test.ts). Its number on the y axis says 5 and sits
// one mmHg lower; nothing else in either layout moves.)
for (const [k, y] of [['hp', 207.8], ['cardHp', 169]] as const) {
  REF[k].nums = REF[k].nums.map((n: Mark) => (n[0] === '6' && n[3] === 'start' ? ['5', n[1], y, 'start'] : n));
}
// (an axis prints one decimal count on every number (src/ui/charts/axes.ts tickDecimals, 16 Dec; tests/notes-chart-axes.test.ts): the flow plane's axis, 0.5, 1, 1.5, 2 before, is 0.5, 1.0, 1.5, 2.0)
REF.flow.nums = REF.flow.nums.map((n: Mark) => (n[3] === 'middle' && ['1', '2'].includes(n[0]) ? [`${n[0]}.0`, ...n.slice(1)] : n));
// (the PPG's 12 was the horizontal cut-off of both PPG planes; the HVPG's vertical one stays)
CUTS.hp = (CUTS.hp as number[][]).filter((c) => c[0] === c[2]); CUTS.flow = [];
// (and with no line at 12 to step aside from, the flow plane's Cirrhosis name sits beside its dot, with no leader)
REF.flow.names[1] = ['Cirrhosis', 162.4, 125.4, 'start', false];

const summaryOf = (name: string, points: PlanePoint[], W: number, H: number, fs: number) => {
  const L = planeLayout({ plane: planeOf(name)!, W, H, fs, points });
  return rd({ max: [L.pl.x.max, L.pl.y.max], names: L.names.map((n) => n && [n.lines.join('/'), n.x, n.y, n.anchor, !!n.lead]), words: L.words.map((w) => [w.z.t, w.x, w.y, w.anchor]), lines: L.lines.map((l) => [l.text, l.x, l.y]), nums: L.nums.map((n) => [n.text, n.x, n.y, n.anchor]) });
};
const cardOf = (name: string, ring: Record<string, number>, W: number, H: number, fs: number) => {
  const L = planeLayout({ plane: planeOf(name)!, W, H, fs, card: true, ring });
  return rd({ dot: [L.dot!.x, L.dot!.y, L.dot!.r, L.dot!.g], words: L.cardWords.map((w) => [w.z.t, w.x, w.y, w.lines, w.fs, !!w.onLine]), nums: L.nums.map((n) => [n.text, n.x, n.y, n.anchor]), reading: planeReading(L.pl, ring) });
};

test('the planes, the fit, the zones and the tiles\' rounding are as recorded', () => {
  assert.equal(fitPlane(planeOf('hvpg-ppg')!, [{ f: { hvpg: 3, ppg: 4 } }, { f: { hvpg: 12.5, ppg: 15 } }]).x.max, 16);
  assert.deepEqual(MISC.fit, { min: 0, max: 14 });
  assert.deepEqual(rd(shownReading(planeOf('csph')!, { lsm: 24.96, plt: 149.6 })), MISC.shown);
  assert.equal(zoneOf(planeOf('csph')!, { lsm: 25, plt: 100 })?.t, MISC.z);
  assert.equal(zoneOf(planeOf('csph')!, { lsm: 14, plt: 160 })?.t, MISC.z2);
  assert.equal(zoneOf(planeOf('hvpg-ppg')!, { hvpg: 11, ppg: 5 })?.t, MISC.z3);
  // the CSPH plane is the guideline card's geometry: 15 and 25 kPa, 150 platelets, in the ranges 5 to 35 and 50 to 250
  const c = planeOf('csph')!;
  assert.deepEqual([c.x.min, c.x.max, c.y.min, c.y.max, c.cuts], [5, 35, 50, 250, { x: [15, 25], y: [150] }]);
  assert.equal(c.key, 'never');
  // a deck's own plane starts from a named one and a bad one is no plane
  const own = planeOf({ base: 'hvpg-ppg', x: { key: 'hvpg', max: 30, min: 0 } })!;
  assert.equal(own.x.max, 30); assert.equal(own.zones.length, 4);
  assert.equal(planeOf({ x: 'lsm', y: 'plt' })!.x.name, 'Liver stiffness');
  assert.equal(planeOf('nope'), null);
  assert.equal(toolPlane({})!.look, 'guide');
  assert.equal(planeTitle(c), 'Stiffness and platelets');
  assert.equal(planeTitle(planeOf('hvpg-ppg')), 'HVPG and PPG');
});

test('a summary lays out its names, zones, lines and numbers where draw() puts them', () => {
  const HP: PlanePoint[] = [{ f: { hvpg: 3, ppg: 4 }, name: 'Healthy' }, { f: { hvpg: 12.5, ppg: 15 }, name: 'Cirrhosis' }, { f: { hvpg: 4, ppg: 9.5 }, name: 'Presinusoidal obstruction', short: 'Presinusoidal' }];
  assert.deepEqual(summaryOf('hvpg-ppg', HP, 330, 275, 13), REF.hp);
  assert.deepEqual(summaryOf('flow-ppg', [{ f: { pvFlow: 1.1, ppg: 3.5 }, name: 'Healthy' }, { f: { pvFlow: 0.85, ppg: 13.5 }, name: 'Cirrhosis' }], 330, 351, 13), REF.flow);
  assert.deepEqual(summaryOf('csph', [{ f: { lsm: 8.5, plt: 215 }, name: 'Healthy' }, { f: { lsm: 21, plt: 112 }, name: 'Cirrhosis' }], 330, 287, 13), REF.csph);
  // the cut-off lines run to the plot's own edge (bled to 0 and W) and are broken where a name or a number sits across them
  const L = planeLayout({ plane: planeOf('hvpg-ppg')!, W: 330, H: 275, fs: 13, points: [{ f: { hvpg: 3, ppg: 4 }, name: 'Healthy' }, { f: { hvpg: 12.5, ppg: 15 }, name: 'Cirrhosis' }] });
  assert.ok(L.cuts.length >= (CUTS.hp as unknown[]).length);
  for (const c of L.cuts) assert.ok(Math.min(c.x1, c.x2, c.y1, c.y2) >= 0 && Math.max(c.x1, c.x2) <= 330 && Math.max(c.y1, c.y2) <= 275);
});

test('the data card lays out its dot and every zone\'s words as the card does, and reads the case as the tiles print it', () => {
  assert.deepEqual(cardOf('csph', { lsm: 22.4, plt: 118 }, 330, 152, 13), REF.cardCsph);
  assert.deepEqual(cardOf('hvpg-ppg', { hvpg: 12.04, ppg: 14.96 }, 330, 218, 13), REF.cardHp);
  assert.equal(planeReading(planeOf('csph')!, { lsm: 24.96, plt: 120 }), 'Stiffness 25.0 kPa · Platelets 120K · CSPH');
  assert.equal(planeReading(planeOf('csph')!, { lsm: null }), '');
});

test('the dot\'s way starts where the dot stands on the last stop, drops back where it goes over itself, and the plot grows with the width', () => {
  const stops = [{ f: { lsm: 9, plt: 210 }, name: 'A' }, { f: { lsm: 16.5, plt: 150 }, name: 'B' }];
  const L = planeLayout({ plane: planeOf('csph')!, W: 330, H: 152, fs: 13, card: true, ring: { lsm: 16.5, plt: 150 }, stops });
  const st = { walk: [] as number[], armed: false };
  stepWalk(st, L, stops, { x: 10, y: 10 });
  assert.equal(st.armed, false); assert.equal(st.walk.length, 0);   // not on the stop: no way kept
  stepWalk(st, L, stops, L.dot);
  assert.equal(st.armed, true); assert.equal(st.walk.length, 2);
  const at = [[20, 130], [22, 120], [24, 110], [26, 100]].map(([x, y]) => ({ x: L.X(x!), y: L.Y(y!) }));
  for (const p of at) stepWalk(st, L, stops, p);
  assert.equal(st.walk.length, 10);
  stepWalk(st, L, stops, at[0]!);   // back over its way (the time-lapse played again or scrubbed back): the way ends there again
  assert.equal(st.walk.length, 4);
  assert.equal(plotHeightOf(planeOf('hvpg-ppg')!, 330, false), Math.round(330 / 1.2));
  assert.equal(plotHeightOf(planeOf('flow-ppg')!, 330, false), Math.round(330 / 0.94));
  assert.equal(plotHeightOf(planeOf('hvpg-ppg')!, 330, true), Math.round(0.44 * 330));
  assert.equal(plotHeightOf(planeOf('csph')!, 330, true), Math.round(330 * 0.46));
  assert.equal(plotHeightOf(planeOf('csph')!, 330, true, { room: 150 }), 110);   // never taller than the room less the key and the reading, never under 110
});

test('every specimen frame and every plane: words at least 12 px, nothing outside the box, every point has its name, in every look at every width', () => {
  const pts: Record<string, PlanePoint[]> = {
    csph: [{ f: { lsm: 8.5, plt: 215 }, name: 'Healthy' }, { f: { lsm: 21, plt: 112 }, name: 'Cirrhosis' }, { f: { lsm: 31, plt: 88 }, name: 'Decompensated' }],
    'hvpg-ppg': [{ f: { hvpg: 3, ppg: 4 }, name: 'Healthy' }, { f: { hvpg: 12.5, ppg: 15 }, name: 'Cirrhosis' }, { f: { hvpg: 4, ppg: 9.5 }, name: 'Presinusoidal', site: 'pre' }, { f: { hvpg: 15, ppg: 17 }, name: 'Decompensated', from: { hvpg: 12.5, ppg: 15 } }],
    'flow-ppg': [{ f: { pvFlow: 1.1, ppg: 3.5 }, name: 'Healthy' }, { f: { pvFlow: 0.85, ppg: 13.5 }, name: 'Cirrhosis' }, { f: { pvFlow: 0.55, ppg: 8 }, name: 'On carvedilol', from: { pvFlow: 0.85, ppg: 13.5 } }],
  };
  const rings: Record<string, Record<string, number>> = { csph: { lsm: 22.4, plt: 118 }, 'hvpg-ppg': { hvpg: 12, ppg: 15 }, 'flow-ppg': { pvFlow: 0.8, ppg: 14 } };
  eachLook((look) => {
    for (const [w, d] of [[300, 'phone-portrait'], [330, 'desktop'], [430, 'tablet-portrait'], [330, 'phone-landscape']] as const) {
      const c = ctxOf(look, w, d);
      for (const name of Object.keys(PLANES)) {
        const o = planeFrame({ plane: PLANES[name]!, points: pts[name] }, c);
        judge(o.frame, look, { onCard: false });
        // every point of the summary is drawn with its name
        for (const p of pts[name]!) assert.ok(o.frame.shapes.some((s) => s.k === 'text' && s.s.startsWith(p.name.slice(0, 4))), `${look} ${w} ${name}: ${p.name} has no name`);
        const k = planeFrame({ plane: PLANES[name]!, ring: rings[name], stops: [{ f: { ...rings[name]!, [PLANES[name]!.x.key]: PLANES[name]!.x.max / 3 }, name: 'Before' }], walk: { walk: [], armed: false } }, c);
        judge(k.frame, look, { onCard: false });
      }
    }
  });
  for (const s of planeEntry.specimens) eachLook((look) => judge(s.build(ctxOf(look, 330)), look, { onCard: false }));
  const o = planeFrame({ plane: PLANES.csph!, points: pts.csph }, ctxOf('light', 330));
  assert.equal(o.frame.w, 330);
  assert.match(o.frame.label, /^Platelets, K\/µL against Liver stiffness, kPa: Healthy, 8\.5 and 215, No CSPH; Cirrhosis, 21\.0 and 112, Indeterminate/);
});

test('the rows of a plane: names from the slide, readings from its state or the engine, a patient worked out once', async () => {
  const slides = [{ id: 'a', title: 'Healthy liver', site: 'none' }, { id: 'b', title: 'Cirrhosis', site: 'pre' }];
  const rows = planeRows(['a', { id: 'b', from: 'a', short: 'Cirr' }, { preset: 'psvd', name: 'Presinusoidal', from: { preset: 'healthy', days: 0 } }, null], slides);
  assert.deepEqual(rows.map((r) => [r.name, r.short, r.site]), [['Healthy liver', '', 'none'], ['Cirrhosis', 'Cirr', 'pre'], ['Presinusoidal', '', undefined]]);
  const fp = (id: string) => (id === 'a' ? { lsm: 5, plt: 250 } : id === 'b' ? { lsm: 20, plt: 110 } : null);
  assert.equal(fillRows(planeRows(['a', 'zz'], slides), fp).length, 1);   // a slide whose state is not in is waited for
  let asked = 0;
  const client = { sequence: async (steps: unknown[]) => { asked++; return [{ type: 'seqStep' as const, reqId: 1, i: 0, fp: { lsm: 12, plt: 190 }, params: steps }]; } };
  forgetPatients();
  const pts = await loadPoints(['a', { id: 'b', from: 'a' }, { preset: 'psvd', name: 'Presinusoidal', from: { preset: 'healthy' } }], slides, fp, client);
  assert.deepEqual(pts.map((p) => p.name), ['Healthy liver', 'Cirrhosis', 'Presinusoidal']);
  assert.deepEqual(pts[1]!.from, { lsm: 5, plt: 250 });
  assert.equal(asked, 2);
  await patientFp(client, { preset: 'psvd' }); await patientFp(client, { preset: 'psvd' });
  assert.equal(asked, 2, 'a patient already worked out is not asked for again');
  assert.equal(patientKey({ preset: 'x', days: 3 }), JSON.stringify(['x', null, 3, null]));
  assert.equal(pointsOfRows(planeRows(['a'], slides).map((r) => ({ ...r, f: fp('a') }))).length, 1);
  assert.equal(trailStops([{ slide: 'a', name: 'Before' }, { slide: 'zz', name: 'x' }], fp), null);
  assert.deepEqual(trailStops([{ slide: 'a', name: 'Before' }], fp), [{ f: { lsm: 5, plt: 250 }, name: 'Before' }]);
  assert.deepEqual(trailStops(undefined, fp), []);
});

test('a trail stop past the axes stands whole inside the plot, clear of the axis words, and keeps its name (cause-treated Fig 13, K5)', () => {
  const ring = { lsm: 22.1, plt: 92 };
  for (const far of [{ lsm: 80, plt: 20 }, { lsm: 60, plt: 70 }, { lsm: 30, plt: 10 }]) {
    const L = planeLayout({ plane: planeOf('csph')!, W: 420, H: 167, fs: 13.6, card: true, ring, stops: [{ f: far, name: 'Before cure' }] });
    const s = L.trail.stops[0]!;
    assert.ok(s.x >= L.fr.L + 6 && s.x <= L.fr.R - 6 && s.y >= L.fr.T + 6 && s.y <= L.fr.B - 6, `the ring at ${s.x}, ${s.y} is not inside ${JSON.stringify(L.fr)}`);
    for (const n of L.nums) { const b = n.box; assert.ok(!(s.x > b[0] - 5 && s.x < b[2] + 5 && s.y > b[1] - 5 && s.y < b[3] + 5), `the ring is on the axis word "${n.text}"`); }
    assert.ok(L.trail.names[0], `the ring at ${s.x}, ${s.y} has no name`);
  }
});

test('on paper a long name stands by its own dot with no leader, and the zone tints are kept as data (Sites, "PPG against HVPG")', () => {
  const pts: PlanePoint[] = [{ f: { hvpg: 12.5, ppg: 11.1 }, name: 'Sinusoidal obstruction syndrome' }, { f: { hvpg: 2, ppg: 14.3 }, name: 'PVT' }, { f: { hvpg: 16.6, ppg: 17.5 }, name: 'Cirrhosis' }];
  const L = planeLayout({ plane: PLANES['hvpg-ppg']!, W: 420, H: 272, fs: 13, points: pts, oneLine: true });
  const i = L.at.findIndex((p) => p.name.startsWith('Sinusoidal')), n = L.names[i]!, p = L.at[i]!;
  assert.equal(n.lines.length, 1);
  assert.equal(n.lead, null, 'no leader: the name is one ring away');
  const gap = Math.max(0, n.box[1] - p.y, p.y - n.box[3], n.box[0] - p.x, p.x - n.box[2]);
  assert.ok(gap <= L.pr + 6, `the name stands ${gap} px from its dot`);
  assert.ok(n.box[0] >= L.fr.L && n.box[2] <= L.fr.R, 'inside the plot');
  const f = planeFrame({ plane: PLANES['hvpg-ppg']!, points: pts }, ctxOf('light', 420, 'desktop')).frame;
  assert.equal(f.shapes.filter((s) => s.k === 'rect' && s.zone).length, 4, 'the four zones are drawn as zones');
});

// (Circuit, "Resistance and flow", printed: the layout's own numbers, "Cirrhosis + meal" 236 px from its dot with a leader through "Healthy")
test('on paper no leader runs through another name: a name sent far off is set afresh by its own dot, and the others stay', () => {
  const at = [{ x: 237.3, y: 257.4 }, { x: 346.7, y: 244.1 }, { x: 255.6, y: 157.2 }, { x: 310.2, y: 138.2 }, { x: 182.7, y: 108.2 }, { x: 346.7, y: 219.6 }];
  const name = (x: number, y: number, words: string, lead: [number, number] | null, anchor: 'start' | 'end' = 'start'): PlacedName =>
    ({ x, y, anchor, lines: [words], box: [anchor === 'end' ? x - 63 : x, y - 12, anchor === 'end' ? x : x + measure(words, 13.6, 600), y + 5], lead, fs: 13.6 });
  const names = [name(256.9, 275.3, 'Healthy', [256.9, 263.7]), name(233.9, 227.3, 'Healthy + meal', [332.4, 232.1]), name(244.9, 117.3, 'Cirrhosis', [255.6, 122.1]),
    name(154.9, 297.3, 'Cirrhosis + meal', [289.9, 285.7]), name(166.7, 105.4, 'Advanced', null, 'end'), name(328.9, 197.3, 'TIPS', [346.7, 202.1])];
  const fr = { L: 36.9, R: 401.4, T: 35.7, B: 303.1 }, out = clearLeads(at, names, 8, fr, 13.6, [], []);
  const meal = out[3]!, [x0, y0, x1, y1] = meal.box, p = at[3]!;
  assert.equal(meal.lead, null, 'by its own dot it needs no leader');
  assert.ok(Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(y0 - p.y, 0, p.y - y1)) < 8 + 4 + 0.5 * 13.6 + 1, 'beside its dot');
  for (const i of [0, 1, 2, 4, 5]) assert.equal(out[i], names[i], `${names[i]!.lines[0]} stays`);
});
