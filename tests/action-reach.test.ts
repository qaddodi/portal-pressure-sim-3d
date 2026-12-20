// Reaching a structure's card: a tap on the figure, the keyboard walk, the number keys, the Doppler button's probe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardFor, type Act, type Verb } from '../src/ui/action/cards.ts';
import { PICK_OF } from '../src/scene/organs/pick.ts';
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

test('a tap on an organ opens the card the original opens: every organ the live picker returns has its card (the lobule\'s parts: tests/scene-lobule-pick.test.ts)', () => {
  assert.equal(PICK_OF['heart-ra'], 'heart');
  for (const id of new Set(Object.values(PICK_OF))) assert.ok(cardFor({ type: 'organ', id }), id);
});

test('the keyboard walk ends on the organs the original\'s does, and the number keys are the open card\'s', () => {
  assert.deepEqual(WALK_ORGANS.map((o) => o.name), ['Right atrium', 'Liver', 'Spleen']);
  for (const o of WALK_ORGANS) assert.ok(cardFor(o.sel), o.id);
  const ctx = { target: 'page', searchOpen: false, sheetOpen: false, talk: false, keysOn: true } as const;
  assert.deepEqual(decideKey({ key: '3' }, { ...ctx, cardOpen: true }), { type: 'card-verb', n: 3 });
  assert.equal(decideKey({ key: '3' }, { ...ctx, cardOpen: false }), null, 'with no card open a number is nobody\'s');
});
