import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';


test('each copied file says where it came from', () => {
  for (const f of ['src/scene/lenses/tokens.copied.ts', 'src/scene/lenses/words.copied.ts', 'src/scene/vessels/paths.copied.ts', 'src/scene/lenses/vel-normal.copied.js']) {
    assert.match(readFileSync(f, 'utf8').slice(0, 400), /Copied from the 2D app/, f);
  }
});
