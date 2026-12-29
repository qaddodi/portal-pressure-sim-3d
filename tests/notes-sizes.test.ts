// The notes print on ONE paper: US Letter (owner, 16 Dec 2026: "notes should be standardized pdf letter size ONLY"). There used to be A4 (chosen from the reader's language) and a smaller
// 186 x 212 mm sheet for the iOS print dialog, and every rule had to hold on all three: a title that was one line on one and two on another, a standfirst boxed to one paper's width. This file holds
// the rules that follow from there being one sheet, in node: one paper, no other sheet offered, the cover set from the sheet's own measure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { TALKS } from './notes-model-dom.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { PAPER, MARGINS, sheetBox, pageCSS } from '../src/ui/deck/notes-pages.ts';
import * as pages from '../src/ui/deck/notes-pages.ts';
import { roomOf } from '../src/ui/deck/notes-wrap.ts';
import { FIT_ROOM_MM, TITLE_STEPS, titleMm, titleStep } from '../src/ui/deck/notes-title.ts';
import { CSS } from '../src/ui/deck/handout.ts';

const MEASURE = roomOf(sheetBox()).w;

test('the notes have one paper, US Letter, and offer no other: no A4, no print-dialog sheet, no choice from the reader\'s language', () => {
  assert.deepEqual({ ...PAPER }, { w: 215.9, h: 279.4 });
  assert.equal(pageCSS(), '@page { size: 215.9mm 279.4mm; margin: 0; }');
  assert.equal(sheetBox.length, 0, 'the sheet takes no paper to choose');
  for (const gone of ['PAPERS', 'DIALOG_SHEET', 'paperOf', 'printsInDialog']) assert.ok(!(gone in pages), `${gone} is gone`);
  assert.equal(MEASURE.toFixed(1), (PAPER.w - 2 * MARGINS[1]).toFixed(1), 'the measure is the page less its side margins');
  assert.doesNotMatch(CSS, /\.dialog\b/, 'no stylesheet rule for another sheet');
});

