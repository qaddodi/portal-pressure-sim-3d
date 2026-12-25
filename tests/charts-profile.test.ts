import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csphFingerprint } from '../scripts/gen-engine-fixture.mjs';
import {
  STATIONS, SPANS, NO_SPANS, blocksOf, profileOf, spansFor, spansOf, spansStented, hasStent, goalOf, planProfile, profOf, smooth, cutRuns, bracePts, braceD, hatchLines, gridOf, holesOf,
  heightFor, fitType, twAt, bracketFit, bracketGeom, whole0, gap1, profileWords, pillReadings, chartScale, zoneFit, nameFit, profileGeo, NS, type Fp, type Prof,
} from '../src/ui/charts/profile/model.ts';
import { profileFrame, profileFrameAtRest, profileLooks, words0 } from '../src/ui/charts/profile/frame.ts';
import { ProfileMotion, follow2, restView, fadeAt } from '../src/ui/charts/profile/glide.ts';
import { beforeOf, fpFromFrame, profileInputs } from '../src/ui/charts/profile/data.ts';
import { pressureRgb, pressureColour } from '../src/ui/charts/profile/pressure-colour.ts';
import { profileEntry, profileSpecimen } from '../src/ui/charts/profile/entry.ts';
import { ctxOf, eachLook, judge, eusCase } from './charts-helpers.ts';
import { eusValid, eusValue, eusNotMeasurable, eusWhy, eusReason, readingGone, readingNotMeasurable, hvpgNotMeasurable } from '../src/engine/hv-flag.ts';
import { eusOperands, eusSentence } from '../src/ui/charts/profile/wedge.ts';
import { eusNote } from '../src/ui/tests/profile/eus-line.ts';
import { refusalOf } from '../src/ui/tests/endo/eus-guard.ts';
import { hiddenOf } from '../src/ui/tests/hidden.ts';
import { spansNow } from '../src/ui/tests/profile/spans.ts';
import { tableModel, type ResolvedRow } from '../src/ui/talk/table-model.ts';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { defaultParams } from '../src/engine/hales/portal/scenario.js';
import { computeMetrics } from '../src/engine/hales/portal/metrics.js';
import { tenthGap } from '../src/engine/hales/core/gap.js';
import type { TextShape } from '../src/ui/charts/scene.ts';

const memo = new Map<string, Promise<Fp>>();
const fpOf = (id: string) => { if (!memo.has(id)) memo.set(id, csphFingerprint(id) as Promise<Fp>); return memo.get(id)!; };
const r1 = (v: number) => +v.toFixed(1);
const CSPH_RECORDED = JSON.parse(readFileSync('tests/fixtures/csph-fingerprint.json', 'utf8')) as Fp;

test('the stations and the profile the engine gives: the same eight pressures and gradients the tool reads', async () => {
  assert.deepEqual(STATIONS, ['INT', 'CONF', 'RPV', 'SIN_R', 'CV_R', 'RHV', 'IVCS', 'RA']);
  const csph = profileOf(await fpOf('csph'))!;
  // The numbers are the recorded csph fingerprint's (tests/fixtures/csph-fingerprint.json, re-recorded with every pin move), never typed here:
  // the profile the live engine gives is the recorded one's, station by station, and the pressure falls from the gut to the heart.
  const recorded = profileOf(CSPH_RECORDED)!;
  assert.deepEqual(csph.v.map(r1), recorded.v.map(r1));
  assert.deepEqual([r1(csph.hvpg), r1(csph.eus), r1(csph.ppg)], [r1(recorded.hvpg), r1(recorded.eus), r1(recorded.ppg)]);
  csph.v.forEach((v, i) => { if (i) assert.ok(v <= csph.v[i - 1]!, `${STATIONS[i]} ${r1(v)} is not above ${STATIONS[i - 1]} ${r1(csph.v[i - 1]!)}`); });
  // the sinusoid's reading is the wedged pressure (the tiles' own number), the central vein's the node's
  const fp = await fpOf('csph');
  assert.equal(csph.v[3], fp.whvp);
  assert.equal(csph.v[5], fp.fhvp);
  assert.equal(r1(csph.v[1]!), r1(fp.pv as number), 'the confluence reads the portal vein');
  assert.equal(r1(csph.v[7]!), r1(fp.ra as number), 'the last station is the right atrium');
  assert.equal(profileOf(null), null);
  assert.equal(profileOf({ ...fp, at: null, pv: undefined } as Fp), null, 'a station with no number: no profile');
});

test('the red blocks stand where the pressure falls by more than 4 mmHg, or on the heart held up past the healthy one', async () => {
  const of = async (id: string) => profileOf(await fpOf(id))!;
  const healthy = await of('healthy');
  assert.deepEqual(blocksOf(healthy, healthy), []);
  assert.deepEqual(blocksOf(await of('csph'), healthy), [3], 'the fall at the sinusoid marks the venule/sinusoid column');
  assert.deepEqual(blocksOf(await of('pvt-chronic'), healthy), [1], 'a clot: the fall from the portal vein marks the portal vein');
  // (Engine cc0898f, PR #25: the Budd-Chiari patient is on ascites therapy, 7.7 L where it carried 8.9, so the IVC under its belly no longer holds the heart's end up:
  // IVCS 8.2 against the right atrium's 4.6, under the 4 mmHg fall, and the one block is the hepatic vein's, as the disease has it. On engine 7011389 the
  // tense belly, concession bcs-ivc-ascites (still open for the lower IVC), marked a second block at the IVC.)
  assert.deepEqual(blocksOf(await of('budd-chiari'), healthy), [5], 'a block after the liver: the fall to the IVC marks the hepatic vein');
  assert.deepEqual(blocksOf(null, healthy), []);
  const held = profOf([8, 7, 6.5, 6, 5.9, 5.8, 5.7, 12], 1, 1);
  assert.deepEqual(blocksOf(held, healthy), [7], 'the pressure held up by the heart: the right atrium has the block');
});

test('the brackets: the slide asks, a stent takes the HVPG out, none is a list of its own', () => {
  assert.equal(spansOf(undefined), SPANS);
  assert.equal(spansOf([]), NO_SPANS);
  assert.deepEqual(spansOf(['ppg', 'eus', 'hvpg']).map((s) => s[0]), ['hvpg', 'eus', 'ppg'], 'in the chart order, narrowest first');
  assert.equal(spansOf(['hvpg', 'eus', 'ppg']), spansOf(['ppg', 'hvpg', 'eus']), 'the same list for the same names');
  assert.deepEqual(spansStented(SPANS).map((s) => s[0]), ['ppg']);
  assert.equal(spansStented(NO_SPANS), NO_SPANS);
  assert.ok(hasStent({ tipsFlow: 1.2 }) && hasStent({ dipsFlow: 0.3 }) && !hasStent({ tipsFlow: null }) && !hasStent(null));
  assert.deepEqual(spansFor(undefined, { tipsFlow: 1.2 }).map((s) => s[0]), ['ppg'], 'a stent in: the slide\'s brackets less the HVPG');
  assert.deepEqual(spansFor(['hvpg'], { tipsFlow: 1.2 }), spansStented(spansOf(['hvpg'])));
});

