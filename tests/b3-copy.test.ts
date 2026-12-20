import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';


test('each copied file says where it came from', () => {
  // (tokens.ts is no copy since 4 Dec, 5e5b3b1d3: its ramps are read from the one look table, theme-tokens.js, and its header says it was once a copy of the original table)
  assert.match(readFileSync('src/scene/lenses/tokens.ts', 'utf8').slice(0, 400), /Once a copy of the original table/);
  // (the other once-copied files are this app's own now: tests/no-sibling-checkout.test.ts holds that none says it was copied)
  for (const f of ['src/scene/lenses/words.ts', 'src/scene/vessels/paths.ts', 'src/scene/lenses/vel-normal.js']) assert.ok(readFileSync(f, 'utf8').length > 0, f);
});
