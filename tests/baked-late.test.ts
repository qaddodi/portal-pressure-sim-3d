// Sites 10 to 11 was slow on an iPhone (Mohammad, 6 Dec): the talk's baked file was fetched under a 6 s abort, and a file that came behind a busy boot was thrown away ("signal is aborted"
// in a headless run, with the file 94 kB and 0.3 s away), so the whole talk was worked out live for the session. Now the talk waits at most that long and opens, the transfer goes on,
// and a file that comes later is laid in, matched with the deck and announced, so the talk's states switch to it (calc.ts adopts them).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bakedById, forgetBaked, layIn, onBakedLate, trustBaked, waitFor } from '../src/ui/charts/baked/store.ts';
import { BAKE_VERSION, deckSig, engineKey } from '../src/ui/charts/baked/key.ts';
import { clock } from '../src/clock/frame.ts';
import { ensureChartsBaked } from './baked-decks.ts';

// (made-up decks below; the call keeps the rule every reader of baked data follows, tests/baked-decks.test.ts)
ensureChartsBaked();

test('the wait for a file ends on time, and the transfer it waited for goes on', async () => {
  let landed = false;
  const slow = new Promise<void>((ok) => { clock.afterReal(() => { landed = true; ok(); }, 120); });
  const t0 = Date.now();
  await waitFor(slow, 20);
  assert.ok(Date.now() - t0 < 110, 'the talk opens after the wait');
  assert.equal(landed, false);
  await slow;
  assert.equal(landed, true, 'the file still comes');
});

test('a file that comes after its talk opened is laid in, matched with the deck and announced', () => {
  forgetBaked();
  process.env.PPS_NO_BAKED = '1';   // (no file read from disk: the talk opens with none)
  const deck = { id: 'late-deck', slides: [{ id: 'a' }] };
  assert.equal(trustBaked(deck), false, 'opened live');
  const heard: string[] = [];
  const off = onBakedLate((id) => heard.push(id));
  layIn('late-deck', { v: BAKE_VERSION, key: engineKey(), sig: deckSig(deck), states: [], curves: {}, cohort: {}, ladders: {}, tables: {}, waves: {}, healthy: null, patients: {} } as never);
  assert.deepEqual(heard, ['late-deck']);
  assert.ok(bakedById('late-deck'), 'the charts read it from now on');
  // (a file for other words is not announced)
  const other = { id: 'other-deck', slides: [{ id: 'b' }] };
  trustBaked(other);
  layIn('other-deck', { v: BAKE_VERSION, key: engineKey(), sig: 'not-these-words' } as never);
  assert.deepEqual(heard, ['late-deck']);
  off();
});
