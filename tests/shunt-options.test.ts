// Only the TIPS and the DIPS are stents with options (Mohammad, 11 Dec: "the shunts other than TIPS and DIPS should not have the options for stenosis diameter waist etc;
// just allow me to remove them"). Every other shunt's card, an added one or a surgical one, offers no stent editor, no narrowing, no clot and no waist: Remove is its only change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardFor, type Verb } from '../src/ui/action/cards.ts';
import { CUSTOM_EDGES } from '../src/scene/circuit/data.copied.ts';

const STENT_LIKE = new Set(['stent', 'narrow', 'clot', 'diameter', 'waist', 'waistD', 'site', 'ends']);
const changes = (vs: readonly Verb[]): string[] => vs.filter((v) => v.type !== 'read' && v.type !== 'stat' && v.type !== 'about' && v.id !== 'doppler').map((v) => `${v.type}:${v.id ?? ''}`);

test('an added shunt\'s card: Remove shunt and nothing to set', () => {
  for (const [id] of CUSTOM_EDGES) {
    const c = cardFor({ type: 'edge', id });
    assert.ok(c, `${id} has a card`);
    assert.ok(!c!.verbs.some((v) => v.type === 'panel' || STENT_LIKE.has(v.id ?? '')), `${id} offers a stent option: ${changes(c!.verbs).join(', ')}`);
    assert.deepEqual(changes(c!.verbs), ['button:remove'], `${id}`);
  }
});

test('a surgical shunt\'s card: no stent option (the portocaval keeps how it was made: end-to-side or side-to-side)', () => {
  for (const id of ['S_MC', 'S_DSR', 'REX', 'S_PC']) {
    const c = cardFor({ type: 'edge', id })!;
    assert.ok(!c.verbs.some((v) => v.type === 'panel' || STENT_LIKE.has(v.id ?? '')), id);
    assert.deepEqual(changes(c.verbs), id === 'S_PC' ? ['seg:pcKind', 'button:remove'] : ['button:remove'], id);
  }
});

test('the TIPS and the DIPS keep their stent editor', () => {
  for (const id of ['TIPS', 'DIPS']) assert.ok(cardFor({ type: 'edge', id })!.verbs.some((v) => v.type === 'panel'), id);
});
