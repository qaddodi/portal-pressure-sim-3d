import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// R9 (3 Dec, mock A): time and progress are ink, never the accent; accent is for values you set, text actions and focus.
const rule = (css: string, sel: string) => { const m = css.match(new RegExp(`^${sel.replace(/[.]/g, '\\.')} \\{[^}]*\\}`, 'm')); assert.ok(m, sel); return m![0]; };
const over = readFileSync(new URL('../src/ui/css3d-over-2d.css', import.meta.url), 'utf8');

test('the procedure rail is ink: disc, fill, done and current dots, ring', () => {
  for (const sel of ['.pz-prail-go', '.pz-prail-fill', '.pz-prail-dot.done', '.pz-prail-dot.on', '.pz-prail-at > i']) {
    const r = rule(over, sel);
    assert.ok(r.includes('var(--text)'), `${sel} is ink`);
    assert.ok(!/background[^;]*var\(--accent\)|border(-color)?:[^;]*var\(--accent\)/.test(r), `${sel} has no accent paint`);
  }
});

test('From readings and .progress progress are ink', () => {
  const fr = readFileSync(new URL('../src/ui/styles/from-readings.css', import.meta.url), 'utf8');
  const c = readFileSync(new URL('../src/ui/styles/app-02-controls.css', import.meta.url), 'utf8');
  assert.match(rule(fr, '.fr-prog i::after'), /var\(--text\)/);
  assert.match(rule(c, '.progress i.on'), /var\(--text\)/);
  assert.doesNotMatch(rule(c, '.progress i.cur'), /accent/);
});
