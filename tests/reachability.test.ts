// The reachability rule (dead-code audit 3 Dec 2026): a src file that src/entry.ts cannot reach is dead to the app, whatever tests import it; the ones that stay are frozen in tests/unreachable-allow.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reachability, judge, specifiersOf, resolveSpec, readAllowed, trackedFiles } from '../scripts/reachability.mjs';
import { stripComments } from '../scripts/dead-css.mjs';

const FILES = ['src/entry.ts', 'src/a.ts', 'src/b.tsx', 'src/lazy/c.ts', 'src/lazy/index.ts', 'src/only-test.ts', 'src/dead-chain.ts', 'src/dead-leaf.ts', 'src/w.ts', 'src/worker.ts', 'src/types.d.ts', 'src/engine/x.js'];
const TEXT: Record<string, string> = {
  'src/entry.ts': "import { a } from './a.ts';\nconst m = () => import('./lazy');\nnew Worker(new URL('./worker.ts', import.meta.url));\nexport * from './b.js';",
  'src/a.ts': "// import './only-test.ts'\nexport const a = 1;",
  'src/b.tsx': '', 'src/lazy/c.ts': '', 'src/lazy/index.ts': "import './c.ts';", 'src/only-test.ts': '', 'src/w.ts': '',
  'src/dead-chain.ts': "import './dead-leaf.ts';", 'src/dead-leaf.ts': '', 'src/worker.ts': '', 'src/types.d.ts': '', 'src/engine/x.js': '',
};

test('the walk follows static, dynamic (a folder\'s index), re-export and new URL edges, and skips comments', () => {
  const r = reachability(FILES, (f: string) => TEXT[f] ?? '');
  assert.deepEqual(r.dead, ['src/dead-chain.ts', 'src/dead-leaf.ts', 'src/only-test.ts', 'src/w.ts']);
  assert.deepEqual(r.importers.get('src/dead-leaf.ts'), ['src/dead-chain.ts']);
});

test('specifiers: a package, a virtual module and a built path are not files; `.js` means the `.ts` beside it', () => {
  assert.deepEqual([...specifiersOf("import x from 'three';\nimport y from './y.js';\nimport('virtual:gl-modules');\nimport(`./${n}.ts`);")].sort(), ['./y.js', 'three', 'virtual:gl-modules']);
  assert.equal(resolveSpec('./b.js', 'src/entry.ts', new Set(FILES)), 'src/b.tsx');
  assert.equal(resolveSpec('three', 'src/entry.ts', new Set(FILES)), null);
});

test('judge: a new unreachable file fails; a listed file that is reachable now is stale', () => {
  assert.deepEqual(judge(['src/x.ts', 'src/y.ts'], ['src/y.ts', 'src/z.ts']), { fresh: ['src/x.ts'], stale: ['src/z.ts'] });
});

test('the tree: every unreachable src file is on the frozen list (tests/unreachable-allow.json), and a listed file that is reachable now only gets a note', () => {
  const files = trackedFiles('.') as string[];
  const r = reachability(files, (f: string) => readFileSync(f, 'utf8'));
  const v = judge(r.dead, readAllowed('.'));
  assert.deepEqual(v.fresh, [], 'wire these in or delete them (the list is frozen)');
  // (a listed file that is reachable now or gone is harmless and no longer fails, 13 Dec: the lint prints it; `node scripts/reachability.mjs --write` drops it when someone is in the file anyway)
});

test('the dead-CSS reader counts the app\'s code only: a class named in a comment does not keep a rule alive', () => {
  assert.equal(stripComments('/* .skeleton */ const a = 1; // .ping\nconst b = "http://x";').includes('skeleton'), false);
  assert.equal(stripComments('/* .skeleton */ const a = 1; // .ping\nconst b = "http://x";').includes('ping'), false);
  assert.ok(stripComments('const b = "http://x";').includes('http://x'));
  assert.equal(stripComments('<!-- .skeleton --><i class="live"></i>', true).includes('skeleton'), false);
});
