import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';


test('each copied file says where it came from', () => {
  // (tokens.copied.ts is no copy since 4 Dec, 5e5b3b1d3: its ramps are read from the one look table, theme-tokens.js, and its header says it was once a copy of the 2D table)
  assert.match(readFileSync('src/scene/lenses/tokens.copied.ts', 'utf8').slice(0, 400), /Once a copy of the 2D table/);
  for (const f of ['src/scene/lenses/words.copied.ts', 'src/scene/vessels/paths.copied.ts', 'src/scene/lenses/vel-normal.copied.js']) {
    assert.match(readFileSync(f, 'utf8').slice(0, 400), /Copied from the 2D app/, f);
  }
});