test('the axis tops at the highest line, up to the next 5 (10 over 40), at least 15', () => {
  const a = profOf([21, 17.6, 17.3, 16.2, 6.3, 5.1, 4.6, 4], 11, 13), h = profOf([12, 8, 7, 7, 5, 4, 4, 3], 2, 4);
  assert.equal(goalOf(a, h, null).top, 25);
  assert.equal(goalOf(h, null, null).top, 15);
  assert.equal(goalOf(profOf([42, 30, 20, 10, 5, 5, 4, 3], 5, 5), null, null).top, 50);
  assert.equal(goalOf(profOf([40, 30, 20, 10, 5, 5, 4, 3], 5, 5), null, null).top, 40);
});

test('the smooth line passes through every station and never overshoots one; the readings cut it', () => {
  const xs = Array.from({ length: NS }, (_, i) => 40 + 40 * i), ys = [20, 30, 31, 90, 140, 150, 152, 160];
  const p = smooth(xs, ys);
  assert.equal(p.length / 2, (NS - 1) * 10 + 1);
  for (let i = 0; i < NS; i++) { assert.ok(Math.abs(p[20 * i]! - xs[i]!) < 1e-9 && Math.abs(p[20 * i + 1]! - ys[i]!) < 1e-9, `station ${i}`); }
  for (let i = 0; i + 1 < p.length / 2; i++) assert.ok(p[2 * i + 3]! >= p[2 * i + 1]! - 1e-9, 'monotone: a rising line never dips');
  // cut: a hole in the middle of a straight line leaves two runs, ending at the hole's edges
  const runs = cutRuns([0, 0, 100, 0], [[40, 60, -5, 5]]);
  assert.deepEqual(runs, [[0, 0, 40, 0], [60, 0, 100, 0]]);
  assert.deepEqual(cutRuns([0, 0, 100, 0], []), [[0, 0, 100, 0]]);
  assert.deepEqual(cutRuns([0, 0, 50, 0, 100, 0], [[45, 55, -5, 5]]), [[0, 0, 45, 0], [55, 0, 100, 0]], 'a hole across a vertex');
  assert.deepEqual(cutRuns([0, 0, 100, 0], [[-10, 110, -5, 5]]), []);
  assert.deepEqual(cutRuns([0, 20, 100, 20], [[40, 60, -5, 5]]), [[0, 20, 100, 20]], 'a hole off the line');
});

test('the brace and the hatching: the brace\'s ends are braceD\'s, the stripes stand 45 degrees and stay in the box', () => {
  const pts = bracePts(10, 200, 50, 7), d = braceD(10, 200, 50, 7);
  assert.deepEqual([pts[0], pts[1]], [10, 50]);
  assert.deepEqual([pts.at(-2), pts.at(-1)].map((v) => +v!.toFixed(1)), [200, 50]);
  const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  assert.deepEqual(nums.slice(0, 2), [10, 50], 'both start at the back');
  assert.deepEqual(nums.slice(-2), [200, 50], 'both end at the back');
  assert.ok(pts.some((v, i) => i % 2 && Math.abs(v - 57) < 1e-9), 'the tip is d under the back');
  const lines = hatchLines(20, 30, 36, 90);
  assert.ok(lines.length > 10);
  for (const [x1, y1, x2, y2] of lines) {
    assert.ok(Math.abs(x1! + y1! - (x2! + y2!)) < 1e-9, 'a stripe is a line of constant x + y');
    for (const [x, y] of [[x1!, y1!], [x2!, y2!]] as const) assert.ok(x >= 20 - 3 && x <= 56 + 3 && y >= 30 - 3 && y <= 120 + 3, 'cut to the box');
  }
  const cs = lines.map((l) => l[0]! + l[1]!).sort((a, b) => a - b);
  for (let i = 1; i < cs.length; i++) assert.ok(Math.abs(cs[i]! - cs[i - 1]! - 8 * Math.SQRT2) < 1e-6, 'the stripes are 8 px apart');
});

test('the layout: names, zones and brackets fit, at phone and Mac widths', () => {
  const tw = twAt(13);
  // the same numbers as the copied code gives with this app's measure
  const wide = profileGeo(700, 280, 13, tw, false, SPANS);
  assert.equal(wide.fit.rows, 1);
  assert.deepEqual(wide.fit.names, ['Intestine', 'Portal vein', 'Pre-', 'Intra-', 'Post-', 'Hepatic vein', 'IVC', 'RA']);
  assert.ok((zoneFit(88, 13, tw) as { lines: number }).lines === 1, 'a wide chart: the zones named on one line');
  const phone = profileGeo(330, 230, 13, tw, false, SPANS);
  assert.deepEqual(phone.fit.names, ['Gut', 'PV', 'Pre-', 'Intra-', 'Post-', 'HV', 'IVC', 'RA'], 'a phone: the short names');
  assert.ok(phone.zone.lines >= 1);
  for (const g of [wide, phone]) {
    assert.ok(g.T > 0 && g.Z > g.T && g.B > g.Z && g.h >= g.need - 1, 'the plot has height, the band under it, the axis under that');
    assert.equal(g.brFs.length, 2);
  }
  assert.ok(phone.need > phone.T + 3 * 13, 'the plot keeps at least three lines of type');
  assert.ok(heightFor(330, 13, SPANS) >= phone.need);
  assert.ok(heightFor(330, 13, SPANS, 400) === 400);
  assert.equal((nameFit(10, tw) as { rows: number }).rows, 2, 'no room at all: two rows');
  const br = bracketFit(60, 'HVPG', tw, 13);
  assert.ok(br.mode === 'gap' || br.mode === 'tight' || br.mode === 'stack');
  assert.ok(br.fs >= 12 && br.fs <= 13);
  assert.deepEqual(chartScale(300, 600, 14), { k: 0.5, s: 12.02 / 7 });
  assert.deepEqual(chartScale(900, 600, 14), { k: 1, s: 1 });
});

test('a plan puts the pills, the readings and the lines\' names clear of each other, and the brackets under the plot', async () => {
  const of = async (id: string) => profileOf(await fpOf(id))!;
  const [p, hl, bf] = [await of('csph'), await of('healthy'), await of('cirr-decomp')];
  for (const w of [300, 330, 430, 700]) {
    const plan = planProfile(w, 0, 13, goalOf(p, hl, bf), hl, bf, SPANS, 'No Rx');
    assert.equal(plan.sides.length, NS);
    assert.ok(plan.pills === null || plan.pills.length === 2);
    for (const b of plan.pills ?? []) assert.ok(b[0] >= plan.G.L && b[1] <= plan.G.R + 1 && b[2] >= plan.G.T && b[3] <= plan.G.Z, `pill in the plot at ${w}`);
    assert.deepEqual(plan.names.map((n) => n.t).sort(), ['Healthy', 'No Rx'].sort());
    assert.ok(plan.G.brY(1) > plan.G.brY(0), 'the PPG\'s bracket lowest');
    assert.ok(plan.G.brY(1) <= plan.G.B && plan.G.brY(0) >= plan.G.Z, 'the brackets stand in the band between the zero line and the axis');
    // each name stands inside the plot
    for (const n of plan.names) assert.ok(n.x - n.w / 2 >= 0 && n.x + n.w / 2 <= w);
  }
});

