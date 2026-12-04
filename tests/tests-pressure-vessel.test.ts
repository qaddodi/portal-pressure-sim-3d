// Tests > Pressure chart (Mohammad, 3 Dec 2026: D, then the subway band, round 12 V1, docs/approved/tests-pressure-chart.md): the slide card's chart, no red block, the subway band over it in one
// panel with the HVPG, EUS-PPG and PPG brackets in a strip right under the band, at the Mac pane's and the iPhone 440's sizes, in every look; and the grid shape the band is drawn with.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NODES } from '../src/engine/hales/portal/topology.js';
import { ctxOf } from './charts-helpers.ts';
import { goalOf, profileOf, fitType, spansOf, type Fp, type Span } from '../src/ui/charts/profile/model.ts';
import { ProfileMotion } from '../src/ui/charts/profile/glide.ts';
import { planBelow, belowFrame, stripHeight, bracketStrip, GAP_BELOW } from '../src/ui/charts/profile/inside.ts';
import { tessellate } from '../src/ui/charts/geometry.ts';
import { blend, compatible } from '../src/ui/charts/morph.ts';
import { frameSvg } from '../src/ui/charts/svg.ts';
import { spansNow } from '../src/ui/tests/profile/spans.ts';
import { HV_BLOCKED, HV_STENTED } from '../src/ui/tests/hidden.ts';
import { PSG } from '../src/engine/hv-flag.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';
import type { Frame, GridShape, Shape } from '../src/ui/charts/scene.ts';

const IDX = Object.fromEntries((NODES as { id: string }[]).map((n, i) => [n.id, i]));
const K = ['INT', 'CONF', 'RPV', 'SIN_R', 'CV_R', 'RHV', 'IVCS', 'RA'];
const fpOf = (v: number[], m: Record<string, number>): Fp => { const P = new Float32Array(NODES.length); K.forEach((k, i) => (P[IDX[k]!] = v[i]!)); return { ...m, at: { P } }; };
const HEALTHY = fpOf([12.1, 8.1, 7.6, 7.3, 5.2, 4.6, 4.0, 3.5], { whvp: 6.9, fhvp: 4.6, hvpg: 2.3, pv: 8.1, ivc: 4.0, ppg: 4.1, eus: 3.5, int: 12.1, cv: 5.2, ra: 3.5 });
const CIRR = fpOf([24.2, 21.3, 20.4, 19.8, 7.4, 6.2, 5.2, 4.6], { whvp: 20.1, fhvp: 6.2, hvpg: 13.9, pv: 21.3, ivc: 5.2, ppg: 16.1, eus: 15.1, int: 24.2, cv: 7.4, ra: 4.6 });
// the chart boxes of the mocks: the Mac pane (568 x 659) and the iPhone 440 (408 x 480)
const SIZES = [['mac', 568, 659, 'desktop'], ['iphone-440', 408, 480, 'phone-portrait']] as const;

const ALL = spansOf(['hvpg', 'eus', 'ppg']);
function frameAt(fp: Fp, w: number, h: number, dev: 'desktop' | 'phone-portrait', look: string, spans: Span[] = ALL) {
  const c = { ...ctxOf(look as never, w, dev), look } as Parameters<typeof belowFrame>[2];
  const p = profileOf(fp)!, hl = profileOf(HEALTHY);
  const goal = { ...goalOf(p, hl, null), whvp: fp.whvp as number, fhvp: fp.fhvp as number };
  const plan = planBelow(w, h, Math.max(12, c.type.sm), goal, hl, null, spans, 'Snapshot A');
  assert.ok(plan, `${w} x ${h}: the chart fits over its strips`);
  const m = new ProfileMotion(); m.reduce = true; m.aim(goal, plan!, 0); m.tick(0);
  const fr = belowFrame(plan!, m.view(0)!, c), top = plan!.h + bracketStrip(plan!.f, spans.length) + GAP_BELOW;
  return { fr, plan: plan!, top, th: stripHeight(w) };
}
const circles = (fr: Frame) => fr.shapes.filter((s): s is Extract<Shape, { k: 'circle' }> => s.k === 'circle');
const grids = (fr: Frame) => fr.shapes.filter((s): s is GridShape => s.k === 'grid');
const texts = (fr: Frame) => fr.shapes.filter((s): s is Extract<Shape, { k: 'text' }> => s.k === 'text');

