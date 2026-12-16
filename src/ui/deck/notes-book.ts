// The Complete Book (menu › Complete Book: Core 12 talks, All talks; owner, 16 Dec 2026: "it should print the notes of those chapters really well (like rendered notes)"): one PDF whose chapters
// are the talks' own printed notes, each made by the very steps Print notes makes that talk's notes by (figures/notes-page.ts runBook: the same figure walk, handout.ts handoutPage, notes-pdf.ts
// notesPdf), so a chapter is that talk's notes page for page. This file only says which talks a book holds and what it is called (pure: tests/notes-book.test.ts).
import { CORE_TALKS, SECTIONS } from '../menu/library.ts';

export type BookId = 'book' | 'book-core';

/** The talks of a book, in the menu's teaching order: the core path; or the core path, then each heading's talks, then any other talk there is. `all` is every talk there is (registry
 *  deckOrder); a talk not there is left out. */
export function bookTalks(id: BookId, all: readonly string[]): string[] {
  const order = id === 'book-core' ? [...CORE_TALKS] : [...CORE_TALKS, ...SECTIONS.flatMap((s) => s.ids), ...all];
  return [...new Set(order)].filter((t) => all.includes(t));
}

/** The book's title (the PDF's title and its file's name). */
export const bookTitle = (id: BookId, n: number): string => (id === 'book-core' ? `Portal hypertension: the ${n} core talks` : `Portal hypertension: all ${n} talks`);
