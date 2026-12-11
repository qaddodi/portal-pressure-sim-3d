// The slide spoiler check (deck review 11 Dec, feature 9): an editorial report, never a gate. These tests pin how it reads titles (a made-up deck), and that it runs over every real talk without
// failing. They assert nothing about how many real titles it lists or which: that is for a human pass (scripts/spoiler-check.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkDecks, plain, words, isClaim, scoreTitle, idfOf, slideFacts, draftTitle } from '../scripts/spoiler-check-lib.mjs';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';

const slide = (o: Record<string, unknown>) => ({ id: 'x', kicker: 'k', title: 't', line: 'l', notes: 'n', ...o });
const filler = Array.from({ length: 30 }, (_, i) => slide({ id: `f${i}`, title: `Topic ${i} of the liver`, line: `Words about topic ${i}.`, ask: [`Question ${i}?`, `Answer ${i}.`] }));
const deckOf = (...ss: Record<string, unknown>[]) => [{ id: 'd', title: 'D', slides: [...filler, ...ss] }];
const rowsFor = (...ss: Record<string, unknown>[]) => checkDecks(deckOf(...ss)).rows.filter((r) => r.id.startsWith('t-'));

test('markup is removed and words are content words only', () => {
  assert.equal(plain('The HVPG is {hvpg} and **high** (see [the wedge](wedge)).'), 'The HVPG is and high (see the wedge).');
  assert.deepEqual(words('The portal veins are 12 mmHg'), ['portal', 'vein', 'mmhg']);
  assert.ok(words('PVT in cirrhosis').includes('thrombosis'), 'a short form meets its spelled-out words');
});

test('a title that shares its key phrase with the answer to its question is listed, and says where it matched', () => {
  const rows = rowsFor(slide({ id: 't-1', title: 'A splenorenal shunt brings the PPG down to the HVPG', caseQ: 'What does the shunt do?', line: 'x', ask: ['Why?', 'The splenorenal shunt brings the PPG down to the HVPG, so the gradients agree.'] }));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].kind, 'overlap');
  assert.equal(rows[0].matched, 'the answer to its question');
  assert.equal(rows[0].tier, 'A');
  assert.match(rows[0].phrase, /splenorenal shunt/);
});

test('a title that already asks, or names only a topic, is not listed', () => {
  const rows = rowsFor(
    slide({ id: 't-q', title: 'Where does ascites come from?', line: 'Ascites comes from the sinusoids.', ask: ['Where?', 'The sinusoids.'] }),
    slide({ id: 't-topic', title: 'Two patients in the clinic', line: 'Cirrhosis in one, a clot in the other.', ask: ['Which?', 'The clot.'] }),
  );
  assert.deepEqual(rows.map((r) => r.id), []);
});

test('a title that states a result on a slide that asks is listed as a claim even when no words are shared', () => {
  const rows = rowsFor(slide({ id: 't-c', title: 'Alcohol abstinence lowers the portal pressure', line: 'Stopping drinking brought the gradient down.', ask: ['What happens?', 'The gradient fell.'] }));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].kind, 'claim');
  assert.ok(isClaim('Infection dilates vessels and raises portal pressure'));
  assert.ok(!isClaim('Why does infection raise the portal pressure?'));
  assert.ok(!isClaim('A 57-year-old man with a nodular liver'));
});

test('a plain statement slide with no question is not read, and a case or interact question puts the title in tier A', () => {
  assert.deepEqual(rowsFor(slide({ id: 't-plain', title: 'The wedge reads the sinusoids', line: 'The wedge reads the sinusoids.' })), []);
  assert.equal(rowsFor(slide({ id: 't-a', title: 'The wedge reads the sinusoids', line: 'The wedge reads the sinusoidal pressure.', interact: { prompt: 'p' } }))[0]?.tier, 'A');
  assert.equal(rowsFor(slide({ id: 't-b', title: 'The wedge reads the sinusoids', line: 'The wedge reads the sinusoidal pressure.', ask: ['What?', 'The sinusoids.'] }))[0]?.tier, 'B');
});

test('common field words weigh little: sharing only portal and pressure is not a spoiler', () => {
  const idf = idfOf(deckOf().flatMap((d) => d.slides.map((s) => slideFacts(s))).map((f) => ({ ...f, title: `${f.title} portal pressure`, line: `${f.line} portal pressure` })));
  assert.equal(scoreTitle('Portal pressure at the wedge', [['its teaching line', 'The portal pressure is measured by catheter.']], idf), null);
});

test('a summary slide is counted and not listed', () => {
  const d = checkDecks(deckOf(slide({ id: 't-s', kicker: 'Summary', title: 'A wider stent lowers the PSG', line: 'A wider stent lowers the PSG.', ask: ['Why?', 'A wider stent lowers the PSG.'] })));
  assert.equal(d.rows.filter((r) => r.id === 't-s').length, 0);
  assert.equal(d.counted.summary, 1);
});

test('a draft asking title is the slide\'s own short question, or nothing', () => {
  assert.equal(draftTitle(slideFacts(slide({ caseQ: 'Where is the resistance?' }))), 'Where is the resistance?');
  assert.equal(draftTitle(slideFacts(slide({ ask: ['A statement, not a question.', 'x'] }))), null);
  assert.equal(draftTitle(slideFacts(slide({ ask: ['A man has a BMI of 36. Is CSPH ruled in?', 'x'] }))), 'Is CSPH ruled in?', 'a case that ends on its question gives the question');
  assert.equal(draftTitle(slideFacts(slide({ ask: [`${'Very long question '.repeat(5)}?`, 'x'] }))), null);
});

test('it runs over every real talk, reads each slide once, and lists rows that carry what the report prints', async () => {
  const decks = [];
  for (const id of SOURCE_IDS) { const d = await loadSource(id); decks.push({ id, title: d.title, slides: d.slides }); }
  const { rows, counted } = checkDecks(decks);
  assert.equal(counted.slides, decks.reduce((a, d) => a + d.slides.length, 0));
  assert.equal(counted.asking + counted.plain + counted.summary, counted.slides);
  assert.equal(rows.length, counted.overlap + counted.claim);
  for (const r of rows) {
    assert.ok(r.deck && r.title && r.n >= 1 && ['A', 'B'].includes(r.tier) && ['strong', 'likely', 'weak'].includes(r.band), `${r.deck} #${r.n}`);
    assert.ok(r.kind === 'claim' || (r.matched && r.shared.length), `${r.deck} #${r.n} overlap names what it shares`);
  }
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].strength >= rows[i].strength, 'strongest first');
});
