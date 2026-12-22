// Mohammad, 30 Nov: "the collaterals' joins in the Circuit are neither seamless nor smooth", the paraumbilical top (flat end, two ink horns) and the retroperitoneal tip (a point inside the IVC). ROOT CAUSE: a collateral or shunt end that no
// junction skin welds (the braided collaterals C1a, C2, C4, C7, C8 are not skin arms) is sunk to the axis of the vessel it joins, and the map had no outline rule for it, so the end's own ink was drawn inside the host's lumen. Now each such end carries
// its host (circuit/map-sewn.ts) and the vertex stage holds the ink back inside it. This pins it for EVERY sewn end of every vessel: it has its host, the host point is where the end stands, and the scene writes it on the vessel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NETWORK } from '../src/scene/vessels/network.ts';
import { CelScene } from '../src/scene/scene.ts';
import { setSmoothJoins, smoothJoinsOn } from '../src/scene/vessels/join-mode.ts';
import { COURSES } from '../src/scene/circuit/course.ts';
import { mapHostsOf, mapCapsulesOf, sewnEnds } from '../src/scene/circuit/map-sewn.ts';
import { CIRCUIT_MATES } from '../src/scene/circuit/mates.ts';
import { secondMateOf } from '../src/scene/vessels/neighbour.ts';
import { permanentEndsByNode } from '../src/scene/vessels/skin/inventory.ts';

test('every sewn end that meets a permanent vessel has its host, at the point the end stands, with that vessel\'s width rule', () => {
  const at = permanentEndsByNode(NETWORK);
  let ends = 0;
  const braided = new Set<string>();
  for (const v of NETWORK) {
    const s = sewnEnds(v), hosts = mapHostsOf(v);
    if (!s) { assert.deepEqual(hosts, [null, null], `${v.id}: nothing sewn, nothing hosted`); continue; }
    for (const e of [0, 1] as const) {
      if (!s.ends[e]) { assert.equal(hosts[e], null, `${v.id} end ${e} is welded: no host`); continue; }
      const meets = (at.get(e ? v.to : v.from) ?? []).filter((h) => h.v.id !== v.id && COURSES.has(h.v.id));
      if (!meets.length) { assert.equal(hosts[e], null, `${v.id} end ${e} meets nothing`); continue; }
      const h = hosts[e]!;
      assert.ok(h, `${v.id} end ${e} has a host`);
      const p = COURSES.get(v.id)!.curveC.getPointAt(e);
      assert.ok(Math.hypot(h.x - p.x, h.y - p.y) < 1e-9, `${v.id} end ${e}: the host point is the end`);
      assert.ok(meets.some((m) => m.v.baseD === h.mate.baseD && m.v.widthKind === h.mate.widthKind), `${v.id} end ${e}: the host is one of the vessels there`);
      ends++;
      if ((v as { plan?: { strands?: unknown } }).plan?.strands) braided.add(v.id);
    }
  }
  assert.ok(ends >= 20, `${ends} hosted ends`);
  for (const id of ['C2', 'C4', 'C7', 'C8']) assert.ok(braided.has(id), `${id}, a braided collateral, has a hosted end`);
});

test('the scene writes each vessel\'s hosts: the paraumbilical (C8) and the retroperitoneal (C7) carry both ends, a welded vessel none', () => {
  const was = smoothJoinsOn(); setSmoothJoins(true);
  const scene = new CelScene({ joins: 'mesh2' });
  try {
    const on = (id: string) => { const u = scene.vesselObject(id)!.toon.uniforms; const o = u.nbrHostOn!.value as { x: number; y: number }; return [o.x, o.y]; };
    assert.deepEqual(on('C8'), [1, 1]);
    assert.deepEqual(on('C7'), [1, 1]);
    for (const v of NETWORK) {
      const o = scene.vesselObject(v.id); if (!o || !COURSES.has(v.id)) continue;
      const h = mapCapsulesOf(v), got = on(v.id);
      assert.deepEqual(got, [h[0].length ? 1 : 0, h[1].length ? 1 : 0], v.id);
    }
  } finally { scene.dispose(); setSmoothJoins(was); }
});

test('a vessel answers to a neighbour only as far as that neighbour is drawn: a closed collateral, epigastric or bridging vein leaves no gap in its trunk\'s outline', () => {
  const was = smoothJoinsOn(); setSmoothJoins(true);
  const scene = new CelScene({ joins: 'mesh2' });
  try {
    const w = (id: string, name: string): number => (scene.vesselObject(id)!.toon.uniforms[name]!.value as { w: number }).w;
    for (const [goal, live] of [['hidden', 0], ['shown', 1]] as const) {
      scene.presence.set('EPI_SVC', goal, true); scene.syncTies();
      for (const id of ['SVC_RA', 'SVC_RA_1']) assert.equal(w(id, 'nbrRoute'), live, `${id} beside the epigastric vein, ${goal}`);
    }
    const bridged = NETWORK.find((v) => secondMateOf(v.id))!.id, bridge = secondMateOf(bridged)!;
    for (const live of [0, 1]) {
      scene.feeders.set(bridge, live, true); scene.syncTies();
      assert.equal(w(bridged, 'nbrMate2'), live, 'the middle hepatic vein beside its bridging vein, hidden and drawn');
    }
    for (const v of NETWORK) {
      const o = scene.vesselObject(v.id); if (!o) continue;
      const asked: string[] = [];
      o.setTiesDrawn((id) => { asked.push(id); return 0.25; });
      const u = o.toon.uniforms, all = [u.cmate0, u.cmate1, u.nbrMate2, u.nbrRoute].map((x) => x!.value as { x: number; w: number });
      for (const m of all) if (m.x >= 0) assert.equal(m.w, 0.25, `${v.id}: a neighbour it answers to follows how far it is drawn`);
      assert.equal(o.setTiesDrawn(() => 0.25), false, `${v.id}: nothing to redraw when nothing changed`);
      for (const id of asked) assert.ok(NETWORK.some((n) => n.id === id), `${v.id} answers to ${id}, a vessel of the figure`);
    }
  } finally { scene.dispose(); setSmoothJoins(was); }
});

test('the foot of the cava on the map: its host is its mate at that end, which is how the shader knows a corner that must draw its own round line', () => {
  // the foot of the cava: each of the two is the other's host and its mate at that end, so it is a corner (vNbr.z -2000)
  const cava = NETWORK.find((v) => v.id === 'ILI_IVC')!, hosts = mapCapsulesOf(cava)[0].map((g) => g.mate.id);
  assert.ok(hosts.includes(CIRCUIT_MATES.get('ILI_IVC')![0]!.id), hosts.join(' '));
});
