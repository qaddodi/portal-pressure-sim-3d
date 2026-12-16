// The Complete Book (menu › Complete Book; owner, 16 Dec 2026: "it should print the notes of those chapters really well (like rendered notes)"): each chapter is that talk's own printed notes,
// made by the same steps a talk's Print notes makes them by (notes-pdf.ts makePartsPdf: handout.ts handoutPage, then notesPdf), never by a second, plainer writer (b86a4db's book printed only
// each talk's cover and contents). The pages themselves are checked in a browser (scripts/notes-book-proof.mjs); here, what each chapter is made from.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { CORE_TALKS, SECTIONS } from '../src/ui/menu/library.ts';
import { bookTalks, bookTitle } from '../src/ui/deck/notes-book.ts';
import { makeNotesPdf, makePartsPdf, type PartsMake } from '../src/ui/deck/notes-pdf.ts';
import type { Deck } from '../src/decks/schema.ts';

/** A stand-in for the page writer and the PDF maker that records what each PDF was made from: the notes page of each chapter, in order. */
function recorder() {
  const made: string[][] = [];
  const make: PartsMake = {
    // (the page a talk's notes are written as, keyed by everything handoutPage is given: the talk and every figure drawn for it)
    page: async (deck, figures) => { const d = await deck; if (!d) throw new Error('no talk'); return `${d.id}|${[...(figures ?? new Map()).entries()].map(([k, v]) => `${k}=${v}`).join(';')}`; },
    pdf: async (html) => { const list = typeof html === 'string' ? [html] : [...html]; made.push(list); return new TextEncoder().encode(list.join('\n')); },
    lay: async () => {},
  };
  return { made, make };
}
const win = { document: {}, location: { href: 'http://localhost/preview/' } } as unknown as Window;
const progress = (): void => {};

test('the core book is the menu\'s core path; the whole book holds every talk once, the core path first, then each heading\'s talks in the menu\'s order', () => {
  const all = deckOrder();
  assert.deepEqual(bookTalks('book-core', all), CORE_TALKS.filter((t) => all.includes(t)));
  const book = bookTalks('book', all);
  assert.equal(book.length, new Set(book).size, 'no talk twice');
  assert.deepEqual([...book].sort(), [...all].sort(), 'every talk, and only talks there are');
  assert.deepEqual(book.slice(0, CORE_TALKS.length), [...CORE_TALKS]);
  const headed = SECTIONS.flatMap((s) => s.ids).filter((t) => all.includes(t) && !CORE_TALKS.includes(t));
  assert.deepEqual(book.slice(CORE_TALKS.length, CORE_TALKS.length + headed.length), headed);
  assert.match(bookTitle('book-core', 12), /12 core talks/);
});

test('every chapter of a book is made from exactly the page its talk\'s own Print notes is made from, in the book\'s order, with that talk\'s own figures', async () => {
  const decks = (await Promise.all(['circulation', 'sites', 'hvpg'].map((t) => loadBuiltin(t)))).filter((d): d is Deck => !!d);
  assert.equal(decks.length, 3);
  const figs = decks.map((d, i) => new Map([[`${d.id}-fig-1`, `<svg>${i}</svg>`], [`${d.id}-fig-2`, `<svg>${i}b</svg>`]]));
  // (each talk printed alone)
  const one = recorder();
  for (let i = 0; i < decks.length; i++) assert.ok(await makeNotesPdf(decks[i]!, win, figs[i], { progress }, one.make));
  // (the book of those talks)
  const book = recorder();
  const made = await makePartsPdf(decks.map((deck, i) => ({ deck, figures: figs[i] })), win, { progress, talk: 'book-core', title: bookTitle('book-core', 3) }, book.make);
  assert.ok(made);
  assert.equal(book.made.length, 1, 'one PDF');
  assert.deepEqual(book.made[0], one.made.map((m) => { assert.equal(m.length, 1); return m[0]!; }), 'chapter i is talk i\'s own notes page');
});

test('a chapter whose notes cannot be made is left out and named; a talk alone still fails with its reason', async () => {
  const d = (await loadBuiltin('hvpg'))!;
  const broken: PartsMake = { ...recorder().make, page: async (deck) => { const x = await deck; if (x?.id === 'sites') throw new Error('numbers'); return `${x?.id}`; } };
  const sites = (await loadBuiltin('sites'))!;
  const lacking: string[] = [];
  const made = await makePartsPdf([{ deck: d, figures: undefined }, { deck: sites, figures: undefined }], win, { progress, talk: 'book', title: 't', lacking: (x) => lacking.push(x?.id ?? '') }, broken);
  assert.ok(made);
  assert.equal(new TextDecoder().decode(made.bytes), 'hvpg');
  assert.deepEqual(lacking, ['sites']);
  await assert.rejects(makeNotesPdf(sites, win, undefined, { progress }, broken), /numbers/);
});
