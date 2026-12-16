// Every character the app can put in a figure's label or a talk's notes is printable (16 Dec 2026: the NCPH talk's slider figures were labelled ⅓ and ⅔, which no face of the app has a glyph for;
// makePartsPdf threw "N letters have no glyph", so that talk's Print notes made no PDF and neither did the Complete Book). The rule, once for every source and not per page or talk:
//   * every character written in the app's source (comments left out) that is not ASCII has a glyph in the PDF's fonts for the faces the notes set text in (Inter and the display face, each followed by
//     the faces the page falls to), or is one the PDF substitutes (pdf-fonts.ts substitute), or is never a glyph of its own (a joiner, a combining mark, a variation selector);
//   * except where a source is not printed: the folders that draw only on screen or in the 3D scene, and a few named lines, each with its reason. The list only shrinks: an entry that no longer
//     meets a character it names fails, so it is taken out.
// A slider figure's words (the value of each figure along a slider) are also read for every talk, so a fraction written another way is caught as well.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { chainOf, substitute, typeOf, type FontData } from '../src/ui/deck/pdf-fonts.ts';
import { DISPLAY_FAMILY } from '../src/ui/type-faces.ts';
import { figureStops, valueWords, sliderOf } from '../src/ui/deck/figures/slider-stops.ts';
import { fraction, FRACTION_SLASH } from '../src/ui/text/fraction.ts';

const dir = 'public/fonts/pdf/';
const data = new Map<string, FontData>();
const face = (id: string): FontData => data.get(id) ?? data.set(id, JSON.parse(readFileSync(`${dir}${id}.json`, 'utf8')) as FontData).get(id)!;
const FACES = [`400 10px "${DISPLAY_FAMILY}", Georgia, serif`, `600 10px "${DISPLAY_FAMILY}", Georgia, serif`, '400 9px Inter', '600 9px Inter'];
const chains = FACES.map((f) => chainOf(typeOf(f)!).map((l) => face(l.id)));
/** Can the PDF set this character in every face the notes use (a character the PDF substitutes counts)? */
export const printable = (cp: number): boolean => chains.every((chain) => {
  const has = (c: number): boolean => chain.some((d) => d.cmap[String(c)] != null);
  const sub = substitute(cp);
  return has(cp) || (!!sub && has(sub.cp));
});
/** Never a glyph of its own: joiners, format characters, combining marks, variation selectors, noncharacters. */
const SILENT = /^[\p{Default_Ignorable_Code_Point}\p{M}\p{Cf}\p{Cn}]$/u;

/** The source with its comments taken out (strings, template text and JSX text stay). */
function code(src: string): string {
  let out = '', i = 0, q: string | null = null;
  while (i < src.length) {
    const c = src[i]!, d = src[i + 1];
    if (q) { out += c; if (c === '\\') { out += src[i + 1] ?? ''; i += 2; continue; } if (c === q || (c === '\n' && q !== '`')) q = null; i++; continue; }
    if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
    if (c === '\'' || c === '"' || c === '`') q = c;
    out += c; i++;
  }
  return out;
}
const sources = (d: string, out: string[] = []): string[] => {
  for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) sources(p, out); else if (/\.tsx?$/.test(f)) out.push(p.replace(/\\/g, '/')); }
  return out;
};

/** Sources the PDF never prints, by folder or file, and why. */
const NOT_PRINTED: [string, string][] = [
  ['src/engine/', 'the engine copy: model code and its own comments, no words a page prints'],
  ['src/debug/', 'the debug and audit tooling'],
  ['src/ui/debug/', 'the debug and audit tooling'],
  ['src/ui/capture/', 'the capture tool'],
  ['src/scene/', 'the 3D scene draws its labels in WebGL; the notes carry the figure as a picture of it'],
  ['src/ui/charts/metrics.generated.ts', 'a table of letter widths, not words'],
];
/** Characters in sources that print nowhere, by file: [file, characters, why]. */
const KNOWN: [string, string, string][] = [
  ['src/ui/shell/talk.ts', 'ἀ', 'a sample string that loads the fonts\' Greek files before the page is shown'],
  ['src/ui/strings.generated.ts', '⇄', 'the menu\'s Anatomy ⇄ circuit toggle, a screen control'],
  ['src/ui/trials/trials-model.ts', '✕', 'the Tests pane\'s own mark; the notes\' trial tables are written by notes-trials.ts'],
];

test('every character the app\'s source can print has a glyph in the PDF\'s fonts', () => {
  const found = new Map<string, Set<string>>(), used = new Set<string>();
  for (const file of sources('src')) {
    if (NOT_PRINTED.some(([p]) => file.startsWith(p))) continue;
    const known = KNOWN.filter(([f]) => f === file);
    for (const ch of code(readFileSync(file, 'utf8'))) {
      const cp = ch.codePointAt(0)!;
      if (cp < 128 || SILENT.test(ch) || printable(cp)) continue;
      const k = known.find(([, chars]) => chars.includes(ch));
      if (k) { used.add(`${k[0]} ${ch}`); continue; }
      (found.get(ch) ?? found.set(ch, new Set()).get(ch)!).add(file);
    }
  }
  assert.deepEqual([...found].map(([ch, files]) => `${ch} U+${ch.codePointAt(0)!.toString(16)} in ${[...files].slice(0, 3).join(', ')}`), [],
    'a character the PDF\'s fonts lack makes a page with a gap, and past a few makes no PDF: write the character the faces have (text/fraction.ts for a fraction), or add its face to scripts/gen-pdf-fonts.py');
  for (const [file, chars] of KNOWN) for (const ch of chars) assert.ok(used.has(`${file} ${ch}`), `${file} no longer has ${ch}: take it out of KNOWN`);
});

test('the slider figures of every talk are labelled in characters the PDF carries, and a fraction is written numerator, fraction slash, denominator', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  let labels = 0;
  const lacking: string[] = [];
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    for (const s of d.slides) {
      const w = sliderOf(s);
      if (!w) continue;
      for (const x of figureStops(w)) {
        const words = valueWords(w, x);
        labels++;
        for (const ch of words) if (!printable(ch.codePointAt(0)!) && !SILENT.test(ch)) lacking.push(`${id}/${s.id}: "${words}" has ${ch} U+${ch.codePointAt(0)!.toString(16)}`);
      }
    }
  }
  assert.ok(labels > 20, 'the slider figures were read');
  assert.deepEqual(lacking, []);
  assert.equal(fraction(1, 3), `1${FRACTION_SLASH}3`);
  const third = { min: 0, max: 3, step: 1, ends: ['None', 'All'] as [string, string] }, two = { min: 0, max: 3, step: 1, ends: ['None', 'All'] as [string, string] };
  assert.deepEqual([valueWords(third, 1), valueWords(two, 2)], [fraction(1, 3), fraction(2, 3)]);
});

test('the printable rule is real: the one-character thirds are not, the fraction slash and the quarters are', () => {
  assert.ok(!printable(0x2153) && !printable(0x2154), '⅓ and ⅔ have no glyph in the PDF\'s fonts');
  assert.ok(printable(0x2044) && printable(0xbc) && printable(0xbd) && printable(0xbe));
  assert.ok(printable(0x22c5) && printable(0x1d463), 'the dot operator and the maths italic v are substituted');
});
