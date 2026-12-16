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
import { readFileSync } from 'node:fs';
import { eachChapter, leftOutPage, reasonOf, wrapLines } from '../src/ui/deck/notes-left-out.ts';
import { PdfFile } from '../src/ui/deck/pdf-file.ts';
import { PdfFonts, type FontData, type FontFiles } from '../src/ui/deck/pdf-fonts.ts';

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

test('a chapter whose pages cannot be drawn is left out, named on the book\'s last page and heard by `lacking`; the rest of the book is made; a talk alone and a book with nothing in it still fail', async () => {
  const d = (await loadBuiltin('hvpg'))!, sites = (await loadBuiltin('sites'))!, tips = (await loadBuiltin('circulation'))!;
  // (a PDF maker that, as notesPdf does, hands a chapter it cannot draw to `skipped` and writes the rest)
  const skipping = (bad: ReadonlySet<number>): PartsMake => ({
    ...recorder().make,
    pdf: async (html, _t, env) => {
      const list = typeof html === 'string' ? [html] : [...html], names: string[] = [];
      const left = await eachChapter(list.length, async (c) => { if (bad.has(c)) throw new Error(`7 of 900 letters have no glyph (${c})`); }, { isolate: !!env.skipped, undo: () => {} });
      for (const { chapter, error } of left) names.push(`${env.skipped!(chapter, error)}: ${reasonOf(error)}`);
      return new TextEncoder().encode(`${list.filter((_h, i) => !bad.has(i)).join(',')}#${names.join(';')}`);
    },
  });
  const lacking: string[] = [];
  const parts = [d, sites, tips].map((deck) => ({ deck, figures: undefined }));
  const made = await makePartsPdf(parts, win, { progress, talk: 'book', title: 't', lacking: (x) => lacking.push(x?.id ?? '') }, skipping(new Set([1])));
  assert.ok(made, 'the book is made');
  assert.equal(new TextDecoder().decode(made.bytes), `hvpg|,circulation|#${sites.title}: 7 of 900 letters have no glyph (1)`);
  assert.deepEqual(lacking, ['sites']);
  // (without `lacking`, a chapter that fails fails the book, as before)
  assert.equal(await makePartsPdf(parts, win, { progress, talk: 'book', title: 't' }, skipping(new Set([1]))), null);
  // (every chapter failing is a book with nothing in it: no PDF)
  assert.equal(await makePartsPdf(parts, win, { progress, talk: 'book', title: 't', lacking: () => {} }, skipping(new Set([0, 1, 2]))), null);
});

test('eachChapter: an isolated failure is undone and kept, the others run in order, and with nothing isolated the first failure ends it', async () => {
  const ran: number[] = [], undone: number[] = [];
  const left = await eachChapter(4, async (c) => { ran.push(c); if (c === 1 || c === 3) throw new Error(`bad ${c}`); }, { isolate: true, undo: (c) => { undone.push(c); } });
  assert.deepEqual([ran, undone, left.map((l) => l.chapter), left.map((l) => reasonOf(l.error))], [[0, 1, 2, 3], [1, 3], [1, 3], ['bad 1', 'bad 3']]);
  const ran2: number[] = [];
  await assert.rejects(eachChapter(3, async (c) => { ran2.push(c); if (c === 1) throw new Error('first'); }, { isolate: false, undo: () => {} }), /first/);
  assert.deepEqual(ran2, [0, 1]);
  await assert.rejects(eachChapter(2, async () => { throw new Error('all'); }, { isolate: true, undo: () => {} }), /all/);
});

test('the page that names what a book left out is drawn in the PDF\'s own fonts, every letter with a glyph, long reasons wrapped inside the margins', async () => {
  const dir = 'public/fonts/pdf/';
  const files: FontFiles = { data: async (id) => JSON.parse(readFileSync(`${dir}${id}.json`, 'utf8')) as FontData, file: async (id) => new Uint8Array(readFileSync(`${dir}${id}.ttf`)) };
  const fonts = new PdfFonts(files, new PdfFile());
  const why = 'page 4 (chapter 2): 12 of 3400 letters have no glyph in the PDF\'s fonts (1⁄3) and this reason runs on well past the end of a single line so that it has to be wrapped';
  const g = await leftOutPage(fonts, [{ label: 'Non-cirrhotic portal hypertension', why }, { label: 'Outflow', why: 'a figure could not be drawn' }], () => null);
  assert.equal(g.lost, 0, 'no letter of the page lacks a glyph');
  assert.ok(g.letters > why.length, 'the words were set');
  assert.equal(g.warnings.size, 0);
  assert.match(g.content(), /BT[\s\S]*ET/);
  const wide = (s: string): number => s.length * 8, lines = wrapLines(why, 400, wide);
  assert.ok(lines.length > 1 && lines.every((l) => wide(l) <= 400), 'wrapped inside the width');
  assert.equal(lines.join(' '), why, 'nothing lost in the wrapping');
});
