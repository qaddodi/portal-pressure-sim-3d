// Every text colour the stylesheets paint, in all five looks, on the card, the raised fills and the page: 4.5:1 (WCAG 1.4.3; 4 Dec UI review, C-17). The pairs under it today
// are named in tests/contrast-baseline.json (frozen: names only leave); a new one fails here. The inks are read from the sheets, so a new `color: var(--x)` is judged with no edit here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contrastPairs, keyOf, NEED, BASELINE, ON_A_FILL, resolve, ratio, inksOf } from '../scripts/contrast-pairs.mjs';

test('the resolver follows var() chains and srgb color-mix, and the ratio is the WCAG one', () => {
  const vars = { a: '#000000', b: 'var(--a)', c: 'color-mix(in srgb, #ffffff 50%, var(--b))' };
  assert.deepEqual(resolve('var(--b)', vars), [0, 0, 0, 1]);
  assert.deepEqual(resolve('var(--c)', vars)!.slice(0, 3).map(Math.round), [128, 128, 128]);
  assert.equal(resolve('var(--none)', vars), null);
  assert.equal(ratio([0, 0, 0, 1], [255, 255, 255, 1]), 21);
  assert.equal(ratio([119, 119, 119, 1], [255, 255, 255, 1]), 4.48);
  assert.deepEqual([...inksOf(['.a { color: var(--text-2); } .b { background-color: var(--x); } /* color: var(--y) */'])], ['text-2']);
});

test('every ink on every ground in every look reaches 4.5:1, or is a named pair of the baseline', async () => {
  const { rows, inks } = await contrastPairs();
  assert.ok(inks.length > 30 && rows.length > 500, `${inks.length} inks, ${rows.length} pairs: the walk read the sheets`);
  for (const core of ['text', 'text-2', 'text-3', 'accent-ink']) assert.ok(inks.includes(core), `${core} is read from the sheets`);
  const known = new Set(JSON.parse(readFileSync(BASELINE, 'utf8')).failing as string[]);
  const fresh = rows.filter((r: { ratio: number }) => r.ratio < NEED).map(keyOf).filter((k: string) => !known.has(k));
  assert.deepEqual(fresh, [], `text under ${NEED}:1 that the baseline does not name`);
  for (const k of ['text', 'text-2', 'text-3']) assert.ok(![...known].some((n) => n.split(' ')[1] === k), `${k} passes everywhere`);
  for (const [k, why] of Object.entries(ON_A_FILL)) assert.ok(why.length > 10, `${k} names its reason`);
});
