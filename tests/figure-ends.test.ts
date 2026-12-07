// The engine models some nodes inside another structure: the lobes' arterial plexus (PBP_R, PBP_L, hales-engine topology ARTERIAL_PLEXUS) sits in the hepatic artery's bed
// between the lobar artery and the sinusoids. The app reads the plexus collapsed (src/engine/figure-ends.ts): an edge into a plexus ends where the plexus feeds, an edge out of it
// starts where its artery starts. These pin the general rule: every vessel the figure draws runs between nodes the figure places, and every card reads between such nodes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EDGES, NODES } from '../src/engine/hales/portal/topology.js';
import { FIGURE_EDGES, PLEXUS_EDGES, figureEdge } from '../src/engine/figure-ends.ts';
import { NETWORK } from '../src/scene/vessels/network.ts';
import { PLACED_NODE_3D } from '../src/scene/anatomy/placed-network.ts';
import { HIDDEN_EDGES } from '../src/scene/anatomy/source.ts';

type E = { id: string; from: string; to: string; plexus?: boolean };
const engine = EDGES as E[];
const plexusNodes = new Set(engine.filter((e) => e.plexus).map((e) => e.from));

test('the engine has a plexus, so the rule is exercised', () => {
  assert.ok(PLEXUS_EDGES.length >= 2 && plexusNodes.size >= 2);
  for (const id of PLEXUS_EDGES) assert.ok(HIDDEN_EDGES.has(id), `${id}: a plexus edge is modelled, never drawn`);
});

test('no edge the app reads starts or ends at a plexus, but the plexus edges themselves', () => {
  assert.equal(FIGURE_EDGES.length, engine.length);
  FIGURE_EDGES.forEach((e, i) => {
    assert.equal(e.id, engine[i]!.id, 'the engine order is kept');
    if (e.plexus) { assert.equal(e, engine[i], `${e.id}: keeps its own ends`); return; }
    assert.ok(!plexusNodes.has(e.from) && !plexusNodes.has(e.to), `${e.id}: ${e.from} -> ${e.to} names a plexus`);
  });
});

test('the hepatic artery runs from the artery to the sinusoids, and the arterioportal shunt leaves the hepatic artery', () => {
  for (const [art, sin, ap, pv] of [['A_HR', 'SIN_R', 'AP_R', 'RPV_A'], ['A_HL', 'SIN_L', 'AP_L', 'LPV_A']] as const) {
    assert.deepEqual([figureEdge(art).from, figureEdge(art).to], ['HA', sin]);
    assert.deepEqual([figureEdge(ap).from, figureEdge(ap).to], ['HA', pv]);
  }
});

test('every vessel the figure draws runs between nodes the figure places', () => {
  const nodeIds = new Set((NODES as ({ id: string } | [string])[]).map((n) => (Array.isArray(n) ? n[0] : n.id)));
  for (const v of NETWORK) {
    for (const n of [v.from, v.to]) {
      assert.ok(nodeIds.has(n), `${v.id}: ${n} is no engine node`);
      assert.ok(!plexusNodes.has(n), `${v.id}: ends at the plexus ${n}, which the figure does not place`);
      assert.ok(PLACED_NODE_3D[n], `${v.id}: ${n} has no place on the figure`);
    }
  }
});