test('the pane draws the slide card chart with the subway strip under the names, as tall as its box, at the Mac and iPhone 440 sizes, in every look', () => {
  for (const look of LOOK_IDS) for (const [, w, h, dev] of SIZES) for (const fp of [HEALTHY, CIRR]) {
    const { fr, top, th } = frameAt(fp, w, h, dev, look);
    assert.equal(fr.h, h, 'the band and the strip take their room from the chart: the box keeps its height');
    assert.ok(top + th <= h + 0.5, `strip foot ${top + th} within the box ${h}`);
    // three gut tracks, two liver side tracks, the main line; a stop at each of the eight stations
    assert.equal(grids(fr).length, 6);
    assert.equal(circles(fr).length, 8);
    for (const g of grids(fr)) for (let i = 0; i < g.xs.length; i++) {
      assert.ok(g.xs[i]! >= -2 && g.xs[i]! <= w + 0.5, `x ${g.xs[i]} inside the box`);
      for (let j = 0; j < g.rows; j++) { const y = g.ys[i * g.rows + j]!; assert.ok(y >= top && y <= top + th, `y ${y} inside the strip under the names`); }
    }
    for (const c of circles(fr)) assert.ok(c.cy - c.r >= top && c.cy + c.r <= top + th && c.fill && c.pen, 'a ringed stop inside the strip');
    // the right atrium is the end of the line: its ring the largest
    const cs = circles(fr);
    assert.ok(cs[7]!.r > cs[0]!.r);
  }
});

test('no red block; the HVPG, EUS-PPG and PPG brackets stand between the plot and the x axis, PPG lowest; the names and the strip under the axis', () => {
  for (const [, w, h, dev] of SIZES) for (const fp of [HEALTHY, CIRR]) {
    const { fr, plan, top } = frameAt(fp, w, h, dev, 'black');
    assert.equal(fr.shapes.filter((s) => s.k === 'clip').length, 1, 'one clip, the panel: no hatched block');
    const strip = bracketStrip(plan.f, 3), foot = plan.G.B, axis = foot + strip;
    const ys = ['HVPG ', 'EUS-PPG ', 'PPG '].map((name) => {
      const t = texts(fr).find((s) => s.s === name);
      assert.ok(t, `${name.trim()} is drawn`);
      assert.ok(t!.y > foot && t!.y < axis, `${name.trim()} between the plot's foot ${foot} and the axis ${axis} (${t!.y.toFixed(1)})`);
      return t!.y;
    });
    assert.ok(ys[0]! < ys[1]! && ys[1]! < ys[2]!, 'HVPG, then EUS-PPG, then PPG');
    // the x axis moved to the strip's foot; the station names under it; the circuit strip under the names
    const ax = fr.shapes.find((s) => s.k === 'line' && Math.abs(s.y1 - axis) < 0.5);
    assert.ok(ax, 'the x axis stands under the brackets');
    const gut = texts(fr).find((s) => s.s === 'Gut')!, ra = texts(fr).find((s) => s.s === 'RA')!;
    assert.ok(gut.y > axis && ra.y > axis && gut.y < top, 'the names stand under the axis and over the strip');
    // one panel: the clip and the zones' tints reach from the top to the foot, and the zone names stand at the top
    const clip = fr.shapes.find((s) => s.k === 'clip') as Extract<Shape, { k: 'clip' }>;
    assert.equal(clip.y, 0);
    assert.equal(clip.y + clip.h, h);
    const zones = texts(fr).filter((s) => /^(PRE|INTRA|POST)/.test(s.s));
    assert.equal(zones.length, 3);
    for (const z of zones) assert.ok(z.y > 0 && z.y < foot - strip, `${z.s} at ${z.y}`);
    const circ = circles(fr);
    for (const x of circ) assert.ok(x.cy > gut.y, 'the stops stand under the names');
  }
});