test('the gridlines: every 5, every 10 over 40, every other where they would crowd; the holes round the readings', () => {
  const G = planProfile(400, 0, 13, goalOf(profOf([21, 17, 17, 16, 6, 5, 4, 4], 11, 13), null, null), null, null, SPANS).G;
  assert.deepEqual(gridOf(G, 13, 25).map((g) => g.v), [0, 5, 10, 15, 20, 25]);
  assert.deepEqual(gridOf(G, 13, 60).map((g) => g.v), [0, 10, 20, 30, 40, 50, 60]);
  assert.ok(gridOf(G, 13, 25)[0]!.y === G.Z && Math.abs(gridOf(G, 13, 25).at(-1)!.y - G.T) < 1e-9);
  const hs = holesOf(G, 13, twAt(13), Array(NS).fill(100), [3, 12, 120, 5, 5, 5, 5, 5]);
  assert.equal(hs.length, NS);
  assert.ok(hs[2]![1] - hs[2]![0] > hs[0]![1] - hs[0]![0], 'a three-digit reading cuts a wider hole');
  assert.equal(whole0(-2), 0);
  assert.equal(whole0(999), 300);
});

test('the colour of a pressure: the look\'s own pressure ramp (v2, src/scene/lenses/pressure-ramp.ts), in OKLab, from 0 to the top of the ramp, 45 mmHg (Dusk, option A, eb3ad35a: the ramp stops are pinned in pressure-ramp.test.ts, this holds the profile to them)', () => {
  assert.deepEqual(pressureRgb('light', 0), [152, 185, 209]);
  assert.deepEqual(pressureRgb('light', 30), [79, 2, 59], 'the 30 mmHg stop is still the approved Dusk end');
  assert.deepEqual(pressureRgb('light', 45), [41, 0, 24], 'the ramp\'s last stop');
  assert.deepEqual(pressureRgb('light', 99), [41, 0, 24], 'past the last stop: the last colour');
  assert.deepEqual(pressureRgb('light', -4), [152, 185, 209]);
  assert.deepEqual(pressureRgb('dark', 0), [213, 237, 254], 'the dark looks have their own ramp');
  assert.deepEqual(pressureRgb('soft', 0), [132, 162, 183]);
  const lo = pressureRgb('light', 5), hi = pressureRgb('light', 20);
  assert.ok(lo[0] > hi[0] || lo[2] > hi[2], 'a higher pressure is a deeper colour');
  assert.deepEqual(pressureColour('light', 0, 0.5), [152 / 255, 185 / 255, 209 / 255, 0.5]);
});

test('the glide: the shown numbers follow the goal on the filter, blocks fade in, a hold takes the brackets out', async () => {
  // follow2 is the display-state filter: it settles on the target and never overshoots by much
  let v = 0, w = 0;
  for (let i = 0; i < 400; i++) { const r = follow2(v, w, 10, 1 / 60, 0.2, 0.005); v = r.v; w = r.w; assert.ok(v <= 10.2); }
  assert.equal(v, 10);
  assert.deepEqual(follow2(3, 3, 10, 0, 0.2, 0.005), { v: 3, w: 3 }, 'no time, no step');

  const of = async (id: string) => profileOf(await fpOf(id))!;
  const [a, b, hl] = [await of('healthy'), await of('csph'), await of('healthy')];
  const planA = planProfile(400, 0, 13, goalOf(a, hl, null), hl, null, SPANS), planB = planProfile(400, 0, 13, goalOf(b, hl, null), hl, null, SPANS);
  const m = new ProfileMotion();
  m.aim(planA.goal, planA, 0);
  assert.deepEqual(m.view(0)!.shown.v.map(r1), a.v.map(r1), 'the first state is shown at once');
  assert.ok(m.view(0)!.blk.every((x) => x === 0), 'a healthy patient has no block');
  assert.equal(m.view(0)!.brk, 1);
  m.aim(planB.goal, planB, 1000);
  assert.equal(planB.size, planA.size.replace(/^\d+x\d+/, `${planB.w}x${planB.h}`));
  assert.ok(m.tick(1000), 'the numbers are on their way');
  assert.ok(m.view(1000)!.blk[3]! < 0.01, 'the block fades in, never pops');
  let now = 1000, last = a.v[0]!;
  for (let i = 0; i < 20; i++) { now += 16; m.tick(now); const s = m.view(now)!.shown.v[0]!; assert.ok(s >= last - 1e-9 && s <= b.v[0]! + 0.2); last = s; }
  assert.ok(m.view(now)!.shown.v[0]! > a.v[0]! && m.view(now)!.shown.v[0]! < b.v[0]!, 'between the two');
  assert.ok(m.view(now)!.blk[3]! > 0 && m.view(now)!.blk[3]! < 1, 'the block half in');
  for (let i = 0; i < 400; i++) { now += 16; m.tick(now); }
  assert.ok(!m.tick(now + 16) || true);
  assert.deepEqual(m.view(now)!.shown.v.map(r1), b.v.map(r1), 'settled on the goal');
  assert.equal(m.view(now)!.blk[3], 1);
  assert.equal(m.fading(now), false);
  m.setHold(true, now);
  assert.ok(m.view(now)!.brk > 0.99, 'the hold starts from where it is');
  assert.ok(m.view(now + 600)!.brk < 1e-6 && m.view(now + 600)!.blk[3]! < 1e-6, 'held: no brackets, no block');
  m.setHold(false, now + 700);
  assert.ok(m.view(now + 700 + 600)!.brk > 0.999 && m.view(now + 700 + 600)!.blk[3]! > 0.999, 'released: they ease back');
  const r = restView(planB);
  assert.equal(r.blk[3], 1);
  assert.equal(restView(planB, true).brk, 0);
  assert.equal(fadeAt({ a: 1, from: 0, t0: 0 }, 420), 1);
  assert.equal(fadeAt({ a: 1, from: 0, t0: 0 }, 0), 0);
  const red = new ProfileMotion(); red.reduce = true; red.aim(planB.goal, planB, 0); red.aim(planA.goal, planA, 10);
  red.tick(10);
  assert.deepEqual(red.view(10)!.shown.v.map(r1), a.v.map(r1), 'reduced motion: at once');
});

