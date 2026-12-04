// Reaching a structure's card: a tap on the figure, the keyboard walk, the number keys, the Doppler button's probe, and the structure rows the parity page counts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardFor, type Act, type Verb } from '../src/ui/action/cards.ts';
import { detailsFor } from '../src/ui/action/details.ts';
import { STRUCTURES, structureRows, reachable } from '../src/ui/action/structures.ts';
import { lobuleSelAt, organSelOf, zoneAt, LOBULE_TAP, ORGAN_TAP } from '../src/ui/action/tap-map.ts';
import { WALK_ORGANS } from '../src/ui/action/walk-organs.ts';
import { decideKey } from '../src/ui/keys/keymap.ts';


test('every vessel card\'s Doppler button shows the pane (the card is let go of by runFeature: tests/feature-leaves-card.test.ts; the probe goes to the card\'s vessel in the Tests handler: tests/b11-orders.test.ts)', () => {
  for (const id of ['PV_TRUNK', 'C1a', 'TIPS', 'S_PC', 'A_HEP', 'SV_CONF']) {
    const d = cardFor({ type: 'edge', id })!.verbs.find((v: Verb) => v.type === 'button' && v.id === 'doppler') as Extract<Verb, { type: 'button' }> | undefined;
    assert.ok(d, id);
    const calls: string[] = [];
    d.run({ feature: (f) => calls.push(`feature ${f}`), select: (s) => calls.push(`select ${s === null ? 'null' : '?'}`), update() {}, action() {} } as Act);
    assert.deepEqual(calls, ['feature doppler'], id);
  }
});



test('a tap on an organ or a lobule part opens the card 2D opens', () => {
  assert.deepEqual(organSelOf('heart-ra'), { type: 'organ', id: 'heart' });
  assert.deepEqual(organSelOf('spleen'), { type: 'organ', id: 'spleen' });
  assert.equal(organSelOf('kidney-l'), null); assert.equal(organSelOf(null), null);
  for (const id of Object.values(ORGAN_TAP)) assert.ok(cardFor({ type: 'organ', id }), id);
  assert.deepEqual([zoneAt(0.9, 0), zoneAt(0.5, 0), zoneAt(0.1, 0.1)], [1, 2, 3]);
  assert.deepEqual(lobuleSelAt('cords', 0.5, 0), { type: 'lobule', zone: 2 });
  assert.deepEqual(lobuleSelAt('central-vein', 0, 0), { type: 'lobule', part: 'cv' });
  assert.equal(lobuleSelAt('field', 0, 0), null);
  assert.equal(lobuleSelAt('sinusoids', 2, 2), null, 'off the tissue');
  for (const card of Object.values(LOBULE_TAP)) if (card !== 'zone') assert.ok(cardFor({ type: 'lobule', part: card }), card);
});

test('the keyboard walk ends on the organs 2D\'s does, and the number keys are the open card\'s', () => {
  assert.deepEqual(WALK_ORGANS.map((o) => o.name), ['Right atrium', 'Liver', 'Spleen']);
  for (const o of WALK_ORGANS) assert.ok(cardFor(o.sel), o.id);
  const ctx = { target: 'page', searchOpen: false, sheetOpen: false, talk: false, keysOn: true } as const;
  assert.deepEqual(decideKey({ key: '3' }, { ...ctx, cardOpen: true }), { type: 'card-verb', n: 3 });
  assert.equal(decideKey({ key: '3' }, { ...ctx, cardOpen: false }), null, 'with no card open a number is nobody\'s');
});
