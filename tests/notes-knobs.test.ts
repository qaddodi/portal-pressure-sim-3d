// The sheet builder lays a version of a sheet only when it can differ from one already laid (notes-knobs.ts): the rule, and that it sees every knob a version has.
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { recipeFrom } from '../src/ui/deck/notes-recipe.ts';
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

test('the loading sheet\'s page 1: a talk that has one has its layout recorded, its places hold no picture, and a drawn figure takes its place without moving the words', async () => {
  const { bare, placed } = await import('../src/ui/deck/figures/first-page.ts');
  const { talks } = (await import('../src/ui/deck/notes-recipes.json', { with: { type: 'json' } })).default as unknown as { talks: Record<string, { sheets: unknown[] }> }; // lint-ok unsafe-cast: the recorder's own file
  const dir = new URL('../src/ui/deck/first-pages/', import.meta.url), files = readdirSync(dir);
  assert.ok(files.length > 0);
  for (const f of files) {
    const id = f.replace('.json', ''), r = JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as { words: string; pages: number; figs: Record<string, string> };
    // (a last sheet that holds a line or two is pulled back into the one before it once laid: notes-end.ts pullBack)
    assert.ok([0, 1].includes((talks[id]?.sheets.length ?? 0) - r.pages), `${id}: "${r.pages} pages" is the recorded layout's`);
    for (const [k, svg] of Object.entries(r.figs)) assert.ok(svg.startsWith('<svg data-bare=""') && !/data:image\/(jpeg|png|webp)/.test(svg), `${id} ${k}: a place with no picture in it`);
  }
  const real = '<svg viewBox="0 0 8 9" data-wrap="1,2"><image href="data:image/jpeg;base64,AAAA"/><text>PV 12</text></svg>', rec = bare('<svg viewBox="0 0 8 8" data-wrap="1,1"><image href="data:image/jpeg;base64,BB"/><text>PV</text></svg>');
  assert.match(rec, /^<svg data-bare="" viewBox="0 0 8 8" data-wrap="1,1"><image href="data:image\/gif/);
  assert.equal(placed(rec, real), '<svg viewBox="0 0 8 8" data-wrap="1,1"><image href="data:image/jpeg;base64,AAAA"/><text>PV 12</text></svg>');
});

test('a laying with its words waiting is recorded so, and replays the same', () => {
  assert.equal(recipeFrom({ twoLine: true, fired: 0, score: 0, wait: true }, false, []).rule.wait, true);
});
