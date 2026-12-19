// Every text colour the stylesheets paint, in all five looks, on the card, the raised fills and the page: 4.5:1 (WCAG 1.4.3; 4 Dec UI review, C-17). The pairs under it today
// are named in tests/contrast-baseline.json (frozen: names only leave); a new one fails here. The inks are read from the sheets, so a new `color: var(--x)` is judged with no edit here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contrastPairs, judgeContrast, QUARANTINE, CAPTION_INK, CAPTION_FILES, ON_A_FILL, resolve, ratio, inksOf, BASELINE, NEED } from '../scripts/contrast-pairs.mjs';

test('the resolver follows var() chains and srgb color-mix, and the ratio is the WCAG one', () => {
  const vars = { a: '#000000', b: 'var(--a)', c: 'color-mix(in srgb, #ffffff 50%, var(--b))' };
  assert.deepEqual(resolve('var(--b)', vars), [0, 0, 0, 1]);
  assert.deepEqual(resolve('var(--c)', vars)!.slice(0, 3).map(Math.round), [128, 128, 128]);
  assert.equal(resolve('var(--none)', vars), null);
  assert.equal(ratio([0, 0, 0, 1], [255, 255, 255, 1]), 21);
  assert.equal(ratio([119, 119, 119, 1], [255, 255, 255, 1]), 4.48);
  assert.deepEqual([...inksOf(['.a { color: var(--text-2); } .b { background-color: var(--x); } /* color: var(--y) */'])], ['text-2']);
});

test('every ink on every ground in every look reaches 4.5:1, or is a named pair of the baseline or the quarantine; an ink the walk cannot read fails, unless the quarantine names it as a run-time colour', async () => {
  const walk = await contrastPairs(), { rows, inks } = walk;
  assert.ok(inks.length > 30 && rows.length > 600, `${inks.length} inks, ${rows.length} pairs: the walk read the sheets (and the component sheets' own inks: 715 on 16 Dec)`);
  for (const core of ['text', 'text-2', 'text-3', 'accent-ink']) assert.ok(inks.includes(core), `${core} is read from the sheets`);
  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8')), quarantine = JSON.parse(readFileSync(QUARANTINE, 'utf8'));
  const j = judgeContrast(walk, baseline, quarantine);
  assert.deepEqual(j.fresh, [], `text under ${NEED}:1 that neither the baseline nor the quarantine names`);
  assert.deepEqual(j.unread, [], 'inks the walk could not read (a value it cannot resolve): teach contrast-pairs.mjs where it comes from, or name it in the quarantine\'s unjudged with its reason');
  assert.deepEqual(j.stale, [], 'quarantined pairs that now pass or are gone: delete them from tests/contrast-quarantine.json (it only shrinks)');
  assert.deepEqual(j.staleUnjudged, [], 'inks named unjudged that are read now: delete them');
  for (const k of ['text', 'text-2', 'text-3']) assert.ok(![...baseline.failing, ...quarantine.failing].some((n: string) => n.split(' ')[1] === k), `${k} passes everywhere`);
  for (const [k, why] of Object.entries(ON_A_FILL)) assert.ok((why as string).length > 10, `${k} names its reason`);
  for (const [k, why] of Object.entries(quarantine.unjudged)) assert.ok((why as string).length > 20, `${k} names why it cannot be judged`);
  assert.ok(typeof quarantine.owner === 'string' && quarantine.owner.length > 5 && /^\d{4}-\d{2}-\d{2}$/.test(quarantine.since), 'the quarantine has an owner and a day');
});

test('the inks the code writes are read from the setters the app uses, and the captions still set --cc-ink from the token the walk assumes', () => {
  // (the Circuit, Lobule and Sinusoid captions all go through the one core: tests/caption-layer.test.ts)
  for (const f of CAPTION_FILES) {
    const t = readFileSync(f, 'utf8');
    assert.ok(t.includes(`setProperty('--cc-ink', (LS.LOOKS as Record<string, Record<string, string>>)[look()]!['${CAPTION_INK}']!)`), `${f} sets --cc-ink from the look's ${CAPTION_INK}`);
  }
});
