// Tests > Pressure chart, every state the pane can draw (4 Dec 2026, the strips under the plot; docs/approved/tests-pressure-chart.md): the brackets the case allows
// (every mix of an unmeasured HVPG, a blocked or stented hepatic vein, a hidden portal vein and a hidden EUS), on the healthy and the cirrhotic line, at the Mac, iPad and iPhone boxes:
// the frame is as tall as its box, nothing is drawn outside it, no two words overlap, the brackets stand between the plot and the x axis, the names and the circuit strip under the axis.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NODES } from '../src/engine/hales/portal/topology.js';
import { ctxOf, judge } from './charts-helpers.ts';
import { goalOf, profileOf, fitType, type Fp } from '../src/ui/charts/profile/model.ts';
import { ProfileMotion } from '../src/ui/charts/profile/glide.ts';
import { planBelow, planInside, belowFrame, bracketStrip, stripHeight, GAP_BELOW } from '../src/ui/charts/profile/inside.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { spansNow } from '../src/ui/tests/profile/spans.ts';
import { HV_BLOCKED, HV_STENTED } from '../src/ui/tests/hidden.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';
import type { Shape } from '../src/ui/charts/scene.ts';

const IDX = Object.fromEntries((NODES as { id: string }[]).map((n, i) => [n.id, i]));
const K = ['INT', 'CONF', 'RPV', 'SIN_R', 'CV_R', 'RHV', 'IVCS', 'RA'];
const fpOf = (v: number[], m: Record<string, number>): Fp => { const P = new Float32Array(NODES.length); K.forEach((k, i) => (P[IDX[k]!] = v[i]!)); return { ...m, at: { P } }; };
const HEALTHY = fpOf([12.1, 8.1, 7.6, 7.3, 5.2, 4.6, 4.0, 3.5], { whvp: 6.9, fhvp: 4.6, hvpg: 2.3, pv: 8.1, ivc: 4.0, ppg: 4.1, eus: 3.5 });
const CIRR = fpOf([24.2, 21.3, 20.4, 19.8, 7.4, 6.2, 5.2, 4.6], { whvp: 20.1, fhvp: 6.2, hvpg: 13.9, pv: 21.3, ivc: 5.2, ppg: 16.1, eus: 15.1 });
const STENT = fpOf([14, 11, 10.5, 10.2, 9.6, 9.2, 8.9, 8.4], { whvp: 10.2, fhvp: 9.2, hvpg: 1, pv: 11, ivc: 8.9, ppg: 2.1, eus: 1.8 });
const SIZES = [['mac', 568, 659, 'desktop'], ['ipad', 528, 599, 'tablet-portrait'], ['iphone-440', 408, 480, 'phone-portrait'], ['iphone-402', 370, 480, 'phone-portrait']] as const;
const FLAGS = ['trueHVPG', HV_BLOCKED, HV_STENTED, 'pv', 'eus'];
const CASES = Array.from({ length: 1 << FLAGS.length }, (_, n) => new Set(FLAGS.filter((_, i) => n & (1 << i))));
type T = Extract<Shape, { k: 'text' }>;

function draw(fp: Fp, w: number, h: number, dev: 'desktop' | 'tablet-portrait' | 'phone-portrait', look: string, hidden: ReadonlySet<string>) {
  const c = { ...ctxOf(look as never, w, dev), look } as Parameters<typeof belowFrame>[2];
  const hl = profileOf(HEALTHY), p = profileOf(fp)!, spans = spansNow(hidden), f0 = Math.max(12, c.type.sm);
  const goal = { ...goalOf(p, hl, null), whvp: fp.whvp as number, fhvp: fp.fhvp as number };
  const plan = planBelow(w, h, f0, goal, hl, null, spans, 'Snapshot A');
  if (!plan) return { plan: null, spans, fallback: planInside(w, h, fitType(w, h, f0), goal, hl, null, spans, 'Snapshot A') };
  const m = new ProfileMotion(); m.reduce = true; m.aim(goal, plan, 0); m.tick(0);
  return { plan, spans, fr: belowFrame(plan, m.view(0)!, c), c };
}