test('the line: each station\'s pressure colour over its own column, flat across; the gut tracks fade in from nothing', () => {
  const { fr, plan } = frameAt(CIRR, 568, 659, 'desktop', 'black');
  const g = grids(fr), main = g[g.length - 1]!, R = main.rows;
  for (const cp of g.slice(0, 3)) assert.equal(cp.cs[3], 0, 'a gut track\'s open end fades to nothing');
  const col = (i: number) => { const c = main.xs.findIndex((x) => x >= plan.G.x(i)); return main.cs.slice(c * R * 4, c * R * 4 + 4); };
  // the portal vein reads pink-high (more red than blue), the atrium blue-low (more blue than red), as the chart line does
  const pv = col(1), ra = col(7);
  assert.ok(pv[0]! > pv[2]! && ra[2]! > ra[0]!, `PV ${pv.map((v) => v.toFixed(2))} RA ${ra.map((v) => v.toFixed(2))}`);
  assert.equal(pv[3], 1);
  // flat across: the top and the foot of a column carry one colour
  const c = main.xs.findIndex((x) => x >= plan.G.x(3));
  assert.deepEqual(main.cs.slice(c * R * 4, c * R * 4 + 4), main.cs.slice(c * R * 4 + 4, c * R * 4 + 8));
});

test('a new state of the same box glides: the band keeps its shape count, so the painter blends its colours', () => {
  for (const [, w, h, dev] of SIZES) {
    const a = frameAt(HEALTHY, w, h, dev, 'black').fr, b = frameAt(CIRR, w, h, dev, 'black').fr;
    const ga = grids(a), gb = grids(b);
    assert.equal(ga.length, gb.length);
    ga.forEach((x, i) => { assert.equal(x.xs.length, gb[i]!.xs.length); assert.equal(x.cs.length, gb[i]!.cs.length); });
    const mid = blend({ ...a, shapes: ga }, { ...b, shapes: gb }, 0.5);
    assert.ok(compatible({ ...a, shapes: ga }, { ...b, shapes: gb }));
    const last = ga.length - 1, m = mid.shapes[last] as GridShape, q = 3 * m.rows * 4 + 1;
    assert.ok(Math.abs(m.cs[q]! - (ga[last]!.cs[q]! + gb[last]!.cs[q]!) / 2) < 1e-6, 'colours mix halfway');
  }
});

test('the grid shape: two triangles a cell, every vertex its own colour premultiplied; on paper each cell one flat colour', () => {
  const g: GridShape = { k: 'grid', rows: 2, xs: [0, 10, 20], ys: [0, 4, 0, 4, 0, 4], cs: [1, 0, 0, 1, 1, 0, 0, 0.5, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1] };
  const m = tessellate([g]);
  assert.equal(m.triangles, 4);
  // (the second vertex of the first triangle is column 1, row 0: blue at full strength)
  assert.deepEqual([...m.verts.slice(6, 12)], [10, 0, 0, 0, 1, 1]);
  // (the third is column 0, row 1: red at half strength, premultiplied)
  assert.deepEqual([...m.verts.slice(12, 18)], [0, 4, 0.5, 0, 0, 0.5]);
  const svg = frameSvg({ w: 20, h: 4, label: 'g', shapes: [g] });
  assert.equal((svg.match(/<path /g) ?? []).length, 2);
});

test('the brackets the case allows: HVPG, EUS-PPG and PPG; no HVPG when it is unmeasured or blocked; no EUS-PPG when the hepatic vein is blocked; beside a stent the PPG is the PSG and no HVPG; a hidden portal vein takes the PPG and the EUS-PPG', () => {
  const ks = (h: ReadonlySet<string> | null) => spansNow(h).map(([k, n]) => `${k}:${n}`);
  assert.deepEqual(ks(null), ['hvpg:HVPG', 'eus:EUS-PPG', 'ppg:PPG']);
  assert.deepEqual(ks(new Set(['trueHVPG'])), ['eus:EUS-PPG', 'ppg:PPG']);
  assert.deepEqual(ks(new Set(['trueHVPG', HV_BLOCKED])), ['ppg:PPG']);
  assert.deepEqual(ks(new Set(['trueHVPG', HV_STENTED])), ['eus:EUS-PPG', `ppg:${PSG.short}`]);
  assert.deepEqual(ks(new Set(['pv'])), ['hvpg:HVPG']);
  // (the EUS-PPG spans the portal vein to the hepatic vein: Mohammad, "PV-HV for this graph")
  assert.deepEqual(spansNow(null)[1]!.slice(2), ['CONF', 'RHV']);
  assert.equal(spansNow(new Set([HV_STENTED])), spansNow(new Set([HV_STENTED])), 'the same list each time');
});