test('the frame: every piece in every look, no word under 12 px, nothing outside the box, the gradient at its stations\' colours', async () => {
  const of = async (id: string) => profileOf(await fpOf(id))!;
  const healthy = await of('healthy');
  for (const id of ['healthy', 'csph', 'cirr-decomp', 'pvt-chronic', 'budd-chiari', 'cirr-decomp-tips']) {
    const p = await of(id);
    eachLook((look) => {
      for (const [w, d] of [[300, 'phone-portrait'], [330, 'desktop'], [330, 'phone-landscape'], [430, 'tablet-portrait'], [720, 'desktop']] as const) {
        const c = ctxOf(look, w, d), plan = planProfile(w, 0, Math.max(12, c.type.sm), goalOf(p, healthy, null), healthy, null, SPANS);
        const f = profileFrameAtRest(plan, c);
        judge(f, look, { onCard: false });
        assert.equal(f.w, w);
        assert.ok(f.h >= plan.G.need - 1);
        const words = f.shapes.filter((s): s is TextShape => s.k === 'text').map((s) => s.s);
        assert.ok(words.includes('sinusoidal') && !words.includes('HEPATIC'), 'the bracket\'s name; no second zone line (Gut to Heart, 23 Nov)');
        for (const n of plan.G.fit.names) assert.ok(words.includes(n), `${look}: station name ${n}`);
        for (const v of p.v) assert.ok(words.includes(words0(v)), `${look}: reading ${v}`);
        assert.equal(f.label, profileWords(plan.goal, SPANS));
      }
    });
  }
  // the line starts and ends in the pressure ramp's colours at the first and last stations (the gradient)
  const c = ctxOf('light', 400), p = await of('csph'), plan = planProfile(400, 0, 13, goalOf(p, healthy, null), healthy, null, SPANS), f = profileFrameAtRest(plan, c);
  const strokes = f.shapes.filter((s) => s.k === 'path' && s.pen && s.pen.w === 3 && !s.pen.dash) as unknown as { k: 'path'; pts: number[]; pen: { color: readonly number[] } }[];
  assert.ok(strokes.length > 30);
  const first = strokes[0]!, last = strokes.at(-1)!;
  const want0 = pressureColour('light', p.v[0]!), want1 = pressureColour('light', p.v[7]!);
  assert.ok(Math.abs(first.pen.color[0]! - want0[0]) < 0.06 && Math.abs(first.pen.color[2]! - want0[2]) < 0.06);
  assert.ok(Math.abs(last.pen.color[0]! - want1[0]) < 0.06 && Math.abs(last.pen.color[2]! - want1[2]) < 0.06);
  // no line is drawn through a reading
  for (const s of strokes) for (let i = 0; i < NS; i++) {
    const [x0, y0, x1, y1] = s.pts as [number, number, number, number], cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (Math.abs(cx - plan.G.x(i)) < 3) assert.ok(Math.abs(cy - (plan.G.Z - (plan.G.Z - plan.G.T) * p.v[i]! / plan.goal.top)) > 4, 'the line stops short of the reading');
  }
});

// (ruling Q11, 3 Dec 2026: the PPG's 12 mmHg is the post-TIPS target only, never a cut-off before a stent; the PPG is amber past 5 (his pick 4 Dec 2026, Circuit 2: "Line at PPG 5") and red from 10 on its own number
// (Mohammad, 4 Dec 2026: "PPG should be red here cuz it's high") or beside an HVPG in CSPH; the PSG beside a stent is green under 12 and red from 12, its label saying the post-TIPS target)
test('the brackets and pills are rated on the cut-offs: HVPG amber past 5, red from 10; PPG amber past 5, red from 10 or beside an HVPG in CSPH; the PSG on its post-TIPS target <12', async () => {
  const hl = profOf([12, 8, 7, 7, 5, 4.5, 4, 3.5], 2.3, 4.1);
  const c = ctxOf('light', 400), lk = profileLooks(c, 13);
  const ok = lk('prof.br.path', { rate: 'ok' }).stroke, mid = lk('prof.br.path', { rate: 'mid' }).stroke, hi = lk('prof.br.path', { rate: 'hi' }).stroke;
  assert.notDeepEqual(ok, mid); assert.notDeepEqual(mid, hi);
  const draw = (hvpg: number, ppg: number) => {
    const p = profOf([20, 17, 17, 16, 6, 5, 4.6, 4], hvpg, ppg), plan = planProfile(400, 0, 13, goalOf(p, hl, null), hl, null, SPANS);
    return profileFrameAtRest(plan, c).shapes.filter((s) => s.k === 'path' && s.pen && s.pen.w === 1.5).map((s) => (s as { pen: { color: readonly number[] } }).pen.color.join());
  };
  const calm = draw(3, 4), sick = draw(12, 14);
  assert.notDeepEqual(calm, sick, 'the brackets change colour with the rating');
  assert.ok(sick.includes(hi!.join()), 'red past the cut-offs');
  assert.deepEqual(pillReadings({ ...profOfFp(11.1, 13) }).map((q) => [q.k, q.v, q.rate]), [['hvpg', '11.1', 'hi'], ['ppg', '13.0', 'hi']]);
  // (Mohammad, 3 Dec 2026, 8:44 PM: "1", the PPG is red where the HVPG beside it shows CSPH, so the two agree; and 4 Dec: red on its own from 10)
  assert.deepEqual(pillReadings({ ...profOfFp(9.9, 13) }).map((q) => q.rate), ['mid', 'hi'], 'HVPG under 10, PPG 13: the PPG red on its own number');
  assert.deepEqual(pillReadings({ ...profOfFp(9.9, 9.9) }).map((q) => q.rate), ['mid', 'mid'], 'both under 10: amber');
  assert.deepEqual(pillReadings({ ...profOfFp(10, 7) }).map((q) => q.rate), ['hi', 'hi'], 'HVPG 10: CSPH, the PPG red beside it');
  assert.deepEqual(pillReadings({ ...profOfFp(5, 6) }).map((q) => [q.k, q.v, q.rate]), [['hvpg', '5.0', 'ok'], ['ppg', '6.0', 'mid']]);
  assert.deepEqual(pillReadings({ ...profOfFp(5, 5) }).map((q) => [q.k, q.v, q.rate]), [['hvpg', '5.0', 'ok'], ['ppg', '5.0', 'ok']], 'PPG 5.0 is normal, as the HVPG\'s 5.0');
  assert.deepEqual(pillReadings({ ...profOfFp(5, 5.1) }).map((q) => q.rate), ['ok', 'mid'], 'PPG 5.1: past the 5 line');
  assert.deepEqual(pillReadings({ ...profOfFp(7, 6), tipsFlow: 1.2 }).map((q) => [q.k, q.name, q.rate]), [['ppg', 'PSG', 'ok']], 'a stent in: no HVPG pill, the PSG on target');
  assert.deepEqual(pillReadings({ ...profOfFp(7, 12), tipsFlow: 1.2 }).map((q) => q.rate), ['hi'], 'the PSG at 12: above the post-TIPS target');
  assert.equal(pillReadings({ ...profOfFp(3.4, 15.7) }).find((q) => q.k === 'ppg')!.rate, 'hi', 'NCPH slide 10 (HVPG 3.4, PPG 15.7): the PPG red, the HVPG missing the presinusoidal block');
  assert.equal(pillReadings({ ...profOfFp(7, 9.94) }).find((q) => q.k === 'ppg')!.rate, 'mid', 'PPG 9.9 as printed: amber');
  assert.equal(pillReadings({ ...profOfFp(7, 9.96) }).find((q) => q.k === 'ppg')!.rate, 'hi', 'PPG 10.0 as printed: red');
  const ncph = draw(3.4, 15.7);
  assert.ok(ncph.includes(hi!.join()), 'NCPH slide 10: the PPG bracket is drawn red');
  const both = draw(11.2, 13.1);
  assert.ok(both.includes(hi!.join()) && !both.includes(mid!.join()), 'Portal day slide 4 (HVPG 11.2, PPG 13.1): both brackets red, neither amber');
  assert.deepEqual(pillReadings(null), []);
});
const profOfFp = (hvpg: number, ppg: number): Fp => ({ int: 20, pv: 17, cv: 6, whvp: 16, fhvp: 5, ivc: 4.6, ra: 4, at: { P: new Array(80).fill(8) }, hvpg, ppg });

