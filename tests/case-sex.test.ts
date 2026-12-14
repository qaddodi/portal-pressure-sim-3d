// Every case records its sex (H5 item 18, design lead's ruling 14 Dec 2026), and the record agrees with the case's own words: a man is "he", a woman "she".
// The printed hemoglobin reference follows it: ≥13 g/dL for a man, ≥12 for a woman, both named where the case has none (facts hb.normal.man, hb.normal.woman; WHO 2024).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { CASE_SEX, sexAt } from '../src/decks/case-sex.ts';
import { labsHTML } from '../src/ui/deck/notes-labs.ts';
import type { Slide } from '../src/decks/schema.ts';

const MAN = /\b(man|men|boy|he|his|him|himself|male)\b/i, WOMAN = /\b(woman|women|girl|she|her|hers|herself|female)\b/i;

test('every case opened by a vignette records its sex, and the record agrees with the pronouns of its words', async () => {
  const seen = new Set<string>(), bad: string[] = [];
  for (const id of deckOrder()) {
    const d = await loadBuiltin(id);
    for (const s of d?.slides ?? []) {
      if (!s.vignette) continue;
      const key = `${id}/${s.id}`, said = MAN.test(s.vignette) ? (WOMAN.test(s.vignette) ? null : 'man') : WOMAN.test(s.vignette) ? 'woman' : null;
      seen.add(key);
      if (!CASE_SEX[key]) bad.push(`${key}: no sex recorded (add it to src/decks/case-sex.ts)`);
      else if (said && CASE_SEX[key] !== said) bad.push(`${key}: recorded ${CASE_SEX[key]}, the words say ${said}`);
    }
  }
  assert.deepEqual(bad, []);
  assert.deepEqual(Object.keys(CASE_SEX).filter((k) => !seen.has(k)), [], 'an entry whose case is gone');
  assert.ok(seen.size > 50, `the walk is not vacuous (${seen.size} cases)`);
});

test('a slide belongs to the case its nearest vignette opened', () => {
  const slides = [{ id: 'a' }, { id: 'b', vignette: 'A man' }, { id: 'c' }] as Slide[];
  const known = Object.keys(CASE_SEX)[0]!, [deck, first] = known.split('/') as [string, string];
  assert.equal(sexAt('nodeck', slides, slides[0]!), null, 'before any case: no sex');
  assert.equal(sexAt('nodeck', slides, slides[2]!), null, 'a case the table does not know: no sex');
  assert.equal(sexAt(deck, [{ id: first, vignette: 'x' }, { id: 'later' }] as Slide[], { id: 'later' }), CASE_SEX[known]);
});

test('the printed hemoglobin reference follows the case: 13 for a man, 12 for a woman, both named where it is unknown', () => {
  const slide = { id: 's', tiles: { keys: ['hb'] } } as unknown as Slide;
  const flat = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(flat(labsHTML(slide, { hb: 14 }, new Set(), '', 'man')), /≥13/);
  assert.match(flat(labsHTML(slide, { hb: 14 }, new Set(), '', 'woman')), /≥12/);
  assert.match(flat(labsHTML(slide, { hb: 14 })), /≥12 \(women\) ≥13 \(men\)/);
  const man = flat(labsHTML(slide, { hb: 12.5 }, new Set(), '', 'man')), woman = flat(labsHTML(slide, { hb: 12.5 }, new Set(), '', 'woman'));
  assert.match(man, /↓ Low/, 'a man at 12.5 g/dL is anemic');
  assert.doesNotMatch(woman, /↓/, 'a woman at 12.5 g/dL is not');
});
