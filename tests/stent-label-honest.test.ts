// "No stent chosen yet the callout says Covered stent" (Mohammad, 3 Dec). A figure label never names what is not on screen, and the stent has one label, the real "TIPS 8 mm" (labels/stent-labels.ts):
// a slide's mark with only a stent word ("Covered stent", "Bare stent", "Stent") on the TIPS or DIPS is never a callout, and any other mark on a stent stands only while that stent is placed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { figureCalls, isStentWord, stentOn } from '../src/ui/deck/figure-calls.ts';
import { RW_IDS } from '../src/decks/rw/copied/index.ts';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import { loadSource } from '../src/decks/source.ts';

type Slide = Parameters<typeof figurePlan>[0];
const slides = async () => {
  const decks: { id: string; slides?: readonly unknown[] }[] = [...(await Promise.all(RW_IDS.map((id) => loadSource(id)))), ...(await Promise.all(AG_IDS.map((id) => loadAgDeck(id)))), ...(await Promise.all(HP_IDS.map((id) => loadHpDeck(id))))];
  return decks.flatMap((d) => ((d.slides ?? []) as Slide[]).map((slide) => ({ deck: d.id, slide })));
};

test('the stent words', () => {
  for (const t of ['Covered stent', 'Bare stent', 'Stent', ' covered Stent ']) assert.ok(isStentWord(t), t);
  for (const t of ['TIPS', 'Stent stenosis', 'No stent']) assert.ok(!isStentWord(t), t);
  assert.ok(!stentOn('TIPS', { tips: { on: false } }) && stentOn('TIPS', { tips: { on: true } }) && !stentOn('TIPS', null));
});

test('on every slide of every deck: no stent word callout, and no mark on a stent that is not placed', async () => {
  let marks = 0;
  for (const { deck, slide } of await slides()) {
    const plan = figurePlan(slide);
    const off = { tips: { on: false }, dips: { on: false } }, on = { tips: { on: true, d: 8 }, dips: { on: true, d: 8 } };
    for (const params of [off, on, null]) {
      const cards = figureCalls(plan, { params }).cards;
      const onStent = (c: (typeof cards)[number]) => 'edge' in c.anchor && (c.anchor.edge === 'TIPS' || c.anchor.edge === 'DIPS');
      for (const c of cards.filter(onStent)) assert.ok(!isStentWord(c.text), `${deck}/${slide.id}: "${c.text}" invented beside the stent's own label`);
      if (params === off) for (const c of cards) assert.ok(!onStent(c), `${deck}/${slide.id}: "${c.text}" on a stent that is not placed`);
    }
    marks += plan.marks.filter((m) => m.edges[0] === 'TIPS' || m.edges[0] === 'DIPS').length;
  }
  assert.ok(marks > 20, 'the decks do mark stents');
});
