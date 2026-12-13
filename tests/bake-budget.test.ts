// The deploy has 10 minutes in all (pages.yml timeout-minutes). An engine re-pin re-bakes every deck's chart numbers, about 7 minutes on 4 threads here and 8.5 on the deploy's runner, and on
// 6 Dec (99ee7a1b) the deploy ran out of time and the preview kept the build before it. A branch build now bakes for at most BAKE_BUDGET_S and leaves the rest to the next build
// (scripts/bake-budget.mjs). This holds the budget, plus the tail of the longest deck started just before it and the rest of the job, well inside the job's time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BAKE_BUDGET_S, LONGEST_DECK_S } from '../scripts/bake-budget.mjs';
import { chartsLeft, parseBuildInfo } from '../scripts/preview-live.mjs';
import { engineKeyOf } from '../src/ui/charts/baked/key.ts';

// (the rest of the deploy job besides the bake, from the 6 Dec run of 0e86e581: checkout, caches and setup 15 s, vite, css, hashes and the boot check 15 s, the artifact and the deploy 30 s; doubled)
const aroundBakeS = 2 * (15 + 15 + 30);

// (13 Dec: the Pages deploy no longer bakes charts, PPS_BAKES_ELSEWHERE; this holds the budget a local branch build still uses, tests/bake-workflow.test.ts the Bake workflow's)
test('a branch build\'s chart bake, its last deck and the rest of the job fit in the deploy job\'s time with a fifth to spare', () => {
  const yml = readFileSync('.github/workflows/pages.yml', 'utf8');
  const deploy = yml.slice(yml.indexOf('  deploy:'), yml.indexOf('  tests:'));
  const minutes = Number(/timeout-minutes:\s*(\d+)/.exec(deploy)?.[1]);
  assert.ok(minutes > 0, 'the deploy job names its timeout');
  const worst = BAKE_BUDGET_S + LONGEST_DECK_S + aroundBakeS;
  assert.ok(worst <= 0.8 * minutes * 60, `${worst} s at worst against ${minutes * 60} s`);
});

test('a build that left decks says so in build-info.txt, and the check after a push reads it', () => {
  assert.equal(chartsLeft(parseBuildInfo('commit 99ee7a1b\ncharts_left 12\n')), 12);
  assert.equal(chartsLeft(parseBuildInfo('commit 99ee7a1b\ncharts_left 0\n')), 0);
  assert.equal(chartsLeft(parseBuildInfo('commit 99ee7a1b\n')), 0, 'a build from before the budget left nothing to say');
});

test('a re-pin to another commit with the same engine files bakes nothing again; a changed file does', () => {
  const files = { 'hales/portal/metrics.js': 'aa', 'hales/portal/grades.js': 'bb' };
  const a = engineKeyOf({ engine: { commit: '49828f3' }, files }), b = engineKeyOf({ engine: { commit: '4cc5171' }, files });
  assert.equal(a, b, 'the same code under a merge commit on main');
  assert.notEqual(a, engineKeyOf({ engine: { commit: '4cc5171' }, files: { ...files, 'hales/portal/grades.js': 'cc' } }));
});
