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
import { DISPLAY_FAMILY, DISPLAY_GREEK_ADJUST, DISPLAY_SIZE_ADJUST } from '../src/ui/type-faces.ts';
import { chainOf, greekAdjust, typeOf } from '../src/ui/deck/pdf-fonts.ts';
import { facesOf, faceFor, woff2Chars } from './woff2-cmap.ts';
import { MATH_EQ_FILE, MATH_EQ_RANGE, MATH_REST_RANGE } from '../src/ui/deck/math-ranges.ts';
import { MI } from '../src/ui/charts/math-metrics.ts';
import type { EqPart } from '../src/decks/schema.ts';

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

test('the notes page writes the app\'s faces as fonts.css declares them: the same files, ranges and size-adjusts, for Inter and for the display face (its Greek included)', async () => {
  const html = handoutHTML((await loadBuiltin('varices'))!, [], BASE);
  const carried = (f: { family: string }): boolean => f.family === 'Inter' || f.family === DISPLAY_FAMILY || f.family === 'STIX Two Math';
  const notes = facesOf(html).filter(carried).map((f) => f.text).sort(), app = appFaces.filter(carried).map((f) => f.text).sort();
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

test('the display face\'s Greek is Inter\'s, drawn so it sits on the serif: lowercase at its own size-adjust (x-heights agree), capitals at the face\'s (cap heights agree), the same in the page, the notes and the PDF', () => {
  const greek = appFaces.filter((f) => f.family === DISPLAY_FAMILY && f.file.startsWith('inter-greek'));
  const lower = greek.filter((f) => f.adjust === `${Math.round(DISPLAY_GREEK_ADJUST * 100)}%`), caps = greek.filter((f) => f.adjust === `${Math.round(DISPLAY_SIZE_ADJUST * 100)}%`);
  assert.equal(lower.length + caps.length, greek.length, 'every Greek rule of the display face has one of the two sizes');
  assert.ok(lower.length >= 1 && caps.length === 1);
  const inCaps = (cp: number): boolean => caps[0]!.ranges!.some(([a, z]) => cp >= a && cp <= z), inLower = (cp: number): boolean => lower.some((f) => f.ranges!.some(([a, z]) => cp >= a && cp <= z));
  for (let cp = 0x370; cp <= 0x3ff; cp++) assert.ok(!(inCaps(cp) && inLower(cp)), `U+${cp.toString(16)} is in one Greek rule only`);
  for (const ch of 'ΔΣΩΓΘ') assert.ok(inCaps(ch.codePointAt(0)!), `${ch} is a capital`);
  for (const ch of 'αβγδμπσφω') assert.ok(inLower(ch.codePointAt(0)!), `${ch} is a lowercase letter`);
  // (the x-height and cap height ratios the two numbers come from, read from the real files)
  assert.ok(Math.abs((DISPLAY_SIZE_ADJUST * 0.482) / 0.546 - DISPLAY_GREEK_ADJUST) < 0.005, 'the lowercase size is the x-height ratio');
  // (the PDF's painter draws the same sizes)
  const chain = chainOf(typeOf(`400 10px "${DISPLAY_FAMILY}", Georgia, serif`)!);
  const inter = chain.find((l) => l.id.startsWith('inter'))!;
  assert.equal(greekAdjust(chain, inter, 0x3b1), DISPLAY_GREEK_ADJUST);
  assert.equal(greekAdjust(chain, inter, 0x394), DISPLAY_SIZE_ADJUST);
  assert.equal(greekAdjust(chain, inter, 0x41), inter.adj, 'a Latin letter keeps the link\'s');
  const labelChain = chainOf(typeOf('400 10px Inter')!);
  assert.equal(greekAdjust(labelChain, labelChain[0]!, 0x3b1), 1, 'Inter\'s own Greek in an Inter label is drawn at full size');
});

test('the maths face is two files: the part every talk\'s equations are set with (47 kB of 394), and the whole face for any other character, each declared with what it holds', async () => {
  const part = woff2Chars(`${DIR}${MATH_EQ_FILE}`), cps = (range: string): [number, number][] => range.split(', ').map((r) => { const [a, b] = r.slice(2).split('-'); return [parseInt(a!, 16), parseInt(b ?? a!, 16)]; });
  const covers = (range: string, cp: number): boolean => cps(range).some(([a, b]) => cp >= a && cp <= b);
  assert.deepEqual([...part].filter((cp) => !covers(MATH_EQ_RANGE, cp)), [], 'a character the part holds is named by its range');
  assert.equal(cps(MATH_EQ_RANGE).reduce((n, [a, b]) => n + b - a + 1, 0), part.size, 'the range names nothing the part lacks');
  const all = [...cps(MATH_EQ_RANGE), ...cps(MATH_REST_RANGE)].sort((a, b) => a[0] - b[0]);
  assert.ok(all[0]![0] === 0 && all.at(-1)![1] === 0x10ffff && all.every((r, i) => i === 0 || r[0] === all[i - 1]![1] + 1), 'the two ranges are each other\'s complement');
  assert.deepEqual(appFaces.filter((f) => f.family === 'STIX Two Math').map((f) => f.text.split('|')[2]!.trim()).sort(), [MATH_EQ_RANGE, MATH_REST_RANGE].sort(), 'fonts.css says the same');
  // every character of every talk's equations, a single letter also as the italic MathML draws it, and the fluid chart's own letters
  const italic = (ch: string): string => { const c = ch.codePointAt(0)!; return c >= 65 && c <= 90 ? String.fromCodePoint(0x1d434 + c - 65) : ch === 'h' ? '\u210e' : c >= 97 && c <= 122 ? String.fromCodePoint(0x1d44e + c - 97) : c >= 0x3b1 && c <= 0x3c9 ? String.fromCodePoint(0x1d6fc + c - 0x3b1) : ch; };
  const words = (parts: readonly EqPart[]): string[] => parts.flatMap((p) => [p.text ?? '', p.sub ?? '', ...words(p.num ?? []), ...words(p.den ?? []), ...(p.tag === 'mi' && [...(p.text ?? '')].length === 1 ? [italic(p.text)] : [])]);
  const used = new Set<string>(Object.values(MI).join(''));
  for (const d of [...builtinDecks(), ...lazyDecks()]) for (const s of (await loadBuiltin(d.id))!.slides) for (const t of words(s.eq ?? [])) for (const ch of t) used.add(ch);
  assert.ok(used.size > 20, 'the equations were read');
  assert.deepEqual([...used].filter((ch) => !part.has(ch.codePointAt(0)!) && !IGNORABLE.test(ch)).map((ch) => `${ch} U+${ch.codePointAt(0)!.toString(16)}`), [], 'add it to KEEP in scripts/gen-math-font.py, run it, and paste the ranges it prints');
});
