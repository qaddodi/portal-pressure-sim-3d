// The tree-wide tests the pre-push always runs (scripts/global-checks.mjs, review 2 Dec, F-04 / REL-05). A test that reads a whole tree imports nothing a change touches, so choosing tests by what changed
// never picked the ratchet, the allow-lists or the "no raw X in src" rules; they went red after the merge. They are now found by reading the repository, so a new one is covered the day it is written.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { buildGraph, treeWideTests, TREE_WALK } from '../scripts/import-graph.mjs';
import { GLOBAL_SLOW_SECONDS, globalTests, splitGlobal } from '../scripts/global-checks.mjs';

/** A repository of `n` files under src/ plus the given extra files. */
const repo = (extra: Record<string, string>, n = TREE_WALK + 5) => {
  const files: Record<string, string> = { ...extra };
  for (let i = 0; i < n; i++) files[`src/big/f${i}.ts`] = 'export const x = 1;';
  for (let i = 0; i < 3; i++) files[`src/small/s${i}.ts`] = 'export const y = 1;';
  return { names: Object.keys(files), read: (f: string) => files[f] ?? '' };
};

test('a test is tree-wide when it, or a helper it imports at any depth, lists a directory of more than TREE_WALK files; a test about one module, or about a small directory, is not', () => {
  const { names, read } = repo({
    'tests/direct.test.ts': "import { readdirSync } from 'node:fs';\nconst files = readdirSync('src/big');",
    'tests/helper-walk.ts': "import { readdirSync } from 'node:fs';\nexport const all = () => readdirSync('src/big');",
    'tests/mid.ts': "import { all } from './helper-walk.ts';\nexport const two = () => all();",
    'tests/via-helper.test.ts': "import { two } from './mid.ts';\ntwo();",
    'tests/one-module.test.ts': "import { x } from '../src/big/f1.ts';\nx;",
    'tests/small-dir.test.ts': "import { readdirSync } from 'node:fs';\nreaddirSync('src/small');",
    'tests/reads-one.test.ts': "import { readFileSync } from 'node:fs';\nreadFileSync('src/big/f2.ts', 'utf8');",
    'tests/commented.test.ts': "// readdirSync('src/big') is how the old one did it\nexport {};",
  });
  assert.deepEqual(treeWideTests(names, read), ['tests/direct.test.ts', 'tests/via-helper.test.ts']);
});

test('a script that walks a tree makes the tests that name it tree-wide (the ratchet reads tests/ through scripts/source-grep-ratchet.mjs); a cycle between helpers does not loop', () => {
  const { names, read } = repo({
    'scripts/ratchet.mjs': "import { readdirSync } from 'node:fs';\nexport const count = () => readdirSync('src/big');",
    'tests/ratchet.test.ts': "import { count } from '../scripts/ratchet.mjs';\ncount();",
    'tests/a.ts': "import './b.ts';", 'tests/b.ts': "import './a.ts';",
    'tests/cycle.test.ts': "import './a.ts';",
  });
  assert.deepEqual(treeWideTests(names, read), ['tests/ratchet.test.ts']);
});

test('the slow list takes its files out of the every-time set, and names entries that are not tree-wide any more', () => {
  const wide = ['tests/a.test.ts', 'tests/b.test.ts', 'tests/c.test.ts'];
  assert.deepEqual(splitGlobal(wide, { _note: 'prose', 'tests/b.test.ts': { seconds: 30, why: 'x' }, 'tests/gone.test.ts': { seconds: 25, why: 'y' } }), { run: ['tests/a.test.ts', 'tests/c.test.ts'], left: ['tests/b.test.ts'], stale: ['tests/gone.test.ts'] });
  assert.deepEqual(splitGlobal(wide, undefined).run, wide);
});

// the real repository
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
const read = (f: string) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
const slow = JSON.parse(readFileSync('tests/global-slow.json', 'utf8')) as Record<string, { seconds: number; why: string }>;
const real = globalTests(files, read, slow, buildGraph(files, read));

test('the rules that fail the nightly most are found: the grep ratchet, the stylesheet cascade, the snap rule, the state wiring, the pop rule, the WebGL budget, the one core check that reads the tree', () => {
  const all = [...real.run, ...real.left];
  for (const t of ['source-grep-ratchet', 'css-cascade', 'no-snap-scene', 'state-wiring', 'no-pop', 'webgl-budget', 'core-asks-nothing']) {
    assert.ok(all.includes(`tests/${t}.test.ts`), `${t} is tree-wide and must be among the tests the pre-push always runs`);
  }
  assert.ok(real.run.length >= 100, `${real.run.length} tree-wide tests run on every push`);
});

test('the slow list is short, frozen, honest and not stale: every entry is a tree-wide test that really is over the limit, and the pre-push runs everything else', () => {
  assert.deepEqual(real.stale, [], 'delete the entries of tests/global-slow.json that are not tree-wide tests any more');
  for (const [f, e] of Object.entries(slow)) {
    if (f.startsWith('_')) continue;
    assert.ok(e.seconds > GLOBAL_SLOW_SECONDS, `${f} is listed as slow at ${e.seconds} s: the limit is ${GLOBAL_SLOW_SECONDS} s (a test that is quick again leaves the list)`);
    assert.ok(typeof e.why === 'string' && e.why.length > 8, `${f} says why`);
  }
  assert.ok(real.left.length <= 10, `${real.left.length} slow tree-wide tests are left to the nightly: a slow test is the bug, fix it (build once, share the scene, lay in the baked plan)`);
});

test('the pre-push runs the tree-wide tests every time, through the same function, and the daily run is where the slow ones go', () => {
  const pre = readFileSync('scripts/pre-push.mjs', 'utf8');
  assert.ok(pre.includes("import { globalTests } from './global-checks.mjs'"));
  assert.ok(pre.includes('for (const f of globalRun) priority.set(f, 2);'), 'the tree-wide tests join the ones chosen by what changed (priority 2: after the tests that name a change, before the sweeps)');
  assert.ok(pre.includes('tests/global-slow.json'));
});
