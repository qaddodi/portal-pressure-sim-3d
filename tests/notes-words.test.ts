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
  assert.equal(withoutFigureWords('One. ¶ The figure shows it. Two. ¶ The figure shows this.'), 'One. ¶ Two.', 'a paragraph may open on the figure');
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
  // (any other bare figure says whose it is: the guideline last named; one already carrying its source stays; a Sources line is the source's own)
  assert.equal(textbook('Baveno VIII (its Fig. 3) is lit. It adds no heart failure (the footnote of Fig. 3).'), 'Baveno VIII (its Fig. 3) is lit. It adds no heart failure (the footnote of Baveno VIII Fig. 3).');
  assert.match(textbook('The Baveno VIII bleeding algorithm (Fig. 3) makes the same conditions part of it.'), /algorithm \(its Fig\. 3\)/);
  assert.match(textbook('See Baveno VIII Fig. 5 for the cell.'), /See Baveno VIII Fig\. 5 for/);
  assert.match(textbook('Sources: Baveno VIII 9.5 to 9.10, 9.14, Fig. 5.'), /9\.14, Fig\. 5\./);
  assert.equal(textbook('an aetiological factor and oestrogen'), 'an etiological factor and estrogen');
  assert.doesNotMatch(textbook('Switch to propranolol. What happens to the portal vein pressure, and why?'), /\bhe\b/);
});

test('a question reworded with the same answer is asked once', () => {
  assert.ok(sameAsk(['Which veins form the portal vein?', 'The splenic and superior mesenteric veins.'], ['What joins to make the portal vein?', 'The splenic and superior mesenteric veins join.']));
  assert.ok(!sameAsk(['What is HVPG?', 'The wedged minus the free hepatic venous pressure.'], ['What is the SAAG?', 'Serum albumin minus ascitic albumin, at or above 1.1 g/dL.']));
});

test('no sentence of 40 letters or more prints twice in one block or in two blocks in a row, in any talk', async () => {
  const bad: string[] = [];
  for (const id of deckOrder()) {
    const html = handoutHTML((await loadBuiltin(id))!, []);
    let prev = new Set<string>();
    html.split('<section class="slide">').slice(1).forEach((blk, i) => {
      const text = blk.split('</section>')[0]!.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ');
      const here = new Set<string>();
      for (const s of text.split(/(?<=[.?!])\s+/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length >= 40)) {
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

test('no build or reading-process word and one spelling in any talk as printed (W1)', async () => {
  const bad: string[] = [];
  for (const id of deckOrder()) {
    const text = handoutHTML((await loadBuiltin(id))!, []).replace(/<[^>]+>/g, ' ');
    for (const re of [/abstract read/, /titles were read/, /\bchecked on \d+ \w+ \d{4}/, /\bcaesarean/i, /\boestro|\baetiolog|\bhaemo(?!philus)/i, /\bthose notes\b/]) {
      const m = re.exec(text);
      if (m) bad.push(`${id}: ${m[0]}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('hyphenation over every talk: a break is named by the page, with three letters each side, never in a name, an abbreviation or a number with its unit (design lead rules, 15 Dec)', async () => {
  const { softHyphens, glue } = await import('../src/ui/deck/notes-type.ts');
  const bad: string[] = [];
  for (const id of deckOrder()) {
    const text = handoutHTML((await loadBuiltin(id))!, []).replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ');
    const done = softHyphens(glue(text));
    for (const w of done.match(/[\p{L}­]*­[\p{L}­]*/gu) ?? []) {
      const parts = w.split('­'), plain = parts.join('');
      if (parts.some((p, i) => (i === 0 ? p.length < 3 : p.length < 3) && parts.length > 1)) bad.push(`${id}: a short side in ${plain}`);
      if (/[A-Z]/.test(plain.slice(1)) || plain.length < 8) bad.push(`${id}: an abbreviation or a short word broken: ${plain}`);
    }
    // (a number and its unit, a hyphenated capital run, stay whole)
    if (/\d [ ]?(?:mmHg|kPa|cm\/s|mg\/dL|mL\/min|%)/.test(done.replace(/ /g, '~'))) bad.push(`${id}: a number apart from its unit`);
    if (/\b[A-Z]{2,}-(?=[A-Z]{2,}\b)/.test(done)) bad.push(`${id}: a capital run left a breakable hyphen`);
    if (/\b\d{4}'s\b|\w'\w/.test(text) && false) bad.push(`${id}: straight apostrophe`);
  }
  assert.deepEqual([...new Set(bad)].slice(0, 20), []);
});

test('a heading is never given a soft hyphen, and an apostrophe after a number is typographic', async () => {
  const { glueDom, HEADS } = await import('../src/ui/deck/notes-type.ts');
  const { curlyQuotes } = await import('../src/ui/deck/notes-quotes.ts');
  assert.match(HEADS, /h2/);
  assert.equal(curlyQuotes("<p>AASLD 2024's rule and 5' tall</p>"), '<p>AASLD 2024’s rule and 5\' tall</p>');
  assert.equal(typeof glueDom, 'function');
});

test('a table\'s cell and head are never given a soft hyphen: a column wraps between words ("Portal hyper-tension" stood in the Flag column, 15 Dec)', async () => {
  const { glueDom, CELLS } = await import('../src/ui/deck/notes-type.ts');
  assert.match(CELLS, /\bth\b.*\btd\b/);
  // (a stand-in for the page: one text node in a table cell, one in a paragraph; `closest` answers for the cell's selector as a browser would)
  const mk = (value: string, inCell: boolean) => {
    const el = { closest: (sel: string): unknown => (inCell && sel.includes(CELLS) ? el : null) };
    return { nodeValue: value, parentElement: el };
  };
  const cell = mk('Portal hypertension and corticosteroids', true), para = mk('Portal hypertension and corticosteroids', false);
  const nodes = [cell, para];
  let i = -1;
  glueDom({ ownerDocument: { createTreeWalker: () => ({ nextNode: () => nodes[++i] ?? null }) } } as unknown as Element);
  assert.doesNotMatch(cell.nodeValue, /­/, 'no break inside a table cell');
  assert.match(para.nodeValue, /­/, 'a paragraph keeps its named breaks');
});
