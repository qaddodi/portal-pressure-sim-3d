// Tests > Pressure chart (Mohammad, 3 Dec 2026: D, then the vessel band R2a with outline O1, docs/approved/tests-pressure-chart.md): the slide card's chart with the HVPG and PPG brackets inside
// the plot, no red block, and the vessel band over it in one panel, at the Mac pane's and the iPhone 440's sizes, in every look; and the grid shape the band is drawn with.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NODES } from '../src/engine/hales/portal/topology.js';
import { ctxOf } from './charts-helpers.ts';
import { goalOf, profileOf, fitType, SPANS, type Fp, type Span } from '../src/ui/charts/profile/model.ts';
import { ProfileMotion } from '../src/ui/charts/profile/glide.ts';
import { planInside, vesselFrame, bandHeight, OUTLINE_ALPHA } from '../src/ui/charts/profile/inside.ts';
import { vesselScale, bandNeed, NAME_ROOM } from '../src/ui/charts/profile/vessel.ts';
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
const HEALTHY = fpOf([12.1, 8.1, 7.6, 7.3, 5.2, 4.6, 4.0, 3.5], { whvp: 6.9, fhvp: 4.6, hvpg: 2.3, pv: 8.1, ivc: 4.0, ppg: 4.1, int: 12.1, cv: 5.2, ra: 3.5 });
const CIRR = fpOf([24.2, 21.3, 20.4, 19.8, 7.4, 6.2, 5.2, 4.6], { whvp: 20.1, fhvp: 6.2, hvpg: 13.9, pv: 21.3, ivc: 5.2, ppg: 16.1, int: 24.2, cv: 7.4, ra: 4.6 });
// the chart boxes of the mocks: the Mac pane (568 x 659) and the iPhone 440 (408 x 480)
const SIZES = [['mac', 568, 659, 'desktop'], ['iphone-440', 408, 480, 'phone-portrait']] as const;

function frameAt(fp: Fp, w: number, h: number, dev: 'desktop' | 'phone-portrait', look: string, spans: Span[] = SPANS) {
  const c = { ...ctxOf(look as never, w, dev), look } as Parameters<typeof vesselFrame>[2];
  const p = profileOf(fp)!, hl = profileOf(HEALTHY);
  const goal = { ...goalOf(p, hl, null), whvp: fp.whvp as number, fhvp: fp.fhvp as number };
  const band = bandHeight(w, h), f = fitType(w, h - band, Math.max(12, c.type.sm));
  const plan = planInside(w, h - band, f, goal, hl, null, spans, 'Snapshot A', true);
  assert.ok(plan, `${w} x ${h}: the chart fits under its band`);
  const m = new ProfileMotion(); m.reduce = true; m.aim(goal, plan!, 0); m.tick(0);
  return { fr: vesselFrame(plan!, m.view(0)!, c, band), plan: plan!, band };
}
const grids = (fr: Frame) => fr.shapes.filter((s): s is GridShape => s.k === 'grid');
const texts = (fr: Frame) => fr.shapes.filter((s): s is Extract<Shape, { k: 'text' }> => s.k === 'text');

test('the pane draws the slide card chart with the band on top, as tall as its box, at the Mac and iPhone 440 sizes, in every look', () => {
  for (const look of LOOK_IDS) for (const [, w, h, dev] of SIZES) for (const fp of [HEALTHY, CIRR]) {
    const { fr, band } = frameAt(fp, w, h, dev, look);
    assert.equal(fr.h, h, 'the band takes its room from the chart: the box keeps its height');
    assert.ok(band >= bandNeed(vesselScale(w)) && band <= 118, `band ${band}`);
    // one vessel, four sinusoid lanes, five gut capillaries, each with its outline under it
    assert.equal(grids(fr).length, 20);
    for (const g of grids(fr)) for (let i = 0; i < g.xs.length; i++) {
      assert.ok(g.xs[i]! >= -2 && g.xs[i]! <= w + 0.5, `x ${g.xs[i]} inside the box`);
      for (let j = 0; j < g.rows; j++) { const y = g.ys[i * g.rows + j]!; assert.ok(y >= 0 && y <= band, `y ${y} inside the band`); }
    }
  }
});

