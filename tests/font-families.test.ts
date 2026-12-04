// Type is two families (docs/approved/type.md) and one exception: equations keep STIX Two Math (Mohammad, 4 Dec 2026, review T-16). Every font-family a stylesheet we own writes is a token,
// inherit, or that maths stack, and the stack is written only for an equation's math.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.css') ? [p] : []; });
const MATHS = /^"STIX Two Math", "Cambria Math", "Latin Modern Math", math$/;
const TOKEN = /^(var\(--(ui|font-ui|display|font-display|font-mono)\b[^;]*\)|inherit)$/;

test('every font-family in src css is a family token, inherit, or the equation maths stack on .pz-eq math', () => {
  let maths = 0;
  for (const f of walk('src')) {
    for (const m of readFileSync(f, 'utf8').matchAll(/([^{}]*)\{[^{}]*?font-family:\s*([^;}]*)/g)) {
      const sel = m[1]!.trim().split('\n').pop()!, val = m[2]!.trim();
      if (MATHS.test(val)) { maths++; assert.match(sel, /\.pz-eq math$/, `${f}: the maths face is for an equation's math, not "${sel}"`); continue; }
      assert.match(val, TOKEN, `${f}: "${sel}" sets font-family: ${val}`);
    }
  }
  assert.equal(maths, 1, 'the equation face is written once');
});
