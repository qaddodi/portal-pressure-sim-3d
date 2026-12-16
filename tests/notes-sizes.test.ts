// Every printed rule that depends on the size of the sheet is one rule for all of them (owner, 15 Dec 2026: "make every page match on both paper sizes"; the notes' sheets: Letter, A4, and the
// iPhone/iPad print dialog's 186 x 212 mm). A figure that was tuned for one paper and read off another's measure is a fault on the others: this file holds each such rule to every sheet in turn,
// over every talk, in node. (The browser's own measure of the same pages is the proof's: scripts/notes-proof.mjs.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TALKS, PAPERS as BOXES } from './notes-model-dom.ts';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { PAPERS, MARGINS, sheetBox } from '../src/ui/deck/notes-pages.ts';
import { roomOf } from '../src/ui/deck/notes-wrap.ts';
import { FIT_ROOM_MM, TITLE_STEPS, titleMm, titleStep } from '../src/ui/deck/notes-title.ts';
import { CSS } from '../src/ui/deck/handout.ts';

/** The three sheets, with the paper each prints on. */
const SHEETS = [
  { name: 'Letter', box: sheetBox('letter', false), dialog: false },
  { name: 'A4', box: sheetBox('a4', false), dialog: false },
  { name: 'the iPhone/iPad sheet', box: sheetBox('letter', true), dialog: true },
] as const;
const measureOf = (b: (typeof SHEETS)[number]['box']): number => roomOf(b).w;

/** Real widths of titles on one line, mm, measured in Chromium (15 Dec) at each step on a printed page: the estimate's ground truth. */
const MEASURED: readonly [string, readonly number[]][] = [
  ['Portal vein thrombosis', [190.35, 146.09, 120.67]],
  ['Measuring HVPG and PPG', [227.56, 174.32, 143.77]],
  ['Inside the lobule: the site of each disease', [345.5, 265.41, 219.39]],
  ['Presinusoidal portal hypertension', [284.81, 218.6, 180.57]],
  ['Cirrhosis in pregnancy', [190.87, 146.48, 120.99]],
];

test('the title\'s width is worked out from its letters to within 3% of what Chromium sets, at every step', () => {
  for (const [t, ws] of MEASURED) TITLE_STEPS.forEach((s, i) => {
    const e = titleMm(t, s, false);
    assert.ok(Math.abs(e / ws[i]! - 1) < 0.03, `"${t}" at ${s.pt} pt: ${e.toFixed(1)} mm, Chromium ${ws[i]} mm`);
  });
});

test('every talk\'s title is one rule on every sheet: the largest step that fits one line in the sheet\'s measure, else the smallest', () => {
  const titles = new Map<string, string>();
  const reads = async (): Promise<void> => {
    for (const d of [...builtinDecks(), ...lazyDecks()]) titles.set(d.id, (await loadBuiltin(d.id))?.title ?? '');
  };
  return reads().then(() => {
    assert.ok(titles.size >= TALKS.length * 0.9, 'every talk has a title');
    for (const [id, title] of titles) for (const sh of SHEETS) {
      const m = measureOf(sh.box), cls = titleStep(title, m, sh.dialog), at = TITLE_STEPS.findIndex((s) => s.cls === cls);
      const w = (i: number): number => titleMm(title, TITLE_STEPS[i]!, sh.dialog);
      if (at < TITLE_STEPS.length - 1) assert.ok(w(at) + FIT_ROOM_MM <= m, `${id} on ${sh.name}: step ${at} is ${w(at).toFixed(0)} mm in a measure of ${m.toFixed(0)}`);
      if (at > 0) assert.ok(w(at - 1) + FIT_ROOM_MM > m, `${id} on ${sh.name}: the larger step (${w(at - 1).toFixed(0)} mm) would fit the measure of ${m.toFixed(0)}`);
    }
  });
});

