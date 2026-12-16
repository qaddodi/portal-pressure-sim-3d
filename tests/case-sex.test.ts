// Every case records its sex (H5 item 18, design lead's ruling 14 Dec 2026), on the slide that opens it, and the record agrees with the case's own words: a man is "he",
// a woman "she". The printed hemoglobin reference follows it: >=13 g/dL for a man, >=12 for a woman, both named where the case has none (facts hb.normal.man and
// hb.normal.woman, WHO 2024), and every slide of the talks that prints a hemoglobin has a case with a recorded sex.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { sexAt } from '../src/decks/case-sex.ts';
import { CASE_SEX } from '../src/decks/overlay/case-sex.ts';
import { labsHTML } from '../src/ui/deck/notes-labs.ts';
import { marksAsText } from '../src/ui/deck/notes-arrows.ts';
import type { Slide } from '../src/decks/schema.ts';

const MAN = /\b(man|men|boy|he|his|him|himself|male)\b/i, WOMAN = /\b(woman|women|girl|she|her|hers|herself|female)\b/i;
const saidOf = (t: string): 'man' | 'woman' | null => (MAN.test(t) ? (WOMAN.test(t) ? null : 'man') : WOMAN.test(t) ? 'woman' : null);

test('every case records its sex on the slide that opens it, as its words say, and every slide that prints a hemoglobin knows it', async () => {
  const bad: string[] = [], laid = new Set<string>();
  for (const id of deckOrder()) {
    const d = await loadBuiltin(id);
    for (const s of d?.slides ?? []) {
      const words = s.vignette ?? (s.sex ? `${s.title} ${s.line}` : '');
      if (s.vignette && !s.sex) bad.push(`${id}/${s.id}: a case with no sex recorded (add it to src/decks/overlay/case-sex.ts)`);
      if (s.sex) { laid.add(`${id}/${s.id}`); const said = saidOf(words); if (said && said !== s.sex) bad.push(`${id}/${s.id}: recorded ${s.sex}, the words say ${said}`); }
      const keys = [...(s.tiles?.keys ?? [])];
      if ((keys.includes('hb') || keys.includes('hbTo')) && !sexAt(d!.slides, s)) bad.push(`${id}/${s.id}: prints a hemoglobin, and no case before it records a sex`);
    }
  }
  assert.deepEqual(bad, []);
  assert.deepEqual(Object.keys(CASE_SEX).filter((k) => !laid.has(k)), [], 'every entry lands on its slide');
  assert.ok(laid.size > 50, `the walk is not vacuous (${laid.size} cases)`);
});

test('a slide belongs to the case the nearest recorded slide opened', () => {
  const slides = [{ id: 'a' }, { id: 'b', sex: 'woman' }, { id: 'c' }, { id: 'd', sex: 'man' }] as Slide[];
  assert.equal(sexAt(slides, slides[0]!), null, 'before any case: no sex');
  assert.equal(sexAt(slides, slides[2]!), 'woman');
  assert.equal(sexAt(slides, slides[3]!), 'man');
});

test('the printed hemoglobin reference follows the case: 13 for a man, 12 for a woman, both named where it is unknown', () => {
  const slide = { id: 's', tiles: { keys: ['hb'] } } as unknown as Slide;
  const flat = (h: string) => marksAsText(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(flat(labsHTML(slide, { hb: 14 }, new Set(), '', 'man')), /≥13/);
  assert.match(flat(labsHTML(slide, { hb: 14 }, new Set(), '', 'woman')), /≥12/);
  assert.match(flat(labsHTML(slide, { hb: 14 })), /≥12 \(women\) ≥13 \(men\)/);
  const man = flat(labsHTML(slide, { hb: 12.5 }, new Set(), '', 'man')), woman = flat(labsHTML(slide, { hb: 12.5 }, new Set(), '', 'woman'));
  assert.match(man, /↓ Low/, 'a man at 12.5 g/dL is anemic');
  assert.doesNotMatch(woman, /↓/, 'a woman at 12.5 g/dL is not');
});
