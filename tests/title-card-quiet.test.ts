import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Title card B, "Two ruled lists" (owner's pick, 3 Dec 2026, UI review 09 Q10; docs/approved/title-card.md). The talk's opening card has no accent anywhere:
// no hairline under the talk's name, the outline counts 1, 2, 3 in the quiet ink, and the objectives are ruled rows on the card itself (no tint, no ring,
// no ticks). Every stylesheet under src/ is read, so the rule holds on every screen (Mac, iPad, iPhone upright and on its side) and in every look.
const walk = (dir: string, out: string[] = []): string[] => {
  for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p, out); else if (p.endsWith('.css')) out.push(p); }
  return out;
};
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const RULES = walk('src').flatMap((file) => [...strip(readFileSync(file, 'utf8')).matchAll(/([^{}@;][^{}]*)\{([^{}]*)\}/g)]
  .map((m) => ({ file, sel: m[1]!.trim().replace(/\s+/g, ' '), body: m[2]! })));
const on = (re: RegExp) => RULES.filter((r) => re.test(r.sel));

test('no hairline under the talk\'s name, on any screen', () => {
  const after = on(/\.pz-dtitle::after/);
  assert.deepEqual(after.map((r) => `${r.file}: ${r.sel}`), [], 'nothing draws under the deck title');
});

test('the outline counts 1, 2, 3 in the quiet ink', () => {
  const num = on(/\.pz-outline ol li::before/).filter((r) => /content:|color:/.test(r.body));
  assert.ok(num.length, 'a rule draws the outline numbers');
  for (const r of num) {
    assert.doesNotMatch(r.body, /decimal-leading-zero/, `${r.file}: ${r.sel} counts 1, 2, 3, not 01, 02`);
    assert.doesNotMatch(r.body, /--accent/, `${r.file}: ${r.sel} has no accent`);
  }
  assert.ok(num.some((r) => /color:\s*var\(--text-3\)/.test(r.body)), 'the numbers are the quiet ink');
});

test('the objectives are ruled rows on the card: no tint, ring, corner or tick', () => {
  for (const r of on(/\.pzo-obj\b/)) {
    assert.doesNotMatch(r.body, /background|box-shadow|border-radius|padding|--accent/, `${r.file}: ${r.sel} paints the objectives a box`);
  }
  for (const r of on(/\.pz-outline ul li::before|\.pz-outline ul li::after/)) {
    assert.doesNotMatch(r.body, /content:\s*""|border:\s*solid/, `${r.file}: ${r.sel} draws a tick`);
  }
  const row = on(/^\.pz-outline ul li$/);
  assert.ok(row.some((r) => /border-top:\s*1px solid/.test(r.body)), 'each objective is a ruled row, as the outline\'s');
  for (const r of on(/\.pz-outline\b/)) assert.doesNotMatch(r.body, /--accent/, `${r.file}: ${r.sel} has no accent`);
});
