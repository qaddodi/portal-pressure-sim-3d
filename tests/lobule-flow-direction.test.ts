// A lobule vessel's arrows point the way its modeled flow runs (Mohammad, 2 Dec 2026, cirrhosis s/p TIPS: the portal veins are drawn orange, reversed, and their arrows still pointed
// away from the triad). One rule, pinned for every blood part and every case: the chevron direction of a part is the SIGN of the same bed's flow its colour is read from (lobule/flow-dir.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';
import { lobuleModel, type LobuleModel } from '../src/scene/lobule/model.ts';
import { inkAt, type InkContext } from '../src/scene/lobule/ink.ts';
import { FLOW_OF_PART, FLOW_TURN, bedOfSeg, dirOfFlow, runOfFlow, type FlowPart } from '../src/scene/lobule/flow-dir.ts';
import { LENS_TOKENS } from '../src/scene/lenses/tokens.copied.ts';
import { hexToRgb01 } from '../src/scene/lenses/oklab.ts';
import { frameFor } from './b3-frames.ts';
import { MICRO_FS } from '../src/scene/micro3d/cel3d.ts';

const PARTS = Object.keys(FLOW_OF_PART) as FlowPart[];
const BED_OF_PART: Record<FlowPart, 'pre' | 'sin' | null> = { s0: 'sin', s1: 'sin', s2: 'sin', an: 'sin', inlets: 'pre', twigs: null };

test('the direction rule: the sign of the flow, a turn through zero fades rather than flips, a crawl is never a stop', () => {
  assert.equal(dirOfFlow(1), 1); assert.equal(dirOfFlow(-0.3), -1); assert.equal(dirOfFlow(0), 0);
  assert.ok(Math.abs(dirOfFlow(FLOW_TURN / 2)) < 1 && dirOfFlow(FLOW_TURN / 2) > 0 && dirOfFlow(-FLOW_TURN / 2) < 0, 'between the two it is a fraction of the sign');
  assert.ok(runOfFlow(0.5) > 0 && runOfFlow(-0.5) < 0, 'the clock runs the way the flow does');
  assert.equal(runOfFlow(-0.5), -runOfFlow(0.5), 'and as fast');
  assert.ok(Math.abs(runOfFlow(-0.001)) > 0.2, 'a trickle still creeps');
});

test('a segment\'s colour bed and a part\'s arrow bed are one table', () => {
  assert.equal(bedOfSeg('in'), 'pre'); assert.equal(bedOfSeg('pv'), 'pre'); assert.equal(bedOfSeg('sin'), 'sin'); assert.equal(bedOfSeg('cv'), 'post');
  assert.equal(FLOW_OF_PART.inlets, 'portal'); for (const p of ['s0', 's1', 's2', 'an'] as const) assert.equal(FLOW_OF_PART[p], 'flow');
});

const uniform = (l3: Lobule3D, k: FlowPart): number => {
  const o = l3 as unknown as { sin: Record<string, { mats: { toon: { uniforms: Record<string, { value: number }> } } }>; inlets: { mats: { toon: { uniforms: Record<string, { value: number }> } } }; twigs: { mats: { toon: { uniforms: Record<string, { value: number }> } } } };
  const part = k === 'inlets' ? o.inlets : k === 'twigs' ? o.twigs : o.sin[k]!;
  return part.mats.toon.uniforms.uFlowDir!.value;
};

for (const id of ['healthy', 'cirr-decomp', 'cirr-decomp-tips', 'rhf']) {
  test(`${id}: every blood part's arrows point the way its bed's flow runs, and the lens colours it by the same bed`, async () => {
    const { frame, healthy } = await frameFor(id);
    const f = frame as unknown as { Pf?: ArrayLike<number>; P: ArrayLike<number>; Qf?: ArrayLike<number>; Q: ArrayLike<number>; metrics?: unknown };
    const m: LobuleModel = lobuleModel({ P: f.Pf ?? f.P, Q: f.Qf ?? f.Q, metrics: f.metrics }, healthy as never);
    const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
    flat.snapModel(m); flat.setVisible(true); flat.setLens('direction');
    l3.buildForTest('light');
    let t = 1000;
    for (let i = 0; i < 6; i++) { t += 16; flat.update(t); l3.update(true, 0, t, 1, true); }
    const ctx: InkContext = { lens: 'direction', look: 'light', model: m, ref: null, fibSin: 0 };
    const tok = LENS_TOKENS.light;
    for (const part of PARTS) {
      const bed = BED_OF_PART[part], dir = uniform(l3, part);
      if (!bed) { assert.equal(dir, 1, `${id} ${part}: an arteriole's blood runs forward`); continue; }
      assert.equal(dir, m.rev[bed] ? -1 : 1, `${id} ${part}: arrows ${m.rev[bed] ? 'against' : 'with'} the path, as the ${bed} bed's flow does`);
      const seg = part === 'inlets' ? 'in' : 'sin', col = inkAt(ctx, seg, 0.5, [0, 0, 0]);
      assert.deepEqual(col.map((c) => c.toFixed(3)), hexToRgb01(m.rev[bed] ? tok.flowReversed : tok.flowNormal).map((c) => c.toFixed(3)), `${id} ${part}: coloured by the same bed`);
    }
    if (id === 'cirr-decomp-tips') assert.equal(uniform(l3, 'inlets'), -1, 'after a TIPS the portal veins\' arrows point toward the triad (hepatofugal)');
    if (id === 'healthy') for (const p of PARTS) assert.equal(uniform(l3, p), 1, `healthy ${p} runs forward`);
  });
}

test('the shader turns a head round for a reversed flow, and fades it through the turn', () => {
  assert.ok(MICRO_FS.includes('uniform float uFlowDir;'));
  assert.ok(MICRO_FS.includes('chevHead((uFlowDir < 0.0 ? -x : x), '), 'the head\'s point leads the way the blood goes');
  assert.ok(MICRO_FS.includes('smoothstep(0.25, 1.0, abs(uFlowDir))'), 'it fades through the turn, never flips in sight');
});

test('the clock keeps its place when the flow turns round: signed, never a jump', () => {
  let t = 0; const at: number[] = [];
  for (const f of [1, 0.5, 0.2, 0.05, -0.05, -0.2, -0.5, -1]) { t += runOfFlow(f); at.push(t); }
  const steps = at.map((v, i) => v - (i ? at[i - 1]! : 0));
  assert.ok(steps.slice(0, 4).every((d) => d > 0) && steps.slice(4).every((d) => d < 0), 'forward, then the other way');
  assert.ok(Math.abs(steps[3]!) < 0.3 && Math.abs(steps[4]!) < 0.3, 'a turn is slow at the turn, never a leap');
});
