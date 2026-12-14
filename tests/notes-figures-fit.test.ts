// A figure that says nothing to its text stays off the paper (figures/fit.ts; 14 Dec 2026, Mohammad: "a lot of those figures make no sense based on text"). Judged over every talk with stand-in pictures:
// the plan is the real one, the pictures are blank or numbered by the test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import type { Deck } from '../src/decks/schema.ts';
import { figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { readPanel, tagPanel } from '../src/ui/deck/figures/group.ts';
import { bareBody, carriesNumber, withoutBlankFigures, withoutFlatReadings } from '../src/ui/deck/figures/fit.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));
const BLANK = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text x="1" y="1">LIVER</text></svg>';
const NUMBERED = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text x="1" y="1">Portal vein 21.0</text></svg>';

test('a number on the drawing is told from organ names alone', () => {
  assert.ok(!carriesNumber(BLANK));
  assert.ok(carriesNumber(NUMBERED));
});

test('over every talk: a blank bare-body figure is left out after the talk\'s first figure; a numbered one, a station or any other view is never touched', async () => {
  let dropped = 0, kept = 0;
  for (const d of await all()) {
    const asks = figureAsks(d), blocks = new Map(d.slides.map((s) => [s.id, s]));
    const blank = new Map(asks.map((a) => [a.block, BLANK] as const));
    const numbered = new Map([...blank.keys()].map((k) => [k, NUMBERED] as const));
    const after = withoutBlankFigures(d, blank)!;
    assert.equal(withoutBlankFigures(d, numbered)!.size, numbered.size, `${d.id}: a figure with a number stays`);
    const order = [...new Set(asks.map((a) => a.of))];
    for (const k of order) {
      const ask = asks.filter((a) => a.of === k).at(-1)!, last = blocks.get(ask.slide)!;
      const left = asks.filter((a) => a.of === k).every((a) => !after.has(a.block));
      if (k === order[0]) assert.ok(!left, `${d.id}/${k}: the talk's first figure stays`);
      else assert.equal(left, bareBody(last), `${d.id}/${k}: left out only when the slide is a bare body`);
      left ? dropped++ : kept++;
    }
  }
  assert.ok(dropped > 20 && kept > 100, `${dropped} left out, ${kept} kept`);
});

test('Ascites "What do diuretics do": two near-identical whole-body panels (no diuretics, diuretics) with no number on them print nothing', async () => {
  const d = (await loadBuiltin('ascites'))!, asks = figureAsks(d).filter((a) => a.of === 'diuretics');
  assert.ok(asks.length >= 2, 'the block is a group of button states');
  const panels = new Map(asks.map((a) => [a.block, BLANK.replace('<svg ', `<svg data-panel="${a.button?.label ?? ''}" data-lens="pressure" `)] as const));
  // (the first figure of the talk must exist in the map for the diuretics block not to be the talk's first)
  const first = figureAsks(d)[0]!;
  const map = new Map([[first.block, BLANK], ...panels]);
  const after = withoutBlankFigures(d, map)!;
  assert.ok(after.has(first.block), 'the talk\'s first figure stays');
  for (const k of panels.keys()) assert.ok(!after.has(k), `${k}: left out`);
  const lensed = new Map([[first.block, BLANK], ...[...panels].map(([k, v]) => [k, v.replace('data-lens="pressure"', 'data-lens="flow"')] as const)]);
  for (const k of panels.keys()) assert.ok(withoutBlankFigures(d, lensed)!.has(k), `${k}: another lens is news`);
});

test('a slider reading that is the same at every stop is taken off the panels, one that moves stays', () => {
  const panel = (label: string): string => tagPanel('<svg xmlns="http://www.w3.org/2000/svg"><text>x</text></svg>', { label, lens: null });
  const flat = new Map([['bcs', panel('None · Ascites 5.0 L')], ['bcs#2', panel('¼ · Ascites 5.0 L')], ['bcs#3', panel('Occlusive · Ascites 5.0 L')]]);
  const gone = withoutFlatReadings(flat)!;
  assert.deepEqual([...gone.values()].map((v) => readPanel(v).label), ['None', '¼', 'Occlusive']);
  const moves = new Map([['a', panel('None · Portal vein 9.3 mmHg')], ['a#2', panel('¼ · Portal vein 10.2 mmHg')], ['a#3', panel('Occlusive · Portal vein 23.0 mmHg')]]);
  assert.equal(withoutFlatReadings(moves), moves, 'a reading that moves is left as it is');
  const two = new Map([['b', panel('None · Ascites 5.0 L')], ['b#2', panel('Occlusive · Ascites 5.0 L')]]);
  assert.equal(withoutFlatReadings(two), two, 'two panels are no slider');
});
