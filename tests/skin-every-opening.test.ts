// "A hole in the SVC into the RA" (Mohammad, 9 Dec) took three pushes because the fix and its test covered ONE vein. ROOT CAUSE of the class: a skin's mesh is one static shape with every PERMANENT arm whole, and the host's own tube is cut away under it,
// so a permanent arm whose tube is not drawn leaves its mouth open in the host's wall. Only a GROWING arm has an answer (the skin's second shape, or no skin and the tubes run on). The body's inventory carried the epigastric vein at the SVC as a grower (624ab7889);
// the Circuit's own inventory (circuit/skins.ts) still carried it as a permanent arm, the same hole on the map (13 Dec review, top ten #9).
// This holds EVERY arm of BOTH inventories against the presence rule (network.ts presenceOf): no list of ids, so a new vessel that comes and goes is caught the day it is added. Node only. Run: node --test tests/skin-every-opening.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setSmoothJoins } from '../src/scene/vessels/join-mode.ts';
import { NEEDS_C3_IDS } from '../src/scene/vessels/network.ts';
import { findSkinJunctions, routeVeinGrows } from '../src/scene/vessels/skin/inventory.ts';
import { findCircuitJunctions } from '../src/scene/circuit/skins.ts';
import type { SkinJunction } from '../src/scene/vessels/skin/types.ts';
import { drawn, openingStates, openingsOf } from './skin-openings-lib.ts';

test('no permanent arm of any skin, in the body or on the Circuit, has its tube not drawn while two or more arms stand (the mouth would be open in the host)', async () => {
  setSmoothJoins(true);
  const states = await openingStates();
  const body = findSkinJunctions(), circuit = findCircuitJunctions();
  assert.ok(body.length >= 25 && circuit.length >= 20, `${body.length} body junctions, ${circuit.length} on the map`);
  assert.deepEqual(openingsOf(body, states), [], 'body');
  assert.deepEqual(openingsOf(circuit, states), [], 'Circuit');
});

test('the arms that can be hidden are found from the presence rule: the epigastric veins and the liver\'s beds in the body, and the rule is not vacuous', async () => {
  setSmoothJoins(true);
  const states = await openingStates();
  const hideable = new Set<string>();
  for (const j of [...findSkinJunctions(), ...findCircuitJunctions()]) for (const a of j.arms) if (!a.grow && states.some((s) => !drawn(a, s))) hideable.add(a.vesselId);
  for (const id of NEEDS_C3_IDS) assert.ok(hideable.has(id), `${id} is permanent at the epigastric node and can be hidden`);
  assert.ok(hideable.size >= 5 && hideable.size <= 12, `${hideable.size} permanent arms can be hidden: ${[...hideable].join(', ')}`);
  // (every one of them is either at a node where at most one other arm stands, or a grower: the first test)
});

test('the test bites: the pre-fix tables (the epigastric vein a permanent arm at the SVC, as the Circuit had it until 13 Dec) are caught, and the shared rule says where it is a grower', async () => {
  setSmoothJoins(true);
  const states = await openingStates();
  for (const [name, js] of [['body', findSkinJunctions()], ['Circuit', findCircuitJunctions()]] as const) {
    const old: SkinJunction[] = js.map((j) => ({ ...j, arms: j.arms.map((a) => (NEEDS_C3_IDS.has(a.vesselId) ? { ...a, grow: false } : a)) }));
    const found = openingsOf(old, states);
    assert.ok(found.some((m) => m.startsWith('SVC_E') && m.includes('EPI_SVC')), `${name}: the SVC landing's epigastric vein is caught as a permanent arm\n${found.join('\n')}`);
    // (at the epigastric node itself both route veins and the umbilical collateral go together: one arm stands with the route shut, so nothing is open there)
    assert.ok(!found.some((m) => m.startsWith('EPI ')), `${name}: the epigastric node has no opening`);
  }
  // the one rule both inventories use: a route vein grows where two arms that always stay run on without it
  assert.equal(routeVeinGrows('EPI_SVC', [{ v: { id: 'SVC_RA_1' } }, { v: { id: 'SVC_RA' } }, { v: { id: 'EPI_SVC' } }]), true);
  assert.equal(routeVeinGrows('EPI_SVC', [{ v: { id: 'EPI_ILI' } }, { v: { id: 'EPI_SVC' } }]), false);
  assert.equal(routeVeinGrows('SVC_RA', [{ v: { id: 'SVC_RA_1' } }, { v: { id: 'SVC_RA' } }, { v: { id: 'V_UP' } }]), false);
});
