import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoresOf } from '../src/ui/charts/scores/model.ts';
import { SCORES } from '../src/decks/overlay/scores.ts';
import { loadSource } from '../src/decks/source.ts';

// Ten years, one man: the liver-function card at years 0, 6, 8 (slides of its own), 9 and 10 (under the criteria card). The albumin is the model's, read here from the numbers recorded for each
// slide (tests/fixtures/rw-numbers-3d.json); the bilirubin, INR and creatinine are set for his story. The card must say what each slide's words say, and the story must not run backwards.
const deck = await loadSource('ten-years');
const recorded = (JSON.parse(readFileSync(new URL('./fixtures/rw-numbers-3d.json', import.meta.url), 'utf8')) as { decks: Record<string, { salb: number }[]> }).decks['ten-years']!;
type Facts = Parameters<typeof scoresOf>[0];
interface Slide { id: string; line?: string; notes?: string; tool?: { kind?: string; facts?: Facts } }
const slides = deck.slides as unknown as Slide[];

function cardOf(id: string) {
  const i = slides.findIndex((s) => s.id === id);
  assert.ok(i >= 0, `${id} is a Ten years slide`);
  const s = slides[i]!;
  const facts = s.tool?.kind === 'scores' ? s.tool.facts! : SCORES[`ten-years/${id}`];
  assert.ok(facts, `${id} gives the card its facts`);
  return { s, sc: scoresOf(facts, recorded[i]!.salb) };
}

test('each year reads Child–Pugh and MELD from the case, and the words agree with the card', () => {
  for (const id of ['d0-liver', 'diuretics-liver', 'bands-liver', 'tips-recomp', 'list']) {
    const { s, sc } = cardOf(id);
    assert.equal(sc.missing.length, 0, `${id}: every component is given (${sc.missing})`);
    const words = `${s.line ?? ''} | ${s.notes ?? ''}`;
    for (const m of words.matchAll(/Child–Pugh ([ABC])\s?(\d+)(?! or)/g)) assert.deepEqual([sc.cls, sc.total], [m[1], Number(m[2])], `${id}: says Child–Pugh ${m[1]} ${m[2]}, the card gives ${sc.cls} ${sc.total}`);
    for (const m of words.matchAll(/MELD (\d+)\b(?!\.\d)/g)) assert.equal(sc.meld, Number(m[1]), `${id}: says MELD ${m[1]}, the card gives ${sc.meld}`);
  }
});

test('his liver function never improves over the ten years: the total and the MELD only rise', () => {
  const order = ['d0-liver', 'diuretics-liver', 'bands-liver', 'tips-recomp', 'list'].map((id) => cardOf(id).sc);
  for (let i = 1; i < order.length; i++) {
    assert.ok(order[i]!.total! >= order[i - 1]!.total!, `Child–Pugh falls between card ${i - 1} and ${i}`);
    assert.ok(order[i]!.meld! >= order[i - 1]!.meld!, `MELD falls between card ${i - 1} and ${i}`);
  }
  assert.deepEqual([order[0]!.cls, order[0]!.total], ['A', 5], 'year 0 is Child–Pugh A5');
  assert.deepEqual([order[2]!.cls, order[2]!.total], ['B', 8], 'year 8 is the Child–Pugh B 8 the bleed slides name');
});

test('year 9 is not yet Child–Pugh A5 or A6, so the recompensation verdict says so', () => {
  assert.match(cardOf('tips-recomp').sc.verdict!.text, /not yet consistent/);
});
