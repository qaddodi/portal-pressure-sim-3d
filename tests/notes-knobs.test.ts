// The sheet builder lays a version of a sheet only when it can differ from one already laid (notes-knobs.ts): the rule, and that it sees every knob a version has.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KNOB_NAMES, sameOn, watched } from '../src/ui/deck/notes-knobs.ts';
import { TRIES, TAIL_TRIES } from '../src/ui/deck/notes-pages.ts';

test('every knob any version sets is one the rule watches (a new knob the rule cannot see would skip versions it should lay)', () => {
  const set = new Set<string>(KNOB_NAMES);
  for (const t of [...TRIES, ...TAIL_TRIES]) for (const k of Object.keys(t)) assert.ok(set.has(k), `knob "${k}" is not in KNOB_NAMES`);
});

test('a laying records exactly the knobs it reads', () => {
  const { probe, used } = watched({ scale: 1, spill: true, grow: true });
  void probe.scale; void probe.grow;
  assert.deepEqual([...used].sort(), ['grow', 'scale']);
});

test('a version agreeing on the knobs a laying read is the same laying; one that differs on a read knob is not', () => {
  const a = { scale: 1, spill: true }, used = new Set<'scale' | 'spill' | 'runOn'>(['scale']);
  assert.ok(sameOn(a, { scale: 1, spill: false, runOn: true }, used), 'differs only in knobs never read');
  assert.ok(!sameOn(a, { scale: 0.86, spill: true }, used), 'differs in a knob that was read');
  assert.ok(sameOn(a, { scale: 0.5, spill: false }, new Set()), 'a laying that read nothing is the same for every version');
});

test('the versions that stay: no version is dropped when every knob was read', () => {
  const all = new Set(KNOB_NAMES);
  for (const t of TRIES) assert.equal(TRIES.filter((u) => sameOn(t, u, all)).length > 0, true);
  const seen = TRIES.filter((u, i) => TRIES.slice(0, i).every((p) => !sameOn(p, u, all)));
  assert.equal(seen.length, TRIES.length, 'every listed version differs from every earlier one in some knob');
});

test('a version that lowers the page-wide pictures (give) is laid again only where a laying read that knob', () => {
  assert.ok(KNOB_NAMES.includes('give'));
  const a = { scale: 1, spill: true }, b = { scale: 1, spill: true, give: 4.6 };
  assert.ok(!sameOn(a, b, new Set(['give'])), 'a sheet with a hero plate reads it, so the lowered version is laid');
  assert.ok(sameOn(a, b, new Set(['scale'])), 'a sheet with no hero plate never reads it, so the version is skipped');
});

test('every recorded layout (notes-recipes.json) is of a talk there is, and sets only knobs the page maker has', async () => {
  const { TALKS } = await import('./notes-model-dom.ts');
  const { talks } = (await import('../src/ui/deck/notes-recipes.json', { with: { type: 'json' } })).default as unknown as { talks: Record<string, { sheets: [string, object][] }> }; // lint-ok unsafe-cast: the recorder's own file
  const set = new Set<string>(KNOB_NAMES);
  for (const [id, r] of Object.entries(talks)) {
    assert.ok(TALKS.includes(id), `no talk "${id}"`);
    for (const [, t] of r.sheets) for (const k of Object.keys(t)) assert.ok(set.has(k), `${id}: knob "${k}" is not in KNOB_NAMES`);
  }
});

test('a recorded page never fills a blank by shrinking a picture past reading: the search counts each figure set far under the app\'s own size', async () => {
  const { shrunk } = await import('../src/ui/deck/notes-recipe.ts');
  const own = new Map([['body', 93], ['chart', 90], ['plate', 120]]);
  assert.equal(shrunk(new Map([['body', 32], ['chart', 90], ['plate', 100]]), own), 1);
  assert.equal(shrunk(own, own), 0);
  assert.equal(shrunk(own, undefined), 0);
});
