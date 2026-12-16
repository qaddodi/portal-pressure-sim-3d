// Every guard family here is shown to FAIL on a known-bad input (review 16 Dec, TEST-01 rule 1: "a guard must have a positive control"). A guard that cannot fail is the most dangerous test in the suite: it is green, it is named for a
// property, and it says nothing. Each block hands the guard's own function a bad input and asserts it is caught, then a good one and asserts it is not. A new guard goes here with its bad input; a guard renamed or removed
// is found by the file list at the end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { skipsIn, unexpectedSkip } from '../scripts/gate-lib.mjs';
import { judgeContrast, colours, expand, scopedDecls, aliasOfFill, ON_A_FILL } from '../scripts/contrast-pairs.mjs';
import { lintFiles, RULES } from '../scripts/lint-rules.mjs';
import { cardChars, overCeiling } from './card-words.ts';
import { boxLifeProblems, type BoxReducer } from './box-life.ts';
import { boxOf } from '../src/ui/cards/box-lock.ts';
import { maxPages } from '../src/ui/cards/pages.ts';
import { walksWithoutCount } from './walk-count.ts';
import type { Beat } from './core-walk.ts';

test('the skip guard: a test that skips is seen in a real node run, and only a file in may-skip.json may', () => {
  const dir = mkdtempSync(`${tmpdir()}/bite-`), file = `${dir}/skips.test.ts`;
  writeFileSync(file, "import { test } from 'node:test';\ntest('waits for a baked file', { skip: 'not baked' }, () => {});\ntest('is todo', { todo: 'later' }, () => {});\ntest('runs', () => {});\n");
  let out = '';
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;   // (a child of a test run answers in the parent's binary format, not TAP)
  try { out = execFileSync(process.execPath, ['--test', file], { encoding: 'utf8', env }); } catch (e) { out = String((e as { stdout?: string }).stdout ?? ''); }
  assert.equal(skipsIn(out).count, 1, 'the one skip is counted; the todo is not a skip');
  assert.match(String(unexpectedSkip(out, ['tests/skips.test.ts'], {})), /UNEXPECTED SKIP/);
  assert.equal(unexpectedSkip(out, ['tests/skips.test.ts'], { 'tests/skips.test.ts': 'why' }), null, 'a named file may skip');
  assert.match(String(unexpectedSkip(out, ['tests/skips.test.ts', 'tests/other.test.ts'], { 'tests/skips.test.ts': 'why' })), /UNEXPECTED SKIP/, 'a group is allowed only when every file in it is');
  assert.equal(unexpectedSkip('ok 1 - fine\n# skipped 0\n', ['tests/a.test.ts'], {}), null, 'a run with no skip passes');
  assert.equal(skipsIn('# tests 3\n# skipped 2\n').count, 2, 'a skip the lines do not name still counts by the summary');
});

test('the contrast guard: a pair under 4.5:1 that nothing names, an ink it cannot read and a stale quarantine entry are each caught', () => {
  const rows = [{ look: 'light', ink: 'text', ground: 'surface', ratio: 12 }, { look: 'light', ink: 'faint', ground: 'surface', ratio: 2.1 }];
  const j = judgeContrast({ rows, unread: ['light mystery', 'light vc'] }, { failing: [] }, { failing: ['dark gone on bg'], unjudged: { vc: 'a run-time colour', old: 'no longer unread' } });
  assert.deepEqual(j.fresh, ['light faint on surface'], 'a failing pair nobody named');
  assert.deepEqual(j.unread, ['light mystery'], 'an unread ink fails unless it is named unjudged');
  assert.deepEqual(j.stale, ['dark gone on bg'], 'a quarantined pair that no longer fails must go');
  assert.deepEqual(j.staleUnjudged, ['old']);
  assert.deepEqual(judgeContrast({ rows, unread: [] }, { failing: ['light faint on surface'] }, {}).fresh, [], 'a named pair is tolerated');
  // the reader: a value it cannot resolve is LOST, never silently skipped
  const scoped = scopedDecls(['.a { --x-ink: var(--nowhere); } .b { --x-ink: #112233; } :root { --root-only: #000; }']);
  assert.deepEqual(scoped['x-ink'], ['var(--nowhere)', '#112233']);
  assert.equal('root-only' in scoped, false, ':root belongs to rootDecls');
  assert.deepEqual(colours('x-ink', {}, scoped), { found: [[17, 34, 51, 1]], lost: 1 });
  assert.deepEqual(expand('var(--x-ink)', {}, scoped).length, 2, 'every declared value of a component-only name is tried');
  assert.equal(aliasOfFill('na-own-ink', { 'na-own-ink': ['var(--on-straw)'] }), true);
  assert.ok('on-straw' in ON_A_FILL);
});

