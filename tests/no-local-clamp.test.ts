// One `clamp` lives in src/shared/num.ts. A file that defines its own `clamp` (any body) is counted here; the count may only fall.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const LOCAL_CLAMPS_LEFT = 26;   // (the legacy-named copies, the exported ones with another owner, the (x, a = 0, b = 1) and one-argument forms: fold them one at a time and lower this)

test('no new local clamp definitions in src (use shared/num.ts)', () => {
  const files = execFileSync('git', ['ls-files', 'src'], { encoding: 'utf8' }).split('\n')
    .filter((f) => /\.(ts|tsx|js)$/.test(f) && !f.startsWith('src/engine/hales/') && f !== 'src/shared/num.ts');
  const own = files.filter((f) => /^(export )?(const|function) clamp\b/m.test(readFileSync(f, 'utf8')));
  assert.ok(own.length <= LOCAL_CLAMPS_LEFT, `${own.length} files define their own clamp (limit ${LOCAL_CLAMPS_LEFT}): import { clamp } from shared/num.ts instead`);
});