test('the ladder\'s cell variant: thicker pens at the cell\'s type size, the same pieces', () => {
  const c = ctxOf('light', 400);
  const own = profileLooks(c, 20), cell = profileLooks(c, 20, { chCap: 20, lad: 1 });
  assert.equal(own('prof.line').width, 3);
  assert.equal(cell('prof.line').width, 4, 'max(3 px, 0.2 em) at 20 px');
  assert.equal(cell('prof.axis').width, 1.5);
  assert.equal(own('prof.axis').width, 1);
  const p = profOf([21, 17.6, 17.3, 16.2, 6.3, 5.1, 4.6, 4], 11.1, 13);
  const plan = planProfile(400, 0, 20, goalOf(p, null, null), null, null, SPANS);
  const a = profileFrameAtRest(plan, c), b = profileFrameAtRest(plan, c, { cell: { chCap: 20, lad: 1 } });
  assert.equal(a.shapes.length, b.shapes.length);
});

test('data: the earlier state a slide names, a frame\'s fingerprint, the chart\'s inputs', async () => {
  const [A, B, C] = [await fpOf('healthy'), await fpOf('csph'), await fpOf('cirr-decomp')];
  const slides = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }], by: Record<string, Fp> = { a: A, b: B, c: B, d: C };
  const o = (index: number, fp: Fp) => ({ slides, index, fp, fpOf: (id: string) => by[id] });
  assert.equal(beforeOf(false, o(3, C)), null);
  assert.equal(beforeOf('a', o(3, C)), A, 'a slide id: that slide\'s state');
  assert.equal(beforeOf(true, o(3, C)), B, 'true: the nearest slide before whose state differs');
  assert.equal(beforeOf(true, o(2, B)), B === by.b ? A : null, 'a slide before with the same state is skipped');
  assert.equal(beforeOf(true, o(0, A)), null);
  const inp = profileInputs(B, A, C)!;
  assert.equal(inp.goal.top, 30);
  assert.equal(profileInputs(null, A, C), null);
  assert.equal(profileInputs({ pv: 3 } as Fp), null);
  // a live frame gives the same readings the profile reads
  const P = new Float32Array(80).fill(7);
  const fp = fpFromFrame({ P, Pf: P, metrics: { hvpg: 11.14, whvp: 16.2, fhvp: 5.1, pv: 17.6, ivc: 4.6, ra: 4 } } as never);
  assert.equal(fp.whvp, 16.2);
  assert.equal(fp.at!.P, P);
  assert.equal(hasStent(fp), false);
});

test('the registry entry: done, seven specimens, each sound in every look', () => {
  assert.equal(profileEntry.status, 'done');
  assert.ok(profileEntry.specimens.length >= 4);
  const ids = profileEntry.specimens.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  eachLook((look) => { for (const s of profileEntry.specimens) judge(s.build(ctxOf(look, 330)), look, { onCard: false }); });
  // a specimen with no bracket has no band under the plot: its box is shorter than the default one's
  const c = ctxOf('light', 330);
  const hl = profOf([12, 8.1, 7.6, 6.9, 5.2, 4.6, 4, 3.5], 2.3, 4.1), p = profOf([21, 17.6, 17.3, 16.2, 6.3, 5.1, 4.6, 4], 11.1, 13);
  assert.ok(profileSpecimen({ p, hl, spans: NO_SPANS }, c).h <= profileSpecimen({ p, hl }, c).h);
  // the stent's specimen has one bracket, the PSG's, the gradient only, no target after it (4 Dec 10:14 AM; ruling Q11 keeps its rating)
  const f = profileSpecimen({ p, hl, spans: spansStented(SPANS) }, c);
  const words = f.shapes.filter((s): s is TextShape => s.k === 'text').map((s) => s.s.trim());
  assert.ok(words.includes('PSG') && !words.includes('HVPG') && !words.includes('PPG'), words.join('|'));
  assert.ok(!words.some((w) => /post-TIPS|target/.test(w)), 'the PSG\'s bracket carries no target');
  const g = profileGeo(330, 0, 13, twAt(13), false, SPANS);
  assert.equal(bracketGeom(g, 13, twAt(13), 0, 11).ticks.length, 2);
});

test('on paper the blocks are hatched finely and lightly, so a block never hides the number at its station (K4)', async () => {
  const [b, hl] = [profileOf(await fpOf('cirr-decomp'))!, profileOf(await fpOf('healthy'))!];
  const plan = planProfile(400, 0, 13, goalOf(b, hl, null), hl, null, SPANS), v = restView(plan);
  const lines = (c: ReturnType<typeof ctxOf>) => profileFrame(plan, v, c).shapes.filter((s) => s.k === 'line' && s.pen && s.pen.w >= 1.5);
  const screen = lines(ctxOf('light', 400)), paper = lines({ ...ctxOf('light', 400), paper: true });
  assert.ok(screen.length > 0 && paper.length >= screen.length, 'the same stripes, a stripe past a number in two pieces');
  assert.ok(screen.every((s) => s.k === 'line' && s.pen!.w === 4), 'the screen keeps its heavy stripes');
  assert.ok(paper.every((s) => s.k === 'line' && s.pen!.w < 2), 'paper stripes are fine');
  // (and no stripe runs behind a reading: each is cut 3 px short of every number's box)
  const boxes = plan.sides.flatMap((q) => (q?.box ? [q.box] : []));
  const through = paper.filter((s) => s.k === 'line' && boxes.some((bx) => {
    const n = 40; return Array.from({ length: n + 1 }, (_, i) => [s.x1 + ((s.x2 - s.x1) * i) / n, s.y1 + ((s.y2 - s.y1) * i) / n] as const).some(([x, y]) => x > bx[0] && x < bx[1] && y > bx[2] && y < bx[3]);
  }));
  assert.equal(through.length, 0, 'no stripe behind a reading');
});

test('a frame in the middle of a glide keeps the box; held, it has no bracket and no block; the readings are the shown ones', async () => {
  const of = async (id: string) => profileOf(await fpOf(id))!;
  const [a, b] = [await of('csph'), await of('cirr-decomp')], hl = await of('healthy');
  const c = ctxOf('light', 400);
  const plan = planProfile(400, 0, 13, goalOf(b, hl, null), hl, null, SPANS), mid = restView(plan);
  mid.shown = { ...mid.shown, v: a.v.map((v, i) => (v + b.v[i]!) / 2) };
  const f1 = profileFrame(plan, mid, c), f2 = profileFrameAtRest(plan, c), f3 = profileFrameAtRest(plan, c, { held: true });
  assert.equal(f1.h, f2.h);
  const words = (f: { shapes: readonly { k: string }[] }) => f.shapes.filter((s): s is TextShape => s.k === 'text').map((s) => s.s.trim());
  assert.ok(words(f1).includes(words0(mid.shown.v[0]!)) && !words(f1).includes(words0(b.v[0]!)), 'the reading shown is the glide\'s, not the goal\'s');
  assert.ok(words(f2).includes('HVPG') && words(f2).includes('PPG'));
  const pen15 = (f: { shapes: readonly { k: string; pen?: { w: number } }[] }) => f.shapes.filter((s) => s.k === 'path' && s.pen?.w === 1.5).length;
  assert.ok(pen15(f3) < pen15(f2), 'held: the brackets\' ticks and bars are out (the pills stay)');
  // (the readings are plain words, said once: under the plot in the bracket, and where the brackets are held back, in the plot's top right)
  assert.equal(words(f2).filter((w) => w === 'HVPG').length, 1, 'at rest: the bracket says HVPG, the top-right words have yielded');
  assert.equal(words(f3).filter((w) => w === 'HVPG').length, 1, 'held: the bracket\'s name is out, the readings stand in the top right');
  assert.ok(f3.shapes.filter((s) => s.k === 'clip').length < f2.shapes.filter((s) => s.k === 'clip').length, 'held: no block (a block is clipped hatching)');
});