test('a title that fits one line at a step on Letter is never set larger than it fits on A4 or the iPhone sheet, in relation to the measure', () => {
  // (the measures are 185.9, 180 and 170 mm: a narrower sheet may take a smaller step, never a bigger one than the same share of its measure allows)
  const t = 'Portal vein thrombosis';
  assert.equal(titleStep(t, measureOf(SHEETS[0].box), false), ' long', 'Letter: 58 pt is 190 mm, past 186');
  assert.equal(titleStep(t, measureOf(SHEETS[1].box), false), ' long');
  assert.equal(titleStep(t, measureOf(SHEETS[2].box), true), '', 'the iPhone sheet\'s 40 pt step is 131 mm in 170');
  assert.equal(titleStep('Presinusoidal portal hypertension', measureOf(SHEETS[2].box), true), ' long', 'the iPhone sheet\'s 32 pt step is 159 mm in 170');
});

test('the stylesheet sets each step at the size the rule reads (one table, TITLE_STEPS)', () => {
  const [a, b, c] = TITLE_STEPS;
  assert.match(CSS, new RegExp(`\\.cover h1 \\{[^}]*font-size: ${a.pt}pt; line-height: 1.04; letter-spacing: ${a.track}em;`));
  assert.match(CSS, new RegExp(`\\.cover\\.long h1 \\{ font-size: ${b.pt}pt; letter-spacing: ${b.track}em;`));
  assert.match(CSS, new RegExp(`\\.cover\\.longer h1 \\{ font-size: ${c.pt}pt; letter-spacing: ${c.track}em;`));
  assert.match(CSS, new RegExp(`\\.dialog \\.cover h1 \\{[^}]*font-size: ${a.dialogPt}pt;`));
  assert.match(CSS, new RegExp(`\\.dialog \\.cover\\.long h1 \\{ font-size: ${b.dialogPt}pt;`));
  assert.match(CSS, new RegExp(`\\.dialog \\.cover\\.longer h1 \\{ font-size: ${c.dialogPt}pt;`));
});

test('the sheets\' boxes are the ones every rule reads: the measure is the page less its side margins on all three', () => {
  assert.equal(measureOf(SHEETS[0].box).toFixed(1), (PAPERS.letter.w - 2 * MARGINS[1]).toFixed(1));
  assert.equal(measureOf(SHEETS[1].box).toFixed(1), (PAPERS.a4.w - 2 * MARGINS[1]).toFixed(1));
  assert.equal(measureOf(SHEETS[2].box), 170);
  assert.equal(BOXES.iphone.w, 186);
});

test('a title the estimate puts a hair inside the measure is never one the browser wrapped (Chromium widths, 15 Dec)', () => {
  // (each is the width Chromium set on the iPhone sheet's steps, 40, 32 and 27 pt)
  const real: readonly [string, readonly number[]][] = [
    ['Children with portal vein thrombosis', [211.8, 171.45, 146.07]],
    ['Budd–Chiari syndrome, step by step', [212.33, 171.76, 146.25]],
  ];
  for (const [t, ws] of real) {
    const at = TITLE_STEPS.findIndex((s) => s.cls === titleStep(t, 170, true));
    assert.ok(ws[at]! <= 170, `${t}: the step chosen (${TITLE_STEPS[at]!.dialogPt} pt) is ${ws[at]} mm in 170`);
  }
});

test('the opening\'s standfirst and title use the whole measure of every sheet: no width of their own, no balancing (owner, 16 Dec: "extend the subheading", four times)', () => {
  assert.match(CSS, /\.full\.paged \.sum \{[^}]*max-width: none;/, 'the standfirst has no 150 mm cap, and the screen\'s 62ch rule does not reach it');
  assert.doesNotMatch(/\.full\.paged \.sum \{[^}]*\}/.exec(CSS)?.[0] ?? '', /max-width: \d|text-wrap: (balance|pretty)/, 'and it is neither balanced nor looked ahead');
  assert.match(CSS, /\.full\.paged \.cover \.cover-top h1 \{ text-wrap: wrap; \}/, 'the title fills its lines (the heads\' balance rule is for heads in a column)');
});
