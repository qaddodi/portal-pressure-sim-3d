// The slides' button states in the Lecture notes (owner, 14 Dec 2026: "Buttons slides should have all states depending on what button figures"): a slide whose compare row changes the figure
// prints one figure per button. Over every talk: which slides, which buttons, the keys, and the marks. The press itself is judged in tests/notes-figures-mounts.test.ts and the headless proof.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import type { Deck } from '../src/decks/schema.ts';
import { figureAsks, showsFigure } from '../src/ui/deck/figures/blocks.ts';
import { blocksOf } from '../src/ui/deck/notes-model.ts';
import { sliderOf } from '../src/ui/deck/figures/slider-stops.ts';
import { buttonStates, movesFigure, ownFigure, sameAs, sameKey, stampState, stateKey } from '../src/ui/deck/figures/states.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));

test('every slide with a compare row that moves the figure is asked for as a group: one figure a button, in the row\'s order, under the one key scheme', async () => {
  let groups = 0, extra = 0;
  for (const d of await all()) {
    const asks = figureAsks(d), keys = new Set<string>();
    for (const a of asks) { assert.ok(!keys.has(a.block), `${d.id}/${a.block}: a key is asked once`); keys.add(a.block); }
    for (const b of blocksOf(d)) {
      const id = b.parts[0]!.id, last = b.parts.at(-1)!, states = showsFigure(last) && !sliderOf(last) ? buttonStates(last) : null;
      const mine = asks.filter((a) => a.button && a.slide === last.id);
      if (!states) { assert.equal(mine.length, 0, `${d.id}/${id}: no buttons that move the figure, no button figures`); continue; }
      groups++;
      // (a slide that also plays days has its day 0 first, so its buttons' keys follow it: figures/timeline.ts withDays)
      const skip = asks.some((a) => a.of === id && a.at.k === 'rest') ? 1 : 0;
      // (a procedure slide that is also a compare row: its own button's place is the procedure's steps, figures/proc-steps.ts; the other buttons keep the row's order)
      const steps = asks.filter((x) => x.of === id && x.at.k === 'step').length;
      if (steps) assert.deepEqual(mine.map((x) => x.button!.k), states.filter((x) => !x.own).map((x) => x.k), `${d.id}/${id}: the other buttons, the row's order`);
      else assert.deepEqual(mine.map((a) => a.block), states.map((s) => stateKey(id, s.k + skip)), `${d.id}/${id}: one figure a button, the row's order`);
      assert.ok(states.length >= 2 && states.length <= 6, `${d.id}/${id}: ${states.length} buttons (a group is two to six figures)`);
      assert.equal(states.filter((s) => s.own).length, 1, `${d.id}/${id}: exactly one button is the slide's own state`);
      if (!steps) assert.equal(mine[0]!.block, stateKey(id, skip), `${d.id}/${id}: the first button keeps the block's own key (behind a day 0 where the slide plays days)`);
      for (const a of mine) assert.equal(a.button!.of, states.length);
      // (the slide's own button is drawn as the slide ends, and asked for even where the plan would leave the block out as a repeat of the one before)
      assert.ok(steps ? !mine.some((a) => a.button!.own) : mine.some((a) => a.button!.own), `${d.id}/${id}: the own state is in the group (as the steps of its procedure where it has one)`);
      extra += mine.filter((a) => !a.button!.own).length;
    }
    // (a slide that is not a group's keeps the plan's own ask)
    for (const a of asks.filter((x) => !x.button)) assert.ok(blocksOf(d).some((b) => b.parts[0]!.id === a.of), `${d.id}/${a.block}: a block of the notes`);
  }
  assert.ok(groups >= 60 && extra >= 80, `${groups} groups, ${extra} pressed figures`);
});

test('a button that only moves an instrument (the Doppler\'s sample spot, an instrument option) prints no figure of its own', async () => {
  for (const d of await all()) for (const s of d.slides) {
    const row = s.controls?.compare?.opts;
    if (row?.some((o) => !movesFigure(o))) assert.equal(buttonStates(s), null, `${d.id}/${s.id}: a row with an instrument button is no figure group`);
  }
  assert.equal(buttonStates({ controls: { compare: { name: 'x', opts: [{ label: 'A', own: true, how: 'state' }, { label: 'B', how: 'state' }] } } }, )!.length, 2);
  assert.equal(buttonStates({ controls: { compare: { name: 'x', opts: [{ label: 'A', own: true, how: 'state', gate: 'mid' }, { label: 'B', how: 'state', gate: 'far' }] } } }), null);
  assert.equal(buttonStates({ controls: { whatIf: { label: 'x', paths: ['a'], min: 0, max: 1, step: 0.1 } } }), null);
});

test('a lens button colours its figure with its own lens; the others keep the slide\'s', async () => {
  const lens = buttonStates({ scene: { lens: 'pressure' } as never, controls: { compare: { name: 'x', opts: [{ label: 'Pressure', own: true, lens: 'pressure', how: 'lens' }, { label: 'Oxygen', lens: 'oxygen', how: 'lens' }] } } })!;
  assert.deepEqual(lens.map((s) => s.lens), ['pressure', 'oxygen']);
  const patient = buttonStates({ scene: { lens: 'origin' } as never, controls: { compare: { name: 'x', opts: [{ label: 'A', own: true, how: 'state' }, { label: 'B', how: 'params' }] } } })!;
  assert.deepEqual(patient.map((s) => s.lens), ['origin', 'origin']);
});

test('a pressed figure is marked with what was chosen; two figures of a slide that are the same picture compare equal whatever their keys', () => {
  const ask = { block: 'a#2', of: 'a', at: { k: 'end' as const }, label: null, slide: 'a', lens: 'oxygen', button: { k: 1, of: 2, label: 'Fe & "O"', own: false } };
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><mask id="fm-a2"></mask></svg>';
  const marked = stampState(svg, ask);
  assert.match(marked, /^<svg data-panel="Fe &amp; &quot;O&quot;" data-lens="oxygen" xmlns=/);
  assert.equal(stampState(svg, { block: 'a', of: 'a', at: { k: 'end' }, label: null, slide: 'a', lens: null }), svg, 'a figure of no button is left as it is');
  assert.equal(sameKey(marked, 'a#2'), sameKey(svg.replace('fm-a2', 'fm-a3'), 'a#3'));
  assert.match(sameAs('a'), /^<svg [^>]*data-same="a"/);
  assert.equal(stateKey('x', 0), 'x'); assert.equal(stateKey('x', 2), 'x#3');
});

test('a notes block that prints one figure prints the slide\'s own button\'s, wherever it falls in the group, and follows a same-picture mark', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>';
  const mk = (n: number, own: boolean, k: number): string => stampState(svg, { block: stateKey('a', k), of: 'a', at: { k: 'end' }, label: null, slide: 'a', lens: null, button: { k, of: 3, label: `B${n}`, own } });
  const group = new Map([['a', mk(1, false, 0)], ['a#2', mk(2, true, 1)], ['a#3', mk(3, false, 2)]]);
  assert.match(ownFigure(group, 'a')!, /data-panel="B2"/);
  // (the own figure came out as the first button's: it stands as a mark of it, and the first's figure is the one printed)
  const twin = new Map([['a', mk(1, false, 0)], ['a#2', sameAs('a', true)]]);
  assert.match(ownFigure(twin, 'a')!, /data-panel="B1"/);
  assert.equal(ownFigure(new Map([['a', svg]]), 'a'), svg, 'a block with no buttons: its own figure');
  assert.equal(ownFigure(new Map(), 'a'), null);
});
