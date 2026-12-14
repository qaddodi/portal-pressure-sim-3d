// A slide that plays a procedure prints one figure for each of its steps in the notes (owner, 14 Dec 2026: "Procedures picture have to be taken at steps too all their steps").
// Over every talk: which slides, the keys they are kept under, the words under each, the picture of the snapshot plan each is taken at.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import type { Deck } from '../src/decks/schema.ts';
import { figureAsks, showsFigure } from '../src/ui/deck/figures/blocks.ts';
import { blocksOf } from '../src/ui/deck/notes-model.ts';
import { FIG_MAX, LABEL_MAX, figKey } from '../src/ui/deck/figures/group.ts';
import { isLastStep, isStepFigure, stampStep, stepPlanOf, stepWords, stepsKey, takeStepMonitors } from '../src/ui/deck/figures/proc-steps.ts';
import { itemFor } from '../src/ui/deck/figures/item-of.ts';
import { picturesOf } from '../src/debug/snapshot/static/pictures.ts';
import { NOT_TEXTBOOK } from '../src/decks/say/textbook.ts';
import { NOT_PLAIN } from '../src/decks/say/plain.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));

test('every procedure slide that shows a figure prints one figure for each step, in the order the room plays them', async () => {
  let slides = 0, figures = 0;
  for (const d of await all()) {
    const asks = figureAsks(d);
    for (const b of blocksOf(d)) {
      const id = b.parts[0]!.id, at = [...b.parts].reverse().find((p) => showsFigure(p) && stepPlanOf(d, p.id)), plan = at ? stepPlanOf(d, at.id) : null, mine = asks.filter((a) => a.of === id);
      const grouped = mine.some((a) => a.button || a.at.k === 'slider' || a.at.k === 'rest');
      if (!plan || grouped) { assert.ok(!mine.some((a) => a.at.k === 'step') || !grouped, `${d.id}/${id}: no step group beside another group`); continue; }
      slides++;
      assert.deepEqual(mine.map((a) => a.at), Array.from({ length: plan.steps }, (_, k) => ({ k: 'step', n: k, of: plan.steps })), `${d.id}/${id}: one figure for each step`);
      assert.deepEqual(mine.map((a) => a.block), Array.from({ length: plan.steps }, (_, k) => figKey(id, k + 1)), `${d.id}/${id}: the keys of the group`);
      assert.ok(plan.steps >= 2 && plan.steps <= FIG_MAX, `${d.id}/${id}: ${plan.steps} steps`);
      assert.equal(mine.filter(isLastStep).length, 1, `${d.id}/${id}: one last step`);
      assert.ok(isLastStep(mine.at(-1)!), `${d.id}/${id}: the last ask is the last step`);
      assert.match(stampStep('<svg x="1">', mine.at(-1)!), /^<svg data-step="" data-own="" /, 'the last step is the block\'s own figure');
      assert.equal(stampStep('<svg x="1">', mine[0]!), '<svg data-step="" x="1">');
      figures += mine.length;
    }
  }
  assert.ok(slides >= 15 && figures >= 60, `${slides} procedure slides, ${figures} step figures over ${IDS.length} talks`);
});

test('the words under a step are the card\'s own title, short and in the textbook\'s voice', async () => {
  const bad: string[] = [];
  for (const d of await all()) {
    for (const a of figureAsks(d).filter((x) => x.at.k === 'step')) {
      const w = a.label ?? '';
      if (!w || w.length > LABEL_MAX || /^\s|\s$|\s\s/.test(w)) bad.push(`${d.id}/${a.block}: "${w}"`);
      const hit = [...NOT_TEXTBOOK, NOT_PLAIN].map((re) => re.exec(w)?.[0]).find(Boolean);
      if (hit) bad.push(`${d.id}/${a.block}: "${hit}" in "${w}"`);
    }
  }
  assert.deepEqual(bad, []);
  assert.equal(stepWords('  Stent   in ', 3), 'Stent in');
  assert.equal(stepWords('', 2), 'Step 3');
});

test('each step is taken at the audit\'s picture at the end of that step', () => {
  // (a picked slide: the last beat and, on the beat the procedure plays on, the end of each step)
  const items = picturesOf(3, { steps: 4, beat: 2, titles: ['a', 'b', 'c', 'd'] }, true).map((p, i) => ({ slideId: 'x', stop: 5, beat: p.beat, step: p.step, stepsOf: 4, id: `i${i}` }));
  for (let n = 0; n < 4; n++) assert.equal(itemFor(items, { slide: 'x', at: { k: 'step', n, of: 4 } }, 0, () => '')?.step, n);
  assert.equal(itemFor(items, { slide: 'x', at: { k: 'step', n: 4, of: 5 } }, 0, () => ''), null, 'a step the plan does not have is none');
  assert.equal(itemFor(items, { slide: 'y', at: { k: 'step', n: 0, of: 4 } }, 0, () => ''), null);
});

test('a step\'s figure is told by its mark, wherever the mark stands on the root', () => {
  const a = { at: { k: 'step' as const, n: 0, of: 4 } };
  assert.ok(isStepFigure(stampStep('<svg xmlns="x" viewBox="0 0 1 1">', a)));
  assert.ok(isStepFigure('<svg data-panel="Stent in" data-step="" viewBox="0 0 1 1">'));
  assert.ok(!isStepFigure('<svg data-panel="Stent in" viewBox="0 0 1 1">'));
});

test('the monitors of a step group go under its panels, and the slide\'s one monitor is not printed again', () => {
  const step = (k: number): string => `<svg data-step="" data-panel="s${k}" viewBox="0 0 4 3"></svg>`;
  const blocks = [{ parts: [{ id: 'play' }] }, { parts: [{ id: 'other' }] }];
  const drawn = new Map([['play', ['<svg>last</svg>'], ], [stepsKey('play'), ['<svg>1</svg>', '<svg>2</svg>', '<svg>3</svg>']], ['other', ['<svg>x</svg>']]]);
  const charts = new Map(drawn);
  const mons = takeStepMonitors(blocks, drawn, charts, (id) => (id === 'play' ? [step(1), step(2), step(3)] : []));
  assert.deepEqual([...mons.keys()], ['play']);
  assert.equal(mons.get('play')!.length, 3);
  assert.ok(!charts.has('play'), 'its own monitor is the last step\'s');
  assert.ok(charts.has('other'));
  // (fewer panels than monitors: the group did not draw whole, the slide keeps its one monitor)
  const c2 = new Map(drawn);
  assert.equal(takeStepMonitors(blocks, drawn, c2, () => [step(1), step(2)]).size, 0);
  assert.ok(c2.has('play'));
});