test('no red block, and the HVPG and PPG brackets stand inside the plot, over the station names', () => {
  for (const [, w, h, dev] of SIZES) for (const fp of [HEALTHY, CIRR]) {
    const { fr, plan, band } = frameAt(fp, w, h, dev, 'black');
    assert.equal(fr.shapes.filter((s) => s.k === 'clip').length, 1, 'one clip, the panel: no hatched block');
    const axis = band + plan.G.B;
    for (const name of ['HVPG ', 'PPG ']) {
      const t = texts(fr).find((s) => s.s === name);
      assert.ok(t, `${name.trim()} is drawn`);
      assert.ok(t!.y < axis && t!.y > band + plan.G.T, `${name.trim()} inside the plot (${t!.y.toFixed(1)} < ${axis.toFixed(1)})`);
    }
    // one panel: the clip and the zones' tints start at the band's top, and the zone names stand in the band
    const clip = fr.shapes.find((s) => s.k === 'clip') as Extract<Shape, { k: 'clip' }>;
    assert.equal(clip.y, 0);
    const zones = texts(fr).filter((s) => /^(PRE|INTRA|POST)/.test(s.s));
    assert.equal(zones.length, 3);
    for (const z of zones) assert.ok(z.y > 0 && z.y < NAME_ROOM, `${z.s} at ${z.y}`);
  }
});

test('the vessel: each station\'s pressure colour over its own column, the gut end fading from nothing, an outline at 62 % of the ink round every branch', () => {
  const { fr, plan } = frameAt(CIRR, 568, 659, 'desktop', 'black');
  const g = grids(fr), main = g[g.length - 1]!, R = main.rows;
  // the outlines come first and carry the ink at OUTLINE_ALPHA (times the gut's fade)
  for (const e of g.slice(0, 10)) { let top = 0; for (let q = 3; q < e.cs.length; q += 4) top = Math.max(top, e.cs[q]!); assert.ok(Math.abs(top - OUTLINE_ALPHA) < 1e-6, `outline alpha ${top}`); }
  // the gut capillaries' open ends are invisible, the vein whole past the gut's column
  for (const cp of g.slice(14, 19)) assert.equal(cp.cs[3], 0, 'a capillary\'s open end fades to nothing');
  const col = (i: number) => { const c = main.xs.findIndex((x) => x >= plan.G.x(i)); return main.cs.slice((c * R + 3) * 4, (c * R + 3) * 4 + 4); };
  // the portal vein reads pink-high (more red than blue), the atrium blue-low (more blue than red), as the chart line does
  const pv = col(1), ra = col(7);
  assert.ok(pv[0]! > pv[2]! && ra[2]! > ra[0]!, `PV ${pv.map((v) => v.toFixed(2))} RA ${ra.map((v) => v.toFixed(2))}`);
  assert.equal(pv[3], 1);
});

test('a new state of the same box glides: the band keeps its shape count, so the painter blends its colours', () => {
  for (const [, w, h, dev] of SIZES) {
    const a = frameAt(HEALTHY, w, h, dev, 'black').fr, b = frameAt(CIRR, w, h, dev, 'black').fr;
    const ga = grids(a), gb = grids(b);
    assert.equal(ga.length, gb.length);
    ga.forEach((x, i) => { assert.equal(x.xs.length, gb[i]!.xs.length); assert.equal(x.cs.length, gb[i]!.cs.length); });
    const mid = blend({ ...a, shapes: ga }, { ...b, shapes: gb }, 0.5);
    assert.ok(compatible({ ...a, shapes: ga }, { ...b, shapes: gb }));
    const m = mid.shapes[19] as GridShape, q = 3 * m.rows * 4 + 12;
    assert.ok(Math.abs(m.cs[q]! - (ga[19]!.cs[q]! + gb[19]!.cs[q]!) / 2) < 1e-6, 'colours mix halfway');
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

test('the brackets the case allows: HVPG and PPG; no HVPG when it is unmeasured or blocked; beside a stent the PPG is the PSG and no HVPG; a hidden portal vein takes the PPG', () => {
  const ks = (h: ReadonlySet<string> | null) => spansNow(h).map(([k, n]) => `${k}:${n}`);
  assert.deepEqual(ks(null), ['hvpg:HVPG', 'ppg:PPG']);
  assert.deepEqual(ks(new Set(['trueHVPG'])), ['ppg:PPG']);
  assert.deepEqual(ks(new Set(['trueHVPG', HV_BLOCKED])), ['ppg:PPG']);
  assert.deepEqual(ks(new Set([HV_STENTED])), [`ppg:${PSG.short}`]);
  assert.deepEqual(ks(new Set(['pv'])), ['hvpg:HVPG']);
  assert.equal(spansNow(new Set([HV_STENTED])), spansNow(new Set([HV_STENTED])), 'the same list each time');
});
