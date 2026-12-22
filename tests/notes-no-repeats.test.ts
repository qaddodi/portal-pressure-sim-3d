// The learner's notes say each thing once (owner, 1 Dec 2026, on slide 1 of The portal circulation: "The pDF notes have repetitions? Why? NO repetitions. At all."). The page
// printed three tellings of every slide: the speaker's say line, the card's own line and the background note, which retold the card. Now a block's key line is the card's line,
// the say line stays with the Presenter view, and the background carries only what the card does not say. This test reads every block of every talk as it prints, with the
// build's numbers, and fails on any sentence or clause of the background or the readings that repeats the card or another one (tests/notes-repeats.ts says how).
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { ensureChartsBaked } from './baked-decks.ts';
import { repeatsOfDeck, repeatsOf, repeatsAcross, fpsOf, factsOf, piecesOf } from './notes-repeats.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { inflowMarker } from '../src/ui/charts/flows/layout.ts';

ensureChartsBaked();

test('the detector: a fact or a sentence said twice is a repeat; the same threshold in two different facts, a question and two lines of one card are not', () => {
  assert.deepEqual([...factsOf('2 to 4 cm from the IVC, within about 2 mmHg; about three quarters of the flow')], ['2 cm', '4 cm', '2 mmHg', 'three quarters']);
  assert.deepEqual(piecesOf('One thing; another. A third: here.'), ['One thing', 'another.', 'A third', 'here.']);
  const card = { where: 'key' as const, text: 'The splenic and superior mesenteric veins join behind the pancreas to form the portal vein, which supplies about three quarters of hepatic blood flow.' };
  const said = (t: string) => repeatsOf('1', [card, { where: 'background', text: t }]).length;
  assert.equal(said('Portal flow is about 1 to 1.2 L/min, three quarters of hepatic blood flow.'), 1, 'the same share of the same flow');
  assert.equal(said('The splenic and superior mesenteric veins meet behind the pancreas and form the portal vein.'), 1, 'the same sentence in other words');
  assert.equal(said('The inferior mesenteric vein most often joins the splenic vein.'), 0, 'a new fact');
  assert.equal(repeatsOf('5', [{ where: 'key', text: 'In this case the HVPG is 11.1 mmHg, which is ≥10 mmHg' }, { where: 'background', text: 'From 10 mmHg varices and decompensation become possible' }]).length, 0, 'one threshold, two facts');
  assert.equal(repeatsOf('1', [{ where: 'key', text: 'PPG spans the portal vein to the IVC.' }, { where: 'screen', text: 'EUS-PPG spans the liver, from the left portal vein to the left hepatic vein.' }]).length, 0, 'two lines of the card');
});

test('the portal circulation, slide 1 (his screenshot): the key line is the card\'s line, printed once; no say line; the Healthy mark does not repeat the bar', async () => {
  const d = (await loadBuiltin('circulation'))!;
  const html = handoutHTML(d, []);
  const b1 = html.split('<section class="slide">')[1]!;
  assert.match(b1, /<div class="line-say"><p>The splenic and superior mesenteric veins join behind the pancreas to form the portal vein/);
  assert.equal(b1.split('join behind the pancreas').length - 1, 1, 'the joining of the veins is told once');
  assert.doesNotMatch(b1, /Each color on the figure is a source/, 'the speaker\'s say line is not the learner\'s');
  // (the inflow bar's Healthy mark printed "Healthy portal 72%" over the bar's own "Portal vein 72%": at the healthy share it says "Healthy" alone, the bar gives the share)
  const healthy = [{ id: 'portal', pct: 72 }, { id: 'artery', pct: 28 }] as never, measure = (t: string) => t.length * 6;
  assert.equal(inflowMarker(healthy, 300, 12, measure, 72)?.text, 'Healthy');
  assert.equal(inflowMarker(healthy, 300, 12, measure, 41)?.text, 'Healthy portal 72%', 'away from it, the mark names the healthy share');
});

/** Pairs the check flags that are not repeats (two different facts in shared words), each with why. The list only shrinks: an entry that no longer matches must leave it. */
const ALLOWED: Record<string, string> = JSON.parse(readFileSync(new URL('./notes-repeats-allowed.json', import.meta.url), 'utf8'));
// (a number in the words is "#" in the key: a reading the engine moved, "118/78 (91)" to "119/78 (92)" at the 21 Dec pin, is still the pair that was judged)
const noNumbers = (t: string) => t.replace(/\d+(?:[.,]\d+)?/g, '#');
const keyOf = (id: string, slide: string, a: string, b: string) => `${id} · ${slide.split(' ')[0]} · ${noNumbers(a.slice(0, 40))} | ${noNumbers(b.slice(0, 40))}`;

test('no talk\'s notes say anything twice within a slide', async () => {
  const all: string[] = [], used = new Set<string>();
  for (const id of deckOrder()) {
    const d = await loadBuiltin(id);
    if (!d) continue;
    for (const r of repeatsOfDeck(d)) {
      const k = keyOf(id, r.slide, r.a.text, r.b.text);
      if (ALLOWED[k]) { used.add(k); continue; }
      all.push(`${k}\n   ${r.why}\n   [${r.a.where}] ${r.a.text}\n   [${r.b.where}] ${r.b.text}`);
    }
  }
  assert.equal(all.length, 0, `${all.length} repeats (node tests/notes-repeats.ts <talk> lists one talk's):\n${all.slice(0, 40).join('\n')}`);
  const stale = Object.keys(ALLOWED).filter((k) => !used.has(k));
  assert.deepEqual(stale, [], 'an allowed pair no longer flagged leaves tests/notes-repeats-allowed.json');
  for (const [k, why] of Object.entries(ALLOWED)) assert.ok(why.length > 20, `${k}: says why it is not a repeat`);
});

/** Pairs of slides of one talk that give the same quantities in the same words and are not a repeat: a later slide applies the rule to its own patient or question, with its reason. */
const ACROSS: Record<string, string> = JSON.parse(readFileSync(new URL('./notes-repeats-across-allowed.json', import.meta.url), 'utf8'));

test('no talk\'s notes retell a rule of an earlier slide in a later background (HVPG 7, 11 and 12 each gave the PPG rule, 16 Dec); an equation prints once a talk', async () => {
  const all: string[] = [], used = new Set<string>();
  for (const id of deckOrder()) {
    const d = await loadBuiltin(id);
    if (!d) continue;
    for (const r of repeatsAcross(d)) {
      const k = `${id} · ${r.from.split(' ')[0]} | ${r.to.split(' ')[0]} · ${r.b.text.slice(0, 40)}`;
      if (ACROSS[k]) { used.add(k); continue; }
      all.push(`${k}\n   [${r.a.where}] ${r.a.text}\n   [background] ${r.b.text}`);
    }
    const eqs = handoutHTML(d, fpsOf(d)).split('<section class="slide">').slice(1).flatMap((b) => [...b.matchAll(/<p class="eq">([\s\S]*?)<\/p>/g)].map((m) => m[1]!));
    assert.equal(new Set(eqs).size, eqs.length, `${id}: an equation is printed once in a talk`);
  }
  assert.deepEqual(all, [], `${all.length} retold rules`);
  assert.deepEqual(Object.keys(ACROSS).filter((k) => !used.has(k)), [], 'an allowed pair no longer flagged leaves tests/notes-repeats-across-allowed.json');
});
