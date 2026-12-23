// new-feature: docs/approved/lecture-remote.md
// A question asked during a talk, answered on a slide of its own (src/ui/deck/aside.ts), with the way back to the slide it was asked on. The real store and the real engine core.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import type { StepResult } from '../src/decks/hp/numbers.ts';
import { useUi, stepNext } from '../src/ui/ui-store.ts';
import { stopsOf, goto } from '../src/ui/deck/presenter-machine.ts';
import { askedDeck, stepFor } from '../src/ui/deck/aside.ts';
import { currentParams, dryRun, updateParams, type Params } from '../src/ui/action/params.ts';
import { loadDeck } from '../src/ui/deck/deck-of.ts';
import { putStates, useStates } from '../src/decks/hp/calc.ts';
import { watchTalk, type Talk } from '../src/ui/deck/talk-feed.ts';

type Core = { handle(m: unknown): unknown; dispose(): void };
/** The states of a chain of steps, by the engine's own core. */
async function chain(steps: unknown[], base?: unknown): Promise<StepResult[]> {
  const got: StepResult[] = [];
  const core = (createCore as unknown as (post: (m: { type: string; i: number }) => void) => Core)((m) => { if (m.type === 'seqStep') got[m.i] = m as unknown as StepResult; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps, base, reqId: 1 });
  core.dispose();
  return got;
}
const n = (r: StepResult, k: string): number => r.fp[k] as number;

/** The talk open on a slide, as the page lays it. */
async function talkAt(id: string, stop: number) {
  const deck = (await loadDeck(id))!, stops = stopsOf(deck), ui = useUi.getState();
  ui.openDeck(deck); ui.setStops(stops);
  useUi.setState({ pos: goto(stops, stop) });
  return { deck, stops, pos: useUi.getState().pos };
}
const made = () => { const { deck } = askedDeck({ title: 'Place a TIPS', line: 'x' }, ['pv'], true, ''); return { deck, stops: stopsOf(deck).slice(0, 3), pos: { stop: 2, beat: 0 } }; };
const rows = [{ name: 'Portal vein pressure, mmHg', was: '19.8', now: '13.5' }];

test('an aside keeps the slide it was asked on, and Back, Next, Escape and the clicker all return to it', async () => {
  const home = await talkAt('carvedilol', 4);
  const leave: [string, () => void][] = [
    ['Back', () => { useUi.getState().move('back'); }], ['Next', () => { assert.equal(stepNext(), 'moved', 'an aside never ends the talk'); }], ['the way back', () => useUi.getState().endAside()],
  ];
  for (const [name, press] of leave) {
    useUi.getState().openAside(made(), rows);
    assert.notEqual(useUi.getState().deck, home.deck);
    press();
    const ui = useUi.getState();
    assert.equal(ui.aside, null, name);
    assert.deepEqual([ui.deck, ui.stops, ui.pos], [home.deck, home.stops, home.pos], name);
    assert.equal(ui.placed, ui.nonce, 'its stops are in with it, so the talk is not laid again at its first slide');
    assert.equal(ui.returned, ui.pos, 'its days are lived and its procedure done');
  }
});

test('a second question from an aside still goes back to the first slide; a slide of a talk goes on with Next, and a number means the talk\'s own slides', async () => {
  const home = await talkAt('carvedilol', 4), other = (await loadDeck('ascites'))!, stops = stopsOf(other);
  useUi.getState().openAside(made(), rows);
  useUi.getState().openAside({ deck: other, stops, pos: goto(stops, 2) }, null);
  stepNext();
  while (useUi.getState().pos.stop === 2) stepNext();
  assert.equal(useUi.getState().deck, other);
  assert.equal(useUi.getState().pos.stop, 3);
  useUi.getState().endAside();
  assert.equal(useUi.getState().deck, home.deck);
  assert.equal(useUi.getState().pos.stop, 4);
  useUi.getState().openAside(made(), rows);
  useUi.getState().go(6);
  assert.deepEqual([useUi.getState().deck, useUi.getState().pos.stop, useUi.getState().aside], [home.deck, 6, null]);
  useUi.getState().openDeck(null);
});

test('the phone\'s clock and slide count stay the talk\'s own during an aside', async () => {
  const home = await talkAt('carvedilol', 4), seen: (Talk | null)[] = [];
  const off = watchTalk((t) => seen.push(t));
  for (let i = 0; i < 200 && !seen.some(Boolean); i++) await new Promise((r) => setTimeout(r, 20));
  useUi.getState().openAside(made(), rows);
  const t = seen.at(-1)!;
  assert.equal(t.deck.id, home.deck.id);
  assert.deepEqual(t.aside, { stop: 4, n: home.stops.length, title: home.stops[4]!.kind === 'slide' ? home.deck.slides[3]!.title : '', made: rows });
  assert.equal(t.views[t.stop]!.title, 'Place a TIPS');
  useUi.getState().endAside();
  assert.equal(seen.at(-1)!.aside, null);
  off(); useUi.getState().openDeck(null);
});

test('a treatment is worked out on a copy: the patient on the figure is not touched, and the answer is the engine\'s', async () => {
  const [before] = await chain([{ preset: 'csph' }]);
  const params = before!.params as Params, was = JSON.stringify(params);
  dryRun(params, () => { updateParams({ tips: { d: 0.8 } } as never); assert.notEqual(JSON.stringify(currentParams()), was, 'the order reads its own copy'); });
  assert.equal(JSON.stringify(params), was);
  const tips = stepFor('Treat', 'TIPS', 8, params)!, tap = stepFor('Treat', 'Paracentesis', 5, params);
  assert.ok(tips && tap);
  const [after] = await chain([tips], before!.base);
  // (the stent takes pressure off the portal vein and carries the flow: far under the 12 mmHg target from a starting gradient above it)
  assert.ok(n(before!, 'ppg') > 12 && n(after!, 'ppg') < 12, `${n(before!, 'ppg')} to ${n(after!, 'ppg')}`);
  assert.ok(n(after!, 'pv') < n(before!, 'pv') - 3);
  assert.equal(JSON.stringify(params), was);
});

test('an order that would change nothing makes no slide', async () => {
  const [before] = await chain([{ preset: 'csph' }]), params = before!.params as Params;
  assert.equal(stepFor('Treat', 'No such order', null, params), null);
  const dilated = stepFor('Treat', 'TIPS', 8, params) as { params: Params }, [after] = await chain([dilated], before!.base);
  assert.equal(stepFor('Treat', 'TIPS', 8, after!.params as Params), null, 'the stent he has');
});

test('the states of a made slide are given, not worked out in a chain, and the last question\'s are dropped', () => {
  const state = { fp: { pv: 1 } } as unknown as StepResult;
  const a = askedDeck({ title: 'a', line: 'a' }, ['pv'], true, ''), b = askedDeck({ title: 'b', line: 'b' }, ['pv'], false, '');
  putStates(a.copied, [state, state]);
  assert.equal(useStates.getState().results[a.deck.id]?.length, 2);
  putStates(b.copied, [state, state]);
  assert.equal(useStates.getState().results[a.deck.id], undefined);
  assert.equal(b.deck.slides[1]!.title, 'b');
});
