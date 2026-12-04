// No stylesheet sets a custom property that nothing reads (4 Dec UI review, E-30: 75 were set and never read, among them whole palettes for print, blood and Doppler
// that looked meaningful and did nothing). Read means a var() or a style() query names it, or code names it as a string (getPropertyValue, a token table, a `--x-${…}` family).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unreadProps, codeFiles } from '../scripts/unread-props.mjs';

test('the check tells a read from a set', () => {
  const files: Record<string, string> = {
    'a.css': '.a { --used: 1; --gone: 2; --q: 1; --fam-x: 3; --named: 4; } .b { width: var(--used); } @container w style(--q: 1) { .c { color: red; } }',
    'b.ts': "el.style.getPropertyValue('--named'); const k = (n: string) => `--fam-${n}`;",
  };
  assert.deepEqual(unreadProps(Object.keys(files), (f: string) => files[f]!).unread, ['--gone']);
});

test('every custom property a stylesheet sets is read somewhere', () => {
  const { unread, where } = unreadProps(codeFiles(), (f: string) => readFileSync(f, 'utf8'));
  assert.deepEqual(unread.map((n: string) => `${n} (${[...where.get(n)!].join(', ')})`), [], 'set and never read: delete it, or read it');
});
