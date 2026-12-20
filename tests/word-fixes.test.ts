// A 3D-side wording of an original deck line (plan.ts WORD_FIXES) is kept only while the text it replaces is unchanged: once the original is fixed and copied again, this fails and the entry goes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORD_FIXES, buildDeck } from '../src/decks/rw/plan.ts';
import { VARICES } from '../src/decks/rw/kit/varices.ts';
import { plainText } from '../src/decks/rw/numbers.ts';

test('every wording fix replaces text the copied decks still hold', () => {
  const all = JSON.stringify(VARICES);
  for (const k of Object.keys(WORD_FIXES)) assert.ok(all.includes(JSON.stringify(k).slice(1, -1)), `the original no longer says: ${k.slice(0, 60)}`);
});

test('Collaterals and varices, check 4: the NSBB response is ≥10% or to ≤12 mmHg (Baveno VIII)', () => {
  const a = plainText(buildDeck(VARICES).checks[3]!.a, null);
  // (3 Dec, owner Q12: one response rule; 11 Dec, owner: two rules, nsbb.response before a bleed and nsbb.response.after-bleed after one)
  // (4 Dec UI review W-33: the rule is printed once, not its halves and then the whole)
  assert.match(a, /the fall meets the response rule, a fall of 10% or more or an HVPG of 12 mmHg or less/);
  assert.match(JSON.stringify(buildDeck(VARICES).checks[3]!.q), /falls from .*"at":"collat".* to .*"at":"predesci"/, 'the same patient as slide 6, read from the model, not 16 to 11');
  assert.ok(!a.includes('>10%'));
});
