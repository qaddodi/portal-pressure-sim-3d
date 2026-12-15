// Every character the printed notes set is drawn from one of the app's own faces, never from a system face (15 Dec 2026, notes lane "every font and glyph").
// A browser draws a code point from the first face of the family whose unicode-range names it; when that file has no glyph for it, it falls to the next family in the stack, and on a printed page
// that is Liberation Serif, Times, Georgia or whatever the device has: a serif hyphen in a sans label ("HRS-AKI"), a Greek letter in another weight and another height. Found in the printed PDFs:
// 132 U+2011 hyphens in 17 talks, and every α, β, σ and Δ of the reading text (the notes' @font-face list lacked the display face's Greek that fonts.css gives it).
// These read the real woff2 files (tests/woff2-cmap.ts), fonts.css and the @font-face rules the notes page writes, so a range that names a code point its file lacks, a face the notes forgot and
// a new character in a talk's words that no face carries each fail here, once, for every talk, not page by page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { glue } from '../src/ui/deck/notes-type.ts';
import { DISPLAY_FAMILY } from '../src/ui/type-faces.ts';
import { facesOf, faceFor, woff2Chars } from './woff2-cmap.ts';

const DIR = 'public/fonts/';
const css = readFileSync(`${DIR}fonts.css`, 'utf8');
const appFaces = facesOf(css);
const BASE = 'https://x.test/app/fonts/';
const IGNORABLE = /^\p{Default_Ignorable_Code_Point}$/u;

test('the woff2 reader finds the characters a file has: Inter carries its letters, the symbols file its arrows, STIX its maths', () => {
  const inter = woff2Chars(`${DIR}inter-latin.woff2`), symbols = woff2Chars(`${DIR}inter-symbols.woff2`), stix = woff2Chars(`${DIR}stix-two-math.woff2`);
  assert.ok(inter.has(0x41) && inter.has(0xe9) && !inter.has(0x3b1), 'Inter latin: letters yes, Greek no');
  assert.ok(symbols.has(0x2265) && symbols.has(0x2192) && !symbols.has(0x41), 'symbols: arrows and signs');
  assert.ok(stix.has(0x1d463) && stix.has(0x3c3) && stix.has(0x22c5) && stix.has(0x2011), 'STIX: maths italic, Greek, the dot operator');
});

test('both hyphens a run of capitals is held with (U+2010, U+2011) are the family\'s own glyph in Inter, the display face and the mono face', () => {
  for (const family of ['Inter', DISPLAY_FAMILY, 'JetBrains Mono']) {
    for (const cp of [0x2d, 0x2010, 0x2011]) assert.ok(faceFor(appFaces, family, cp, DIR), `${family}: U+${cp.toString(16)} has a glyph in the family's own file (a missing one is drawn in a system serif)`);
  }
});

test('the notes page writes the app\'s faces as fonts.css declares them: the same files, the same ranges, for Inter and for the display face (its Greek included)', async () => {
  const html = handoutHTML((await loadBuiltin('varices'))!, [], BASE);
  const notes = facesOf(html).filter((f) => f.family === 'Inter' || f.family === DISPLAY_FAMILY).map((f) => f.text).sort();
  const app = appFaces.filter((f) => f.family === 'Inter' || f.family === DISPLAY_FAMILY).map((f) => f.text).sort();
  assert.deepEqual(notes, app, 'a face fonts.css gives a family that the notes leave out is drawn from a system face on paper');
});

test('every character any talk\'s notes set resolves to one of the app\'s own files in Inter and in the display face; an equation\'s letters in STIX Two Math', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  assert.ok(ids.length >= 40);
  const unesc = (s: string): string => s.replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_m, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ').replace(/&(amp|lt|gt|quot|apos);/g, (_m, n: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[n]!);
  const prose = new Map<string, Set<string>>(), maths = new Map<string, Set<string>>();
  const note = (m: Map<string, Set<string>>, ch: string, id: string): void => { (m.get(ch) ?? m.set(ch, new Set()).get(ch)!).add(id); };
  let notesFaces: ReturnType<typeof facesOf> = [];
  for (const id of ids) {
    const html = handoutHTML((await loadBuiltin(id))!, [], BASE);
    if (!notesFaces.length) notesFaces = facesOf(html);
    const body = html.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<script[\s\S]*?<\/script>/g, ' ');
    const eqs = [...body.matchAll(/<p class="eq">([\s\S]*?)<\/p>/g)].map((m) => m[1]!);
    const rest = body.replace(/<p class="eq">[\s\S]*?<\/p>/g, ' ');
    // (as the page sets them: its type pass adds no-break spaces and hyphens when the sheets are laid out, after this HTML is written)
    for (const ch of glue(unesc(rest.replace(/<[^>]+>/g, ' ')))) if (/\S/.test(ch) && ch.codePointAt(0)! > 127) note(prose, ch, id);
    for (const ch of unesc(eqs.join(' ').replace(/<[^>]+>/g, ' '))) if (/\S/.test(ch) && ch.codePointAt(0)! > 127) note(maths, ch, id);
  }
  assert.ok(prose.size > 20, 'the notes were read');
  const lacking: string[] = [];
  for (const [ch, where] of prose) {
    const cp = ch.codePointAt(0)!;
    if (IGNORABLE.test(ch)) continue;
    for (const family of ['Inter', DISPLAY_FAMILY]) if (!faceFor(notesFaces, family, cp, DIR)) lacking.push(`${ch} U+${cp.toString(16)} in ${family} (${[...where].slice(0, 3).join(', ')})`);
  }
  const stix = woff2Chars(`${DIR}stix-two-math.woff2`);
  for (const [ch, where] of maths) if (!stix.has(ch.codePointAt(0)!) && !IGNORABLE.test(ch)) lacking.push(`${ch} U+${ch.codePointAt(0)!.toString(16)} in an equation (${[...where].slice(0, 3).join(', ')})`);
  assert.deepEqual(lacking, [], 'a character no app face carries is drawn from a system face on paper: add it to the symbols file (scripts/gen-pdf-fonts.py lists what the PDF carries) or write the character the faces have');
});