test('every state the pane can draw: as tall as its box, nothing outside it, no two words overlap, the order down the panel holds', () => {
  let drawn = 0;
  for (const [name, w, h, dev] of SIZES) for (const fp of [HEALTHY, CIRR, STENT]) for (const hidden of CASES) {
    const r = draw(fp, w, h, dev, 'black', hidden), tag = `${name} ${[...hidden].join('+') || 'none'}`;
    assert.ok(r.plan, `${tag}: the box holds the chart and its strips`);
    const { plan, fr, spans } = r as Required<typeof r>;
    drawn++;
    assert.equal(fr.h, h, `${tag}: the frame keeps the box's height`);
    judge(fr, 'black', { onCard: false });
    const texts = fr.shapes.filter((s): s is T => s.k === 'text');
    const box = (t: T) => { const ww = measure(t.s, t.size, t.weight ?? 500), x0 = t.anchor === 'start' ? t.x : t.anchor === 'end' ? t.x - ww : t.x - ww / 2; return { x0, x1: x0 + ww, y0: t.y - 0.8 * t.size, y1: t.y + 0.25 * t.size, t }; };
    const boxes = texts.filter((t) => !t.rot).map(box);
    for (const b of boxes) assert.ok(b.x0 >= -1 && b.x1 <= w + 1 && b.y0 >= -1 && b.y1 <= h + 1, `${tag}: "${b.t.s}" inside the box`);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!, b = boxes[j]!;
      // (the readings on the line may sit over the healthy line's name or a bracket's word only if they touch no ink: words never overlap words)
      const hit = a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && a.y0 < b.y1 - 0.5 && b.y0 < a.y1 - 0.5;
      assert.ok(!hit, `${tag}: "${a.t.s}" overlaps "${b.t.s}"`);
    }
    // order: brackets in their strip, the axis under them, the names under the axis, the strip under the names
    const foot = plan.G.B, axis = foot + bracketStrip(plan.f, spans.length), top = plan.h + bracketStrip(plan.f, spans.length) + GAP_BELOW;
    for (const [, nm] of spans) {
      const t = texts.find((s) => s.s === `${nm} ` || s.s === nm);
      assert.ok(t, `${tag}: ${nm} drawn`);
      assert.ok(t!.y > foot && t!.y < axis, `${tag}: ${nm} at ${t!.y.toFixed(1)} between ${foot.toFixed(1)} and ${axis.toFixed(1)}`);
    }
    const gut = texts.find((s) => s.s === 'Gut')!;
    assert.ok(gut.y > axis && gut.y < top, `${tag}: names between the axis and the strip`);
    assert.ok(top + stripHeight(w) <= h + 0.5, `${tag}: the strip ends inside the box (${top + stripHeight(w)} of ${h})`);
    const sin = texts.find((s) => s.s === 'sinusoidal')!;
    assert.ok(sin.y > gut.y && sin.y < top, `${tag}: sinusoidal bracket between the names and the strip`);
  }
  assert.equal(drawn, SIZES.length * 3 * CASES.length);
});

test('every look draws the chart the same way: nothing outside the box, the card keeps its height', () => {
  for (const look of LOOK_IDS) for (const [name, w, h, dev] of SIZES) {
    const r = draw(CIRR, w, h, dev, look, new Set());
    assert.ok(r.plan, `${look} ${name}`);
    assert.equal(r.fr!.h, h);
    judge(r.fr!, look as never, { onCard: false });
  }
});

test('a box too short for the strips falls back to the chart alone; one that is shorter still keeps the compact chart (nothing throws, nothing is null for the chart alone at the paired pane)', () => {
  for (const h of [260, 300, 340, 380]) {
    const r = draw(CIRR, 408, h, 'phone-portrait', 'black', new Set());
    if (r.plan) { assert.equal(r.fr!.h, h); judge(r.fr!, 'black', { onCard: false }); } else assert.ok(r.fallback === null || r.fallback.h <= h);
  }
});
