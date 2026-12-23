// The printed notes as a journal page (one paper: Letter, tests/notes-journal-letter.test.ts)
// (design lead's rulings, 15 Dec 2026, "Page"; routing faults L1 to L8): every talk laid by the app's own page maker on Letter, in the model of tests/notes-model-dom.ts (each box as tall as its words at its width, figures and charts as stand-ins of their real shapes), and each rule judged on
// every page (tests/notes-journal-rules.ts). The numbers are the model's, never a printed page's: the real pages are measured with a browser, which a test does not run.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { TALKS, type PaperName } from './notes-model-dom.ts';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { budgetTable } from './budgets.ts';
import { RULES, meanBlank } from './notes-journal-rules.ts';
import { goldenFile } from './notes-golden-plan.ts';
import { pooled } from './helpers/pool.ts';
import type { Judged, Job } from './notes-journal-worker.ts';

/** The column feet still left blank over a waiting figure, per paper (16 Dec: Letter 10 before the run-ahead fix, 8 after). */
const WORDS_PAST_FIGURE_MAX = budgetTable(import.meta.url, 'WORDS_PAST_FIGURE_MAX');

/** Every journal rule over every talk laid on one paper. */
export function journalSuite(paper: PaperName): void {
const laid: Judged[] = [];
// (the talks are laid on every core at once: one after another they took over 10 minutes)
before(async () => {
  laid.push(...await pooled<Job, Judged>(new URL('./notes-journal-worker.ts', import.meta.url), TALKS.map((id) => ({ id, paper }))));
}, { timeout: 1_800_000 });

/** The faults one rule finds over every talk and both papers. */
const faults = (rule: keyof typeof RULES): string[] => laid.flatMap((t) => t.faults[rule]);
const judge = (rule: keyof typeof RULES): void => {
  const f = faults(rule);
  assert.deepEqual(f.slice(0, 40), [], `${f.length} faults`);
};

test(`every talk is laid on ${paper}`, () => {
  assert.equal(laid.length, TALKS.length);
  for (const t of laid) assert.ok(t.sheets > 0, `${t.id} ${t.paper}`);
});

test('L1: a figure and its caption are one unit, never split and never cut off at a column\'s, a page\'s or a plate\'s foot', () => judge('figureWhole'));
test('L2: one fixed gap after every caption', () => judge('captionGap'));
test('L3: a Sources line keeps with the line before it', () => judge('sourcesKept'));
test('L4: a question keeps with its answer; the review\'s lists never interleave', () => judge('questionsKept'));
test('L5: a case\'s hairlines never enter a figure\'s box', () => judge('caseClear'));
test('L6: no last-page stub: the last page holds half its page or more', () => judge('noStub'));
test('L7: one drop cap a talk, on its first paragraph, on the opening page', () => judge('oneInitial'));
test('L8: a table at its measure, flush left', () => judge('tableMeasure'));
test('L9: every figure and chart the notes carry is printed on a sheet', () => judge('figuresKept'));
test('L11: every paragraph is printed whole', () => judge('wordsKept'));
test('L12: a block\'s words print after its heading', () => judge('headingFirst'));
test('L10: the opening figure keeps its size: it is not set smaller to make room for the objectives under it', () => judge('openingKept'));
if (paper === 'letter') {
  test('every talk is laid as its golden plan says (tests/fixtures/notes-golden: a change to a page shows in the diff of its plan; record with node scripts/notes-golden.mjs <talk>)', () => {
    const f = laid.flatMap((t) => {
      const file = goldenFile(t.id);
      if (!existsSync(file)) return [`${t.id}: no golden plan (node scripts/notes-golden.mjs ${t.id})`];
      const want = readFileSync(file, 'utf8').split('\n'), got = t.plan.split('\n');
      const at = got.findIndex((l, i) => l !== want[i]);
      return at < 0 && want.length === got.length ? [] : [`${t.id}: line ${Math.max(0, at) + 1} was "${want[Math.max(0, at)]}", is "${got[Math.max(0, at)]}" (node scripts/notes-golden.mjs ${t.id})`];
    });
    const stray = readdirSync(new URL('./fixtures/notes-golden/', import.meta.url)).filter((n) => n.endsWith('.txt') && !TALKS.includes(n.slice(0, -4)));
    assert.deepEqual([...f, ...stray.map((n) => `${n}: a golden plan for a talk that is gone`)], []);
  });
  test('the model reads no baked file, so a plan is the same on a machine that has public/baked', () => assert.equal(process.env.PPS_NO_BAKED, '1'));
}
test('the mean page stays under its goal of blank paper (model numbers: a ratchet, the goal only goes down)', () => {
  const f = meanBlank(laid, paper);
  assert.deepEqual(f, [], `${f.length} faults`);
});
test('text never waits for a figure: no heading ends a column over room for its words while they go on in a later column', { todo: 'not yet met on every talk' }, () => judge('headWords'));
test('text never waits for a figure past a block\'s end: no column foot blank over a waiting figure while the next block\'s words follow it (model numbers: a ratchet, it only goes down)', () => {
  const f = faults('wordsPastFigure');
  assert.ok(f.length <= WORDS_PAST_FIGURE_MAX[paper], `${f.length} faults, the most allowed ${WORDS_PAST_FIGURE_MAX[paper]}:\n${f.join('\n')}`);
});
test('no region with one column empty beside a full one', { todo: 'not yet built' }, () => judge('noLoneColumn'));
test('every page at most 5% blank, the last included (model numbers)', { todo: 'the journal page maker is not yet at 5% on every page' }, () => judge('pageBlank'));
}