test('no source of the notes names another paper or sheet (A4, the iPhone print dialog, 186 x 212 mm)', () => {
  // (recursive: a folder of notes sources is read file by file, not opened as one)
  const named = readdirSync('src/ui/deck', { recursive: true, encoding: 'utf8' }).filter((f) => /^(notes-|handout|pdf-)/.test(f) && /\.\w+$/.test(f));
  const files = [...named.map((f) => `src/ui/deck/${f}`), 'src/ui/deck/figures/step-monitor.ts'];
  for (const f of files) {
    const text = readFileSync(f, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join('\n');
    assert.doesNotMatch(text, /DIALOG_SHEET|dialogPt|'a4'|printsInDialog|paperOf|186 ?x ?212/, `${f} names another sheet`);
  }
});

test('the opening\'s title size is one rule on the sheet: the largest step that fits one line in its measure, else the smallest (every talk)', async () => {
  for (const id of TALKS) {
    const title = (await loadBuiltin(id))?.title ?? '';
    const cls = titleStep(title, MEASURE), at = TITLE_STEPS.findIndex((s) => s.cls === cls);
    const w = (i: number): number => titleMm(title, TITLE_STEPS[i]!);
    if (at < TITLE_STEPS.length - 1) assert.ok(w(at) + FIT_ROOM_MM <= MEASURE, `${id}: step ${at} is ${w(at).toFixed(0)} mm in a measure of ${MEASURE.toFixed(0)}`);
    if (at > 0) assert.ok(w(at - 1) + FIT_ROOM_MM > MEASURE, `${id}: the larger step (${w(at - 1).toFixed(0)} mm) would fit`);
  }
});

/** Real widths of titles on one line, mm, measured in Chromium (15 Dec) at each step: the estimate's ground truth. */
const MEASURED: readonly [string, readonly number[]][] = [
  ['Portal vein thrombosis', [190.35, 146.09, 120.67]],
  ['Measuring HVPG and PPG', [227.56, 174.32, 143.77]],
  ['Inside the lobule: the site of each disease', [345.5, 265.41, 219.39]],
  ['Presinusoidal portal hypertension', [284.81, 218.6, 180.57]],
  ['Cirrhosis in pregnancy', [190.87, 146.48, 120.99]],
];

test('the title\'s width is worked out from its letters to within 3% of what Chromium sets, at every step, and a title is never put on a step the browser wrapped', () => {
  for (const [t, ws] of MEASURED) TITLE_STEPS.forEach((s, i) => {
    const e = titleMm(t, s);
    assert.ok(Math.abs(e / ws[i]! - 1) < 0.03, `"${t}" at ${s.pt} pt: ${e.toFixed(1)} mm, Chromium ${ws[i]} mm`);
  });
  assert.equal(titleStep('Portal vein thrombosis', MEASURE), ' long', '58 pt is 190 mm, past 186');
  assert.equal(titleStep('Cirrhosis in pregnancy', MEASURE), ' long');
  assert.equal(titleStep('Presinusoidal portal hypertension', MEASURE), ' longer', 'a long title takes the smallest step, 36 pt');
});

test('the stylesheet sets each step at the size the rule reads (one table, TITLE_STEPS)', () => {
  const [a, b, c] = TITLE_STEPS;
  assert.match(CSS, new RegExp(`\\.cover h1 \\{[^}]*font-size: ${a.pt}pt; line-height: 1.04; letter-spacing: ${a.track}em;`));
  assert.match(CSS, new RegExp(`\\.cover\\.long h1 \\{ font-size: ${b.pt}pt; letter-spacing: ${b.track}em;`));
  assert.match(CSS, new RegExp(`\\.cover\\.longer h1 \\{ font-size: ${c.pt}pt; letter-spacing: ${c.track}em;`));
});

test('the opening\'s standfirst and title use the whole measure of the sheet: no width of their own, no balancing (owner, 16 Dec: "extend the subheading", four times)', () => {
  assert.match(CSS, /\.full\.paged \.sum \{[^}]*max-width: none;/, 'the standfirst has no 150 mm cap, and the screen\'s 62ch rule does not reach it');
  assert.doesNotMatch(/\.full\.paged \.sum \{[^}]*\}/.exec(CSS)?.[0] ?? '', /max-width: \d|text-wrap: (balance|pretty)/, 'and it is neither balanced nor looked ahead');
  assert.match(CSS, /\.full\.paged \.cover \.cover-top h1 \{ text-wrap: wrap; \}/, 'the title fills its lines (the heads\' balance rule is for heads in a column)');
});

test('a key line runs the whole measure it stands in, as the standfirst does: no width of its own, no balancing (owner, 15 Dec: "why doesn\'t the subheading extend to this blank space")', () => {
  assert.match(CSS, /\.full\.paged \.line-say \{[^}]*max-width: none;/, 'no 150 mm measure of its own');
  assert.doesNotMatch(CSS, /\.line-say \{[^}]*max-width: \d/);
  assert.match(CSS, /\.full\.paged :is\(\.line-say, \.line-say p\) \{[^}]*text-wrap: wrap;/, 'each line takes every word that fits');
  // (the heads' balance rule lists every kind of head, the key line too (notes-type.ts HEADS, which also keeps its words together): the key line's own rule comes after it, at the same weight)
  const bare = CSS.replace(/\/\*[\s\S]*?\*\//g, ''), own = bare.indexOf('.full.paged :is(.line-say, .line-say p)');
  for (const m of bare.matchAll(/[^{}]*\{[^}]*text-wrap: (balance|pretty)[^}]*\}/g)) {
    if (/line-say/.test(m[0].split('{')[0]!)) assert.ok(m.index! < own, `a key line is never balanced: ${m[0].trim().slice(0, 120)}`);
  }
});