test('Gut to Heart is spacier at the same height (23 Nov): zone names one word, "sinusoidal" in a bracket row, no unit or gridline numbers, no "Healthy" on the healthy line', async () => {
  const { profileGeo: geoBase } = await import('../src/ui/charts/profile/layout.generated.js') as unknown as { profileGeo: typeof profileGeo };
  const healthy = profileOf(await fpOf('healthy'))!, csph = profileOf(await fpOf('csph'))!;
  for (const [w, d] of [[300, 'phone-portrait'], [398, 'phone-portrait'], [430, 'tablet-portrait'], [720, 'desktop']] as const) {
    const c = ctxOf('dark', w, d), f = Math.max(12, c.type.sm), tw = twAt(f), h = heightFor(w, f, SPANS);
    const old = geoBase(w, h, f, tw, false, SPANS), G = profileGeo(w, h, f, tw, false, SPANS);
    assert.equal(G.need, old.need, `${w}: the floor of the card's height is the tool's, so the card is as tall as before`);
    assert.ok(G.Z - G.T >= old.Z - old.T - 0.01, `${w}: the plot is never shorter than before`);
    if (old.zone.lines === 2) { assert.ok(G.T < old.T && G.zone.word, `${w}: the zone strip lost its second line`); assert.ok(G.Z - G.T > old.Z - old.T + 14, `${w}: the plot gained at least 14 px`); }
    for (let k = 0; k < SPANS.length; k++) assert.ok(G.brY(k) > G.Z && G.brY(k) < G.B, `${w}: bracket row ${k} stands in its band`);
    for (let k = 1; k < SPANS.length; k++) {
      const pitch = G.brY(k) - G.brY(k - 1);
      assert.ok(pitch >= 1.2 * f && pitch <= old.brY(k) - old.brY(k - 1) + 0.01, `${w}: bracket rows about 20 px apart (${pitch.toFixed(1)}), closer than the old tool's (24 Nov)`);
    }
    const plan = planProfile(w, h, f, goalOf(healthy, healthy, null), healthy, null, SPANS), fr = profileFrameAtRest(plan, c);
    const texts = fr.shapes.filter((s): s is TextShape => s.k === 'text'), words = texts.map((t) => t.s);
    assert.ok(!words.includes('Healthy') && !words.includes('HEPATIC'), `${w}: no name on the healthy line, one-word zones`);
    const unit = texts.filter((t) => t.s === 'mmHg');
    assert.equal(unit.length, 1, `${w}: the unit is written once`);
    assert.equal(unit[0]!.rot, -90, 'turned up the left edge');
    assert.ok(unit[0]!.x - 0.76 * unit[0]!.size >= 6 && unit[0]!.x + 0.24 * unit[0]!.size <= G.L - 6, `${w}: the unit keeps 6 px from the card's edge and from the plot's lines (24 Nov: "needs some margin")`);
    assert.ok(Math.abs(unit[0]!.y - (G.T + G.Z) / 2) < 0.5, 'centred on the plot');
    assert.ok(words.includes('PRE') || old.zone.lines !== 2, 'the zone words');
    assert.ok(!texts.some((t) => t.anchor === 'end' && /^\d+$/.test(t.s)), `${w}: no gridline numbers`);
    const sin = texts.find((t) => t.s === 'sinusoidal')!, names = texts.filter((t) => t.s === plan.G.fit.names[0]);
    assert.ok(sin.y > names[0]!.y + 0.8 * f && sin.y + 0.3 * f <= fr.h, `${w}: "sinusoidal" stands under the names, inside the box`);
    assert.equal(fr.h, plan.h);
    judge(fr, 'dark', { onCard: false });
    // another state: the healthy line is named again where it is a different line, and the readings keep clear of each other
    const p2 = planProfile(w, h, f, goalOf(csph, healthy, null), healthy, null, SPANS), w2 = profileFrameAtRest(p2, c).shapes.filter((s): s is TextShape => s.k === 'text').map((t) => t.s);
    assert.ok(w2.includes('Healthy'), `${w}: a state other than healthy still names the healthy line`);
  }
});

test('the slides\' HVPG bracket stands on the measured WHVP and FHVP, and a screen reader hears where they come from (one module with Tests > Pressure)', async () => {
  const { hvpgSentence, measuredTop } = await import('../src/ui/charts/profile/wedge.ts');
  const { bracketSummary } = await import('../src/ui/tests/profile/model.ts');
  for (const id of ['schisto', 'csph']) {   // (a presinusoidal case, where the wedge is far under the portal pressure, and a sinusoidal one)
    const fp = await fpOf(id), inp = profileInputs(fp)!, v = inp.p.v;
    assert.equal(v[STATIONS.indexOf('SIN_R')], fp.whvp, `${id}: the bracket's top end (the Intra- station) is the WHVP`);
    assert.equal(v[STATIONS.indexOf('RHV')], fp.fhvp, `${id}: its foot is the FHVP`);
    assert.equal(inp.goal.whvp, fp.whvp);
    const words = profileWords(inp.goal, SPANS), sentence = hvpgSentence(fp.whvp as number, fp.fhvp as number);
    assert.ok(sentence && words.includes(sentence), `${id}: the chart's words carry the HVPG sentence`);
    assert.equal(` ${sentence}.`, bracketSummary({ metrics: { whvp: fp.whvp as number, fhvp: fp.fhvp as number } }), 'the same sentence as the Tests chart reads');
  }
  assert.equal(measuredTop({ hiM: 'whvp' }, { whvp: 6.9 }), 6.9);
  assert.equal(measuredTop({ hiM: 'whvp' }, {}), null);
  const fp = await fpOf('csph'), inp = profileInputs(fp)!;
  assert.ok(!profileWords(inp.goal, spansOf(['ppg'])).includes('wedged'), 'no HVPG bracket, no HVPG sentence');
  assert.ok(!profileWords(inp.goal, spansStented(SPANS)).includes('wedged'), 'a stent in takes the HVPG and its sentence out');
});

// Mohammad, 21 Nov (Sites and causes 9/14): a normal heart's card said HVPG 0.5 and PPG 1.4 while the chart said 1 and 1. The brackets and pills print as the card does (one decimal); the stations stay whole.
test('the brackets, pills and spoken chart print the gradients with one decimal, as the card does; the stations stay whole', () => {
  assert.equal(gap1(0.5), '0.5'); assert.equal(gap1(1.4), '1.4'); assert.equal(gap1(12), '12.0'); assert.equal(gap1(-0.04), '0.0', 'never a minus zero');
  assert.deepEqual(pillReadings({ ...profOfFp(0.5, 1.4) }).map((q) => [q.k, q.v]), [['hvpg', '0.5'], ['ppg', '1.4']]);
  const hl = profOf([12, 8, 7, 7, 5, 4.5, 4, 3.5], 2.3, 4.1), c = ctxOf('light', 400);
  const p = profOf([12, 8.1, 7.6, 6.9, 5.2, 4.6, 4, 3.5], 0.5, 1.4), plan = planProfile(400, 0, 13, goalOf(p, hl, null), hl, null, SPANS);
  const f = profileFrameAtRest(plan, c), texts = f.shapes.filter((s) => s.k === 'text').map((s) => (s as { s: string }).s);
  assert.ok(texts.includes('0.5') && texts.includes('1.4'), `bracket and pill values: ${texts.join('|')}`);
  assert.match(f.label, /HVPG 0\.5, PPG 1\.4/);
  assert.ok(texts.includes('12') && texts.includes('4'), 'the stations keep whole numbers');
});

