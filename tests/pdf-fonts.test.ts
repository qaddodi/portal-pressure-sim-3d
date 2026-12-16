// The fonts of the notes' PDF (src/ui/deck/pdf-fonts.ts, public/fonts/pdf/ made by scripts/gen-pdf-fonts.py). A PDF cannot carry the app's variable woff2 faces, so it carries static instances of them.
// The rule these hold: every character any talk's printed notes set has a glyph in the PDF's fonts for the face it is set in (a missing one would print as a gap in the PDF), and every file the
// manifest names is there and whole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { chainOf, typeOf, substitute, DISPLAY_ADJUST, type FontData } from '../src/ui/deck/pdf-fonts.ts';
import { DISPLAY_FAMILY, DISPLAY_SIZE_ADJUST } from '../src/ui/type-faces.ts';
import { glue } from '../src/ui/deck/notes-type.ts';

const dir = 'public/fonts/pdf/';
const manifest = JSON.parse(readFileSync(`${dir}manifest.json`, 'utf8')) as Record<string, { family: string; wght: number; opsz: number | null; bytes: number; chars: number }>;
const data = (id: string): FontData => JSON.parse(readFileSync(`${dir}${id}.json`, 'utf8')) as FontData;

test('every font the manifest names has its file and its table, the file a TrueType font of the size the manifest says, the table agreeing with it', () => {
  assert.ok(Object.keys(manifest).length >= 15);
  for (const [id, m] of Object.entries(manifest)) {
    assert.ok(existsSync(`${dir}${id}.ttf`) && existsSync(`${dir}${id}.json`), `${id}: file and table`);
    const ttf = readFileSync(`${dir}${id}.ttf`);
    assert.equal(ttf.length, m.bytes, `${id}: the size`);
    assert.equal(ttf.readUInt32BE(0), 0x00010000, `${id}: a TrueType file`);
    const d = data(id);
    assert.equal(Object.keys(d.cmap).length, m.chars, id);
    assert.ok(d.upem > 0 && d.asc > 0 && d.desc > 0 && d.adv.length > 10, `${id}: its metrics`);
    for (const g of Object.values(d.cmap)) assert.ok(g < d.adv.length, `${id}: a glyph number inside the font`);
  }
});

test('a type is matched to a file of the right face, weight and optical size, and falls to the faces the page falls to', () => {
  const t = (f: string, v = '', ft = '') => typeOf(f, v, ft)!;
  assert.deepEqual(chainOf(t(`400 13.33px "${DISPLAY_FAMILY}", Georgia, serif`, "'opsz' 10")).map((l) => l.id), ['display-400-10', 'symbols-400-14', 'inter-400-14']);
  assert.deepEqual(chainOf(t(`600 42px "${DISPLAY_FAMILY}", Georgia, serif`, "'opsz' 72")).map((l) => l.id), ['display-600-72', 'symbols-600-14', 'inter-600-32']);
  assert.deepEqual(chainOf(t('600 9px Inter, system-ui, sans-serif')).map((l) => l.id), ['inter-600-14', 'symbols-600-14']);
  assert.equal(chainOf(t('500 12px "JetBrains Mono", monospace'))[0]!.id, 'mono-500');
  assert.deepEqual(chainOf(t('400 15px "STIX Two Math", "Cambria Math", Fraunces, Georgia, serif')).map((l) => l.id), ['math-400', 'inter-400-14', 'symbols-400-14'], 'an equation is set in the maths face, as the page sets it');
  assert.equal(chainOf(t('700 10px Inter'))[0]!.id, 'inter-700-14');
  assert.equal(chainOf(t('460 10px Inter'))[0]!.id, 'inter-500-14', 'the nearest weight');
  assert.equal(chainOf(t(`400 18px "${DISPLAY_FAMILY}", serif`))[0]!.id, 'display-400-24', 'with no optical size set, the size is it, as the browser does: the nearest of the sizes made');
  for (const l of chainOf(t(`400 13px ${DISPLAY_FAMILY}`))) assert.ok(manifest[l.id], `${l.id} is a font that is made`);
  assert.equal(DISPLAY_ADJUST, DISPLAY_SIZE_ADJUST, 'the display face is drawn at the size the app draws it');
  assert.deepEqual([...t('italic 600 9px Inter', '', 'tabular-nums "ss01" 1').features].sort(), ['ss01', 'tnum']);
  assert.equal(typeOf('not a font'), null);
  assert.deepEqual([substitute(0x22c5), substitute(0x1d463), substitute(0x1d434), substitute(0x41)], [{ cp: 0xb7, slant: false }, { cp: 0x76, slant: true }, { cp: 0x41, slant: true }, null]);
  assert.deepEqual([substitute(0x2011), substitute(0x2010)], [{ cp: 0x2d, slant: false }, { cp: 0x2d, slant: false }], 'the no-break hyphen the type pass sets is the hyphen glyph');
});

test('every character any talk\'s notes print has a glyph in the PDF\'s fonts: Inter for the labels and the display face for the words', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  const chars = new Set<string>();
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const html = handoutHTML(d, []).replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ')
      .replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_m, n: string) => String.fromCodePoint(parseInt(n, 16)))
      .replace(/&nbsp;/g, ' ').replace(/&(amp|lt|gt|quot|apos);/g, (_m, n: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[n]!);
    // (as the page sets them: its type pass adds no-break spaces and hyphens when the sheets are laid out (notes-type.ts glue), after this HTML is written)
    for (const ch of glue(html)) if (/\S/.test(ch)) chars.add(ch);
  }
  assert.ok(chars.size > 80, 'the notes were read');
  const lacking = new Map<string, string[]>();
  for (const face of [`400 10px "${DISPLAY_FAMILY}", Georgia, serif`, `600 10px "${DISPLAY_FAMILY}", Georgia, serif`, '400 9px Inter', '600 9px Inter']) {
    const chain = chainOf(typeOf(face)!).map((l) => data(l.id));
    const has = (c: number): boolean => chain.some((d) => d.cmap[String(c)] != null);
    for (const ch of chars) {
      const cp = ch.codePointAt(0)!, sub = substitute(cp);
      if (!has(cp) && !(sub && has(sub.cp))) lacking.set(ch, [...(lacking.get(ch) ?? []), face]);
    }
  }
  assert.deepEqual([...lacking].map(([c, f]) => `${c} U+${c.codePointAt(0)!.toString(16)} (${f.length} faces)`), [], 'a character with no glyph prints as a gap in the PDF: add its file to scripts/gen-pdf-fonts.py');
});

test('the maths face carries what an equation sets: Latin and Greek letters, the signs, the dot operator, the mathematical italic letters and the bar over a letter', () => {
  const d = data('math-400');
  for (const cp of [0x50, 0x69, 0x3c3, 0x3c0, 0x394, 0x2212, 0xd7, 0xb7, 0x22c5, 0x2011, 0x2010, 0x1d443, 0x1d450, 0x1d456, 0x1d70b, 0x1d70e, 0x1d463, 0x304, 0x2264, 0x2265, 0x2248, 0x2192]) {
    assert.ok(d.cmap[String(cp)] != null, `U+${cp.toString(16)} is in the maths face`);
  }
  assert.ok(manifest['math-400']!.bytes < 400_000, 'cut down: embedded once in every PDF that has an equation');
});
