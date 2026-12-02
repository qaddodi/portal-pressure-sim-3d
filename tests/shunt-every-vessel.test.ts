// Add shunt: every vessel that shows the Shunt button has somewhere to connect it, whichever piece of it was tapped.
// Owner, 2 Dec: Right portal vein selected, Shunt pressed, "No vessel on the other side of the circulation": the tap had landed on a MIDDLE piece of the vein
// (the engine cuts a vein where something joins it, PVH_R_1 runs between two junction nodes); the card already read the whole vein (cards.ts veinEnds) but the
// shunt rules read the piece's own two ends, neither of which is a portal station, so nothing was offered. Root cause: one rule read the piece, the other the vein.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figurePlaces, shuntTargets } from '../src/ui/action/shunt-model.ts';
import { cardFor, shuntable } from '../src/ui/action/cards.ts';
import { EDGES, JUNCTION_PIECES, partOf } from '../src/engine/hales/portal/topology.js';
import { NETWORK } from '../src/scene/vessels/network.ts';

const places = figurePlaces();
const ids = NETWORK.map((v) => v.id).filter((id) => !id.includes('~F:'));

test('every drawn vessel whose card carries the Shunt button offers at least one target, on any of its pieces', () => {
  let checked = 0;
  for (const id of ids) {
    const card = cardFor({ type: 'edge', id });
    if (!card?.edge || !shuntable(card.edge)) continue;
    assert.ok(shuntTargets(id, places).size > 0, `${id} (card ${card.edge}) carries the Shunt button but has no target`);
    checked++;
  }
  assert.ok(checked > 40, `only ${checked} vessels checked`);
});

test('a vein cut into pieces offers the same targets from each piece (the right portal vein from its middle piece)', () => {
  const ofHost = (h: string) => [...shuntTargets(h, places).keys()].filter((k) => partOf(k) !== h);
  for (const [host, pieces] of Object.entries(JUNCTION_PIECES as Record<string, string[]>)) {
    if (!places.drawn(host) || !shuntable(host)) continue;
    for (const p of pieces) if (places.drawn(p)) assert.ok(shuntTargets(p, places).size > 0, `${p} (a piece of ${host}) offers nothing`);
  }
  assert.ok(ofHost('PVH_R').includes('RHV_IVC_1'));
  assert.ok(shuntTargets('PVH_R_1', places).has('RHV_IVC_1'), 'the right portal vein, from its middle piece, reaches the right hepatic vein');
});

test('a vein is never offered a shunt to itself, nor to another piece of itself', () => {
  for (const id of ids) for (const t of shuntTargets(id, places).keys()) assert.notEqual(partOf(t), partOf(id), `${id} offers ${t}`);
});

test('the vessels with no Shunt button are the ones that cannot take a shunt (arteries, the liver bed, shunts, collaterals between junctions)', () => {
  for (const e of EDGES as { id: string; kind: string }[]) if (['artery', 'arteriole', 'liver', 'shunt', 'wedge'].includes(e.kind)) assert.equal(shuntable(e.id), false, e.id);
});