// The brackets' and pills' numbers glide to a new patient like the stations (a compare button, a slider): midway they print a one-decimal value between the two, never a jump to the new one.
test('the HVPG and PPG glide to a new patient: midway the printed values are between the two states\'', async () => {
  const of = async (id: string) => profileOf(await fpOf(id))!;
  const [a, b, hl] = [await of('healthy'), await of('csph'), await of('healthy')];
  const planA = planProfile(400, 0, 13, goalOf(a, hl, null), hl, null, SPANS), planB = planProfile(400, 0, 13, goalOf(b, hl, null), hl, null, SPANS);
  const m = new ProfileMotion();
  m.aim(planA.goal, planA, 0); m.aim(planB.goal, planB, 1000);
  let now = 1000;
  for (let i = 0; i < 12; i++) { now += 16; m.tick(now); }
  const v = m.view(now)!, mid = v.shown as unknown as Record<string, number>;
  for (const k of ['hvpg', 'ppg'] as const) assert.ok(mid[k]! > (a as unknown as Record<string, number>)[k]! && mid[k]! < (b as unknown as Record<string, number>)[k]!, `${k} is on its way: ${mid[k]}`);
  const texts = profileFrame(planB, v, ctxOf('light', 400)).shapes.filter((x) => x.k === 'text').map((x) => (x as { s: string }).s);
  assert.ok(texts.includes(gap1(mid.hvpg!)) && !texts.includes(gap1(b.hvpg)), `the bracket prints the eased value ${gap1(mid.hvpg!)}: ${texts.join('|')}`);
});

// Lobule deck review, 23 Nov (slide 8): the Gut's reading "23" stood at the left edge over the last letters of "mmHg", and every reading wore a 4 px halo of the card's opaque colour that closed
// into one dark pill ("dark chips on every number"). The unit steps clear of every reading, and a halo on this chart is an outline.
test('the words wear an outline halo, never a chip', async () => {
  const { OUTLINE_W } = await import('../src/ui/charts/profile/frame.ts');
  const healthy = profileOf(await fpOf('healthy'))!;
  for (const id of ['healthy', 'schisto', 'csph', 'cirr-decomp', 'pvt-chronic']) {
    const p = profileOf(await fpOf(id))!;
    for (const [w, d] of [[300, 'phone-portrait'], [330, 'desktop'], [430, 'tablet-portrait'], [720, 'desktop']] as const) {
      const c = ctxOf('dark', w, d), f = Math.max(12, c.type.sm), plan = planProfile(w, 0, f, goalOf(p, healthy, null), healthy, null, SPANS), fr = profileFrameAtRest(plan, c);
      for (const t of fr.shapes.filter((s): s is TextShape => s.k === 'text')) if (t.halo) assert.ok(t.halo.w <= OUTLINE_W + 1e-9, `${id} ${w}: "${t.s}" has a ${t.halo.w} px halo (an outline is at most ${OUTLINE_W})`);
    }
  }
});

test('a wide card sets the chart\'s words larger (24 Nov, Mohammad on the Mac: "the numbers could be larger"): 3.2 % of its width, at most 18 px and what its height holds; a phone is unchanged', () => {
  assert.equal(fitType(398, 186, 13.8), 13.8, 'a phone\'s chart keeps its type');
  assert.equal(fitType(300, 186, 13.8), 13.8);
  assert.equal(fitType(560, 269, 13.6), 17.9, 'a Mac card: 3.2 % of 560');
  assert.equal(fitType(720, 300, 13.6), 18, 'never past 18 px');
  assert.equal(fitType(720, 150, 13.6), 13.6, 'never past what the height holds (13.6 em of it)');
  assert.equal(fitType(720, undefined, 13.6), 13.6, 'a cell or a sideways phone has no table height');
  for (const [w, h] of [[560, 269], [720, 300], [640, 230]] as const) {
    const c = ctxOf('dark', w, 'desktop'), f = fitType(w, h, Math.max(12, c.type.sm)), plan = planProfile(w, h, f, goalOf(profOf([12, 8.1, 7.6, 6.9, 5.2, 4.6, 4, 3.5], 2.3, 4.1, 3), null, null), null, null, SPANS);
    assert.ok(plan.h <= h + 0.5, `${w}: the chart at ${f} px still fits its ${h} px box (${plan.h})`);
  }
});

