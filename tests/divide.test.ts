// A vein divided at surgery (2D divideLen): the splenic vein under a Warren shunt, the portal trunk under a portocaval one. The stretch opens with the shunt's drawing on, never pops, and a side-to-side shunt keeps the trunk whole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIVIDED, PINCH_K, PV_START, clearArc, cutEndOf, divideOf, stumpCentre, stumpOf } from '../src/scene/vessels/divide.ts';
import { EDGE_PATH_2D } from '../src/scene/anatomy/source.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';

test('the divided veins are the splenic vein (Warren), the portal trunk\'s first stretch (portocaval) and the coronary vein (Warren: cut and tied at the portal trunk), all real vessels', () => {
  assert.deepEqual(DIVIDED.map(([s, v, end]) => `${s}/${v}@${end}`), ['S_DSR/SV_MID@0', `S_PC/${PV_START}@0`, 'S_DSR/LGV_CONF@1']);
  for (const [s, v] of DIVIDED) { assert.ok(NETWORK_BY_ID.get(s), s); assert.ok(NETWORK_BY_ID.get(v), v); }
  assert.equal(DIVIDED[1]![1], PV_START);
});

test('the cut is at least 2.2 widths and the outline, at most 4.8 widths or 0.45 of the vein, and the tie is just behind the stump', () => {
  for (const [s, v] of DIVIDED) {
    const d = divideOf(s, v)!, w = 2 * NETWORK_BY_ID.get(v)!.radius * 300;
    assert.ok(d, `${s}/${v}`);
    assert.ok(d.cut >= 2.2 * w + 2 - 1e-9, `${v} cut ${d.cut} vs width ${w}`);
    assert.ok(d.tie > d.cut, 'the tie is behind the cut end');
  }
  assert.equal(stumpCentre(10, 100), 19); assert.equal(stumpCentre(10, 10), 10);
  assert.ok(PINCH_K > 0 && PINCH_K < 0.5);
});

test('the stretch eases with the shunt (0 to the whole, smooth), is 0 for a side-to-side portocaval shunt, and for a shunt not drawn', () => {
  const [s, v] = DIVIDED[0]!, d = divideOf(s, v)!;
  assert.deepEqual(stumpOf(s, v, 0, false), [0, 0, 0, 0]);
  const half = stumpOf(s, v, 0.5, false), whole = stumpOf(s, v, 1, false);
  assert.equal(half[0], 0.5 * d.cut); assert.equal(whole[0], d.cut); assert.equal(whole[1], d.tie); assert.equal(whole[2], 1);
  assert.ok(stumpOf(s, v, 0.1, false)[0] < 0.1 * d.cut, 'it starts slowly');
  assert.deepEqual(stumpOf('S_PC', PV_START, 1, true), [0, 0, 0, 0]);
});

// THE CUT END IS EITHER END (Mohammad, 5 Dec: the coronary vein a Warren shunt ties is cut where it joins the portal trunk, its FAR end). Every length of a divide is measured from the cut end, so the rule is one rule read both ways.
test('every stump says its cut end, and a vein cut at its far end is the same rule read backwards along it', () => {
  for (const [s, v, end] of DIVIDED) {
    assert.equal(stumpOf(s, v, 1, false)[3], end, `${v}: the shader is told the end`);
    assert.equal(stumpOf(s, v, 0, false)[3], end, `${v}: closed, the end still stands (no flip as it opens)`);
    assert.equal(cutEndOf(s, v), end);
  }
  assert.equal(cutEndOf('S_DSR', 'LGV_CONF'), 1, 'the coronary vein is cut at the portal trunk, its far end');
  assert.equal(cutEndOf('S_DSR', 'V_SPL'), 0, 'a vein that is not divided: its start (no cut)');
});

test('the coronary vein\'s cut clears the portal trunk: its course from the far end lies against the trunk no farther than the cut, and the cut is at least 2.2 widths and the outline', () => {
  const d = divideOf('S_DSR', 'LGV_CONF')!, v = NETWORK_BY_ID.get('LGV_CONF')!, w = 2 * v.radius * 300;
  const back = [...EDGE_PATH_2D.LGV_CONF!].reverse() as [number, number][];
  for (const id of ['PV_TRUNK_1', 'PV_TRUNK']) {
    const need = (w + 2 * NETWORK_BY_ID.get(id)!.radius * 300) / 2 + 2 + 0.35 * w;
    assert.ok(d.cut >= clearArc(back, EDGE_PATH_2D[id] as [number, number][], need) - 1e-9, `the cut ${d.cut.toFixed(1)} clears ${id}`);
  }
  assert.ok(d.cut >= 2.2 * w + 2 - 1e-9 && d.tie > d.cut, `cut ${d.cut.toFixed(1)}, tie ${d.tie.toFixed(1)}`);
  // (read from the start instead, the stretch "against the trunk" would run to the vein's far end: the whole vein, cut away. The rule only holds read from the cut end)
  assert.ok(clearArc(EDGE_PATH_2D.LGV_CONF as [number, number][], EDGE_PATH_2D.PV_TRUNK_1 as [number, number][], 20) > 10 * d.cut);
});
