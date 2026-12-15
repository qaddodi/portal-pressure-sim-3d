// Wording slips on the printed notes (14 Dec 2026, art direction G): a sentence that starts from a fact starts with a capital, a block with no figure never says "the figure",
// the guideline's figures are named as the guideline's, US spellings, and a question is asked once even when it is reworded.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expandFactText } from '../src/clinical/expand.ts';
import { textbook, withoutFigureWords } from '../src/decks/say/textbook.ts';
import { sameAsk } from '../src/ui/deck/same-question.ts';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { ensureChartsBaked } from './baked-decks.ts';

ensureChartsBaked();

test('a fact at the start of a sentence takes a capital, in the middle it does not', () => {
  assert.match(expandFactText('{fact:nsbb.response}.'), /^A fall of/);
  assert.match(expandFactText('It matters. {fact:nsbb.response} counts.'), /It matters\. A fall of/);
  assert.match(expandFactText('Response is {fact:nsbb.response}.'), /is a fall of/);
});

test('words about a figure go where the block prints none, and the sentence after its semicolon stays', () => {
  assert.equal(withoutFigureWords('The figure shows the HVPG response; the fall in decompensation is a trial result. Next point.'), 'The fall in decompensation is a trial result. Next point.');
  assert.equal(withoutFigureWords('The figure compares sodium balance. Albumin helps.'), 'Albumin helps.');
  assert.equal(withoutFigureWords('Colored by oxygen, portal blood is darker.'), 'Portal blood is darker.');
  assert.equal(withoutFigureWords('Albumin rises slowly, and by less than the figure shows.'), 'Albumin rises slowly.');
  assert.equal(withoutFigureWords('A round figure of 100 nm.'), 'A round figure of 100 nm.');
});

test('no talk, printed with no figures, says "the figure" or a view of it', async () => {
  for (const id of deckOrder()) {
    const d = (await loadBuiltin(id))!, html = handoutHTML(d, []);
    const text = html.replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(text, /\bThe figure (?:shows|compares|draws|plays|is)\b|\b[Tt]he flow lens on the figure\b|\bColored by (?:oxygen|origin)\b|\bIn cross-section,/, `${id}: a figure that is not printed`);
  }
});

test("a guideline's figure is named as the guideline's, never read as the handout's own; spellings are US", () => {
  assert.match(textbook('the algorithm of Baveno VIII (Fig. 3), lit for him'), /Baveno VIII \(its Fig\. 3\)/);
  assert.match(textbook('Treat it (9.10a, Fig. 5).'), /\(9\.10a, Baveno VIII Fig\. 5\)/);
  assert.equal(textbook('an aetiological factor and oestrogen'), 'an etiological factor and estrogen');
  assert.doesNotMatch(textbook('Switch to propranolol. What happens to the portal vein pressure, and why?'), /\bhe\b/);
});

test('a question reworded with the same answer is asked once', () => {
  assert.ok(sameAsk(['Which veins form the portal vein?', 'The splenic and superior mesenteric veins.'], ['What joins to make the portal vein?', 'The splenic and superior mesenteric veins join.']));
  assert.ok(!sameAsk(['What is HVPG?', 'The wedged minus the free hepatic venous pressure.'], ['What is the SAAG?', 'Serum albumin minus ascitic albumin, at or above 1.1 g/dL.']));
});

// (the standing disclaimers a talk repeats on later cards are a content call, listed here until the design lead rules; every other sentence prints once across a block and the block after it)
const KNOWN_REPEATS = ['The numbers are for this one patient, not trial results.', 'A response is a fall of 10% or more or an HVPG of 12 mmHg or less.', 'The point on the map is this patient’s sample.'];
test('no sentence of 40 letters or more prints twice in one block or in two blocks in a row, in any talk', async () => {
  const bad: string[] = [];
  for (const id of deckOrder()) {
    const html = handoutHTML((await loadBuiltin(id))!, []);
    let prev = new Set<string>();
    html.split('<section class="slide">').slice(1).forEach((blk, i) => {
      const text = blk.split('</section>')[0]!.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ');
      const here = new Set<string>();
      for (const s of text.split(/(?<=[.?!])\s+/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length >= 40 && !KNOWN_REPEATS.includes(x))) {
        if (here.has(s) || prev.has(s)) bad.push(`${id} block ${i + 1}: ${s.slice(0, 70)}`);
        here.add(s);
      }
      prev = here;
    });
  }
  assert.deepEqual(bad, []);
});

test('the Dec 15 slips: a joined list, a sentence that parses, a mark the figure does not show', () => {
  assert.equal(textbook('adds inflow and retains sodium, water'), 'adds inflow and retains sodium and water');
  assert.equal(textbook('follow the sinusoidal pressure gradient, and the blood volume here is the result.'), 'follow the sinusoidal pressure gradient; the blood volume is the result.');
  assert.doesNotMatch(textbook('The red blocks mark where the pressure falls.'), /red/);
  assert.ok(sameAsk(['Which treatment lowers the gradient most, and which drug comes next?', 'A TIPS.'], ['Which treatment lowers the portal pressure gradient most, and what is its downside?', 'TIPS.']));
});
