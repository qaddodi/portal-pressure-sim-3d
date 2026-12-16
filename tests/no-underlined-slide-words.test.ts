// A value, a term or a name inside a slide's words is never underlined (owner's ban on underlined words; review DES-05, 16 Dec 2026). The figure's highlight of a word is told by weight
// (a hair of stroke, humanized.css), not a rule under it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

test('no rule for a slide word (.pz-val, .pz-term, .pz-dz, .pz-site, .pz-kick, .pz-line) draws an underline', () => {
  const files = execFileSync('git', ['ls-files', 'src/*.css', 'src/**/*.css'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const bad: string[] = [];
  for (const f of files) {
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/\.pz-(val|term|dz|site|kick|line|lens-t)\b/.test(m[1]!) && /text-decoration[^;]*(?<!none)\b(underline|[^;]*\bunderline\b)|text-underline-offset|text-decoration-color/.test(m[2]!)) bad.push(`${f}: ${m[1]!.trim().slice(0, 80)}`);
    }
  }
  assert.deepEqual(bad, []);
});
