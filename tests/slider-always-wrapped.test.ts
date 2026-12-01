// 1 Dec 2026: the "Your guess" slider (InteractControls.tsx) was a bare input with no `.range-wrap`, so it had no drawn track or fill while every other slider
// had both (the wrapper draws them, app-02-controls.css). Rule: every <input type="range"> in a component sits directly in a `.range-wrap`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : p.endsWith('.tsx') ? [p] : []; });

test('every range input is inside a .range-wrap', () => {
  let seen = 0;
  for (const f of files('src/ui')) {
    const lines = readFileSync(f, 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (!l.includes('type="range"')) return;
      seen++;
      const before = lines.slice(Math.max(0, i - 3), i + 1).join('\n');
      assert.match(before, /className="range-wrap"/, `${f}:${i + 1} range input is not inside a .range-wrap`);
    });
  }
  assert.ok(seen >= 5);
});
