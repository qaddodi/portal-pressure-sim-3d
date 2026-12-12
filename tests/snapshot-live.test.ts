// The snapshot tool is wired as a local debug tool: main.tsx opens it only behind DEBUG, on the preview copy, with ?capture&snapshot; the flag has its row and its words.
// (src/debug/snapshot/mount.ts pulls the whole app and cannot be loaded in Node, so its conflict list is not run here.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLAGS } from '../src/ui/debug/flags.ts';
import { FLAG_MEANINGS } from '../src/ui/debug/flag-meanings.ts';

const lines = readFileSync('src/main.tsx', 'utf8').split('\n');

test('main.tsx opens the snapshot mount only behind DEBUG, on the preview copy, for ?capture&snapshot', () => {
  const at = lines.filter((l) => l.includes("import('./debug/snapshot/mount.ts')"));
  assert.equal(at.length, 1);
  for (const part of ['DEBUG &&', 'isPreview()', "flagOn('capture')", "flagOn('snapshot')"]) assert.ok(at[0].includes(part), part);
});

test('the look board\'s capture page stands aside when ?snapshot is on', () => {
  const look = lines.filter((l) => l.includes('mountLookCapture'));
  assert.equal(look.length, 1);
  assert.ok(look[0].includes("!flagOn('snapshot')"));
});

test('?snapshot is a local flag with its words', () => {
  const row = FLAGS.find((f) => f.id === 'snapshot');
  assert.ok(row, 'a row in FLAGS');
  assert.equal(row.gate, 'local');
  assert.ok((FLAG_MEANINGS.snapshot ?? '').length > 20);
});