test('the card-words guard: a slide with more running words than any card passed is named, and maxPages is the title and the check only', () => {
  const long = { line: 'x'.repeat(700), caveat: 'y'.repeat(100) };
  assert.equal(cardChars(long), 801);
  assert.equal(cardChars({ line: null, cite: 'ab' }), 2);
  assert.deepEqual(overCeiling([{ where: 'a/b', chars: cardChars(long) }, { where: 'a/c', chars: 300 }], 610), ['a/b: 801 characters, over 610']);
  assert.deepEqual(overCeiling([{ where: 'a/c', chars: 610 }], 610), []);
  assert.equal(maxPages('teach', 99), 1);
});

test('the card-box guard: a reducer that does not lock the box fails the beat walk, the real one passes it', () => {
  const beat = (stop: number): Beat => ({ deck: 'd', stop, beat: 0, where: `d#${stop}.0`, view: { words: 'teach', slide: { id: `s${stop}`, controls: { compare: { opts: [{}, {}] } } } } } as unknown as Beat);
  const beats = [beat(1), beat(2), beat(3)];
  const real = boxLifeProblems(beats, boxOf);
  assert.equal(real.lives, 3);
  assert.deepEqual(real.problems, []);
  const unlocked: BoxReducer = (s, ev) => (ev.t === 'show' ? { state: { key: ev.key, h: s.h }, report: false, grew: 0 } : { state: { key: ev.key, h: ev.h }, report: true, grew: 0 });
  const broken = boxLifeProblems(beats, unlocked);
  assert.ok(broken.problems.length >= 3, `an unlocked box moves in every beat: ${broken.problems.length}`);
});

test('the walk-count guard: a test that walks decks with no count is named; one with a count is not', () => {
  assert.equal(walksWithoutCount("import { loadBuiltin } from 'x'; test('a', async () => { for (const id of ids) { const d = await loadBuiltin(id); assert.equal(f(d), 1); } });"), true);
  assert.equal(walksWithoutCount("import { loadBuiltin } from 'x'; test('a', async () => { let n = 0; for (const id of ids) { await loadBuiltin(id); n++; } assert.ok(n > 40, `${n}`); });"), false);
  assert.equal(walksWithoutCount("test('a', () => { for (const x of [1, 2]) assert.ok(x); });"), false, 'no decks, no walk');
});

test('the rules-of-hooks guard: a hook after an early return is a lint hit', () => {
  assert.ok(RULES['hook-after-return'], 'the rule is registered');
  const bad = 'export function Chart({ print }: P) { const a = useRef(0); if (print) return <svg />; const rows = useMemo(() => a, [a]); return <div>{rows}</div>; }';
  const hits = (lintFiles([{ path: 'src/ui/Chart.tsx', text: bad }]) as { rule: string }[]).filter((h) => h.rule === 'hook-after-return');
  assert.equal(hits.length, 1);
});

test('every guard family above still has its test file (a guard renamed or removed is found here)', () => {
  for (const f of ['tests/no-card-pages.test.ts', 'tests/card-box-sequences.test.ts', 'tests/contrast-pairs.test.ts', 'tests/walks-have-count.test.ts', 'tests/lint-rules.test.ts', 'tests/pre-push-gate.test.ts', 'tests/frozen.test.ts', 'tests/may-skip.json', 'tests/card-words-ceiling.json', 'tests/contrast-quarantine.json', 'tests/walk-count-baseline.json']) assert.ok(existsSync(f), `${f} exists`);
});
