// Review 3 Dec, CH-10: the cavernoma's geometry and the bleed's pool each lived twice, byte for byte, and a fix to one never reached the other. scripts/dup-blocks.mjs finds every block of
// WINDOW+ code lines found in two places under src/; the lint holds each file to its count at the fork point (scripts/dup-blocks.mjs, no baseline file), so no file gains a copy and a new file starts with none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dupBlocks, judgeDup, codeLines, srcFiles, WINDOW } from '../scripts/dup-blocks.mjs';

const body = (tag: string) => Array.from({ length: WINDOW + 3 }, (_, i) => `const ${tag}${i} = compute(${i}, 'x');`).join('\n');

test('a block copied into a second file is found in both; comments, blanks and spacing do not hide it', () => {
  const a = body('v'), b = `// a copy\n\n${body('v').split('\n').map((l) => `   ${l}`).join('\n\n')}`;
  const { counts } = dupBlocks([{ path: 'src/a.ts', text: a }, { path: 'src/b.js', text: b }, { path: 'src/c.ts', text: body('w') }]);
  assert.deepEqual(counts, { 'src/a.ts': WINDOW + 3, 'src/b.js': WINDOW + 3 });
  assert.equal(judgeDup(counts, { 'src/a.ts': WINDOW + 3 }).over.length, 1, 'the new copy is over its baseline of 0');
  assert.equal((dupBlocks([{ path: 'src/a.ts', text: a.split('\n').slice(0, WINDOW - 1).join('\n') }, { path: 'src/b.ts', text: a.split('\n').slice(0, WINDOW - 1).join('\n') }]).counts as Record<string, number>)['src/a.ts'], undefined, `under ${WINDOW} lines is not a block`);
  assert.deepEqual(codeLines('/* a\n b */\n}\nx = 1; // y\n  // z').map((l) => l.text), ['x = 1; // y']);
});

test('the repo: the cavernoma and bleed twins are gone', () => {
  const counts = dupBlocks(srcFiles('.')).counts as Record<string, number>;
  for (const p of ['src/scene/disease/copied/cavernoma-strand.js', 'src/scene/disease/copied/bleed-shapes.js', 'src/scene/blood/blood.copied.js']) assert.equal(counts[p], undefined, `${p} has no twin`);
});