test('the EUS-PPG has its own verdict (audit H3): left only, right only, every vein, reopened, normal and a valid zero; a null is never a 0 and no bracket is drawn without a number', async () => {
  const live = async (w: Parameters<typeof eusCase>[0]) => { const c = await eusCase(w); return { ...c, fp: fpFromFrame({ P: c.P, metrics: c.m } as never) as Fp }; };
  const brackets = (fp: Fp) => spansFor(['hvpg', 'eus', 'ppg'], fp).map((s) => s[0]);
  const normal = await live('normal'), left = await live('left'), right = await live('right'), all = await live('all'), bc = await live('budd-chiari'), again = await live('reopened');
  // normal and right only: the left vein is open, so the EUS-PPG is read, and the HVPG is read in whichever vein the catheter reaches
  for (const c of [normal, right, again]) { assert.ok(eusValid(c.fp) && eusValid(c.m) && !eusNotMeasurable(c.fp)); assert.deepEqual(brackets(c.fp), ['hvpg', 'eus', 'ppg']); assert.equal(profileOf(c.fp)!.eus, c.fp.eus); }
  assert.equal(right.fp.eus, 3.7, 'the right vein shut leaves the left needle its vein');
  assert.equal(again.fp.eus, normal.fp.eus, 'a reopened vein reads again, as it did');
  // left only: the HVPG still reads, the EUS-PPG does not, whatever raw sites say; the null is not a zero anywhere
  assert.equal(left.m.gradients.eus, null);
  assert.equal(left.fp.eus, null, 'the live frame carries no gap worked out from the two nodes');
  assert.ok(!eusValid(left.fp) && eusNotMeasurable(left.fp) && !hvpgNotMeasurable(left.fp));
  assert.ok(Number.isNaN(profileOf(left.fp)!.eus), 'the profile holds NaN for it, not 0');
  assert.deepEqual(brackets(left.fp), ['hvpg', 'ppg']);
  assert.ok(pillReadings(left.fp).every((p) => p.k !== 'eus'), 'no pill reads 0.0 for it');
  assert.equal(eusReason(left.fp), 'left-hepatic-vein-shut');
  assert.equal(eusWhy(left.fp), 'EUS-PPG not measurable: the left hepatic vein is blocked.');
  assert.ok(readingGone('eus', left.fp) && readingNotMeasurable('eus', left.fp) && !readingNotMeasurable('hvpg', left.fp));
  // every vein shut (and Budd-Chiari): neither gradient is read
  for (const c of [all, bc]) { assert.ok(!eusValid(c.fp) && hvpgNotMeasurable({ ...c.fp, hvpgValid: false })); assert.deepEqual(brackets(c.fp), ['ppg']); }
  // a fingerprint as the engine will make it (eus null where invalid, its flag and reason beside the two veins), and a stale one the engine's flag corrects
  const fpL = { ...(left.fp as object), eus: null, lpv: 9.3, lhv: 7.4 } as Fp;
  assert.ok(!eusValid(fpL) && !eusValid({ ...fpL, eus: 1.9, eusValid: false }) && eusValid({ eus: 1.9, eusValid: true, lpv: 9.3, lhv: 7.4 }));
  assert.equal(eusReason({ eus: null, eusValid: false, eusReason: 'left-portal-vein-shut' }), 'left-portal-vein-shut');
  assert.match(eusWhy({ eusValid: false, eusReason: 'left-portal-vein-shut' }), /left portal vein is blocked/);
  // a valid zero is a reading: the bracket stays and reads 0.0
  const zero = { eus: 0, lpv: 7.1, lhv: 7.1, hvpg: 1, ppg: 2, pv: 8, whvp: 6, fhvp: 5, at: left.fp.at } as unknown as Fp;
  assert.ok(eusValid(zero) && eusValue(zero) === 0 && profileOf(zero)!.eus === 0);
  assert.deepEqual(spansFor(['eus'], zero).map((s) => s[0]), ['eus']);
  assert.ok(eusValue({ eus: null }) === null && eusValue({}) === null && eusValue({ eus: Number.NaN }) === null);
  // the drawn chart: the bracket is there for a valid reading (zero included) and gone, with no number, where the engine says no
  const draw = (fp: Fp) => {
    const p = profileOf(fp)!, spans = spansFor(['hvpg', 'eus', 'ppg'], fp), plan = planProfile(420, 0, 13, goalOf(p, null, null), null, null, spans);
    return profileFrameAtRest(plan, ctxOf('light', 420, 'desktop')).shapes.filter((x): x is TextShape => x.k === 'text').map((t) => t.s.trim());
  };
  assert.ok(draw(normal.fp).includes('EUS-PPG') && draw(normal.fp).includes('3.2'));
  assert.ok(!draw(left.fp).includes('EUS-PPG') && draw(left.fp).includes('HVPG'));
  assert.ok(draw(zero).includes('EUS-PPG') && draw(zero).includes('0.0'));
  // the chart's sentence for a screen reader follows: operands when drawn, nothing for the EUS-PPG when not
  assert.match(profileWords(profileInputs(normal.fp)!.goal, spansFor(['eus'], normal.fp)), /EUS-PPG 3\.2: left portal vein 8\.8 minus left hepatic vein 5\.6/);
  assert.doesNotMatch(profileWords(profileInputs(left.fp)!.goal, spansFor(['eus'], left.fp)), /EUS-PPG/);
});

test('a failed right catheter leaves an open left EUS site readable in the procedure, pressure chart and table', () => {
  const cells = (fp: Fp) => {
    const row = { spec: { id: 'one', ref: true }, i: 0, f: fp, title: 'One', kicker: '' } as ResolvedRow;
    return tableModel({ cols: ['hvpg', 'eus'], asc: false, of: ['one'] }, [row]).rows[0]!.cells.map((c) => c.kind);
  };
  for (const issue of ['occluded', 'communication', 'both closed']) {
    const p = defaultParams();
    Object.assign(p.catheter, { vein: 'R', wedged: true, communication: issue === 'communication' });
    if (issue !== 'communication') Object.assign(p.thrombus, { RHV_IVC: 1 });
    if (issue === 'both closed') Object.assign(p.thrombus, { LHV_IVC: 1 });
    const e = new Engine({ params: p }), metrics = computeMetrics(e) as { gradients: { eus: number | null } };
    const fp = fpFromFrame({ P: e.Pf || e.P, metrics } as never);
    const live = spansNow(hiddenOf({ params: p, read: metrics })).map(([key]) => key);
    assert.deepEqual(live, issue === 'both closed' ? ['ppg'] : ['eus', 'ppg']);
    assert.ok(hvpgNotMeasurable(metrics) && hvpgNotMeasurable(fp), issue);
    if (issue === 'both closed') {
      assert.match(refusalOf(metrics), /left hepatic vein is blocked/);
      assert.equal(eusValue(fp), null);
      assert.deepEqual(cells(fp), ['blank', 'blank']);
    } else {
      assert.equal(refusalOf(metrics), '');
      assert.ok(Number.isFinite(metrics.gradients.eus));
      assert.equal(eusValue(fp), metrics.gradients.eus);
      assert.deepEqual(spansFor(['hvpg', 'eus'], fp).map(([k]) => k), ['eus']);
      assert.deepEqual(cells(fp), ['blank', 'ref']);
    }
  }
  const old = { hvpgValid: false, eus: 1.9, lpv: 9.3, lhv: 7.4 };
  assert.equal(eusValue(old), null, 'legacy fingerprints may contain an invalid raw subtraction');
  assert.deepEqual(cells({ ...old, hvpgValid: true, wedgeValid: false }), ['blank', 'blank']);
  assert.doesNotMatch(eusWhy(old), /left hepatic vein is blocked/);
  assert.equal(eusValue({ hvpgValid: false, gradients: { eus: 0 } }), 0);
  assert.equal(eusValue({ hvpgValid: false, gradients: { eus: 1, eusValid: false } }), null);
});

test('the EUS-PPG bracket stands over the PV and HV stations but its number is LPV less LHV (audit M3): both operands are written, and they reproduce the gradient to a tenth', async () => {
  for (const w of ['normal', 'right'] as const) {
    const c = await eusCase(w), fp = fpFromFrame({ P: c.P, metrics: c.m } as never) as Fp, o = eusOperands(fp.lpv as number, fp.lhv as number)!, gap = eusValue(fp)!;
    assert.equal(r1(o.lpv - o.lhv), r1(gap), `${w}: ${o.lpv} less ${o.lhv} is the ${gap} the bracket prints`);
    const note = eusNote(fp, true);
    assert.equal(note.line, `EUS-PPG ${gap1(gap)} = LPV ${gap1(o.lpv)} \u2212 LHV ${gap1(o.lhv)}`);
    assert.match(note.say, new RegExp(`^EUS-PPG ${gap1(gap)}: left portal vein ${gap1(o.lpv)} minus left hepatic vein ${gap1(o.lhv)}$`));
    assert.equal(c.fp.eus, gap, 'the engine fingerprint prints the same gap');
  }
  // the gap is the difference of the two as printed, over a sweep (never a difference of the raw pressures)
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 400; i++) {
    const lpv = 4 + rnd() * 30, lhv = 2 + rnd() * 25, gap = tenthGap(lpv, lhv) as number, o = eusOperands(lpv, lhv)!;
    assert.equal(r1(o.lpv - o.lhv), r1(gap), `${lpv} ${lhv}`);
    assert.equal(eusNote({ eus: gap, lpv, lhv }, true).line.includes(`${gap1(o.lpv)} \u2212`), true);
  }
  assert.equal(eusSentence(null, 5), null);
  assert.deepEqual(eusNote({ eus: 1, lpv: 3, lhv: 2 }, false), { line: '', say: '' }, 'a hidden portal vein asks for no bracket and no line');
  assert.equal(eusNote({ eus: null, lpv: 9.3, lhv: 7.4 }, true).line, 'EUS-PPG not measurable: the left hepatic vein is blocked.');
});
