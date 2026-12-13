// A slide's compare buttons are worked out ahead (controls-run.ts warmControls); the capture starts that for every slide it takes, and a press waits on `warmPending(key)` instead of working the same
// patient out a second time on the live worker (13 Dec headless run: Budd-Chiari 'sequence' 8.9 s, the model's restore queued behind it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { warmControls, warmPending, useWarm } from '../src/ui/talk/controls-run.ts';
import { freshMaker } from '../src/ui/talk/fresh-bank.ts';
import { useStates } from '../src/decks/hp/calc.ts';
import type { Deck } from '../src/decks/schema.ts';

test('the buttons being worked out ahead are a promise the press can wait on, started once, ending when every patient is made', async () => {
  let make: ((r: { snap: unknown; params: unknown; fp: unknown }[]) => void) | null = null, asked = 0;
  freshMaker.run = () => { asked++; return new Promise((ok) => { make = ok as typeof make; }); };
  const deck = { id: 'warm-t', slides: [{ id: 'a', controls: { compare: { opts: [{ label: 'Budd-Chiari', preset: 'budd-chiari' }] } } }] } as unknown as Deck;
  useStates.setState({ results: { 'warm-t': [{ base: {}, fp: {} } as never] } });
  assert.equal(warmPending('warm-t/a'), null, 'nothing before it is asked');
  const p = warmControls(deck, 0);
  assert.ok(warmPending('warm-t/a'), 'pending while the second engine works');
  assert.equal(warmControls(deck, 0), p, 'asked again: the same promise, no second piece of work');
  let ended = false; void p.then(() => { ended = true; });
  await new Promise((ok) => setTimeout(ok, 20));
  assert.equal(ended, false, 'not ended before the patient is made');
  assert.equal(asked, 1);
  make!([{ snap: { s: 1 }, params: {}, fp: { x: 1 } }]);
  await p;
  assert.equal(warmPending('warm-t/a'), null, 'nothing pending once made');
  assert.ok(useWarm.getState().fps['warm-t/a'], 'the readings are kept for the card');
  assert.equal(await warmControls(deck, 0), undefined, 'a slide worked out is not worked out again');
  assert.equal(asked, 1);
});
