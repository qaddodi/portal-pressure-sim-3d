// Capture review 94f3447 S7 (his pick, 4 Dec 2026: "one step larger"): on the iPhone the Landmark trials table's row names were the label size (about 11 px serif),
// a step under the tablet's. One rule for the row names of every table on a stacked card: the body size, on the phone and the tall tablet alike, never the label size.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../src/ui/styles/', import.meta.url);
const css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');

test('a table\'s row names (.tn) on the phone and the tall tablet read at the body size, in the one rule that sets them', () => {
  const rules = [...css.matchAll(/([^{}]*)\.pz-table \.tn\s*\{([^}]*)\}/g)].filter((m) => /data-layout="(phone|tablet-tall)"/.test(m[1]!));
  assert.equal(rules.length, 1, 'one rule sets the phone and tablet row-name size');
  const r = rules[0]!;
  assert.match(r[1]!, /phone/);
  assert.match(r[1]!, /tablet-tall/);
  assert.match(r[2]!, /font-size:\s*var\(--s-body\)/);
  assert.doesNotMatch(r[2]!, /--s-lab/);
});
