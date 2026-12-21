// new-feature: docs/approved/search.md
// Search answers first (owner's pick B, 21 Dec): typos, abbreviations, slide titles, a size it can really place, and a time it can really move.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { find, rowsOf, parse, MAX_DAYS } from '../src/ui/search/match.ts';
import { said } from '../src/ui/search/say.ts';
import { SLIDES } from '../src/ui/search/slides.generated.ts';
import { defaultParams } from '../src/engine/hales/portal/scenario.js';

const started: unknown[][] = [];
async function commands() {
  (await import('../src/engine/store.ts')).setParams(defaultParams());
  const { buildCommands } = await import('../src/ui/search/commands.ts');
  return buildCommands((...a) => { started.push(a); }, SLIDES);
}

test('the slide titles Search finds are current with the decks', () => {
  execFileSync(process.execPath, ['scripts/gen-search-slides.mjs', '--check'], { stdio: 'pipe' });
  assert.ok(SLIDES.length > 400);
});

test('the best answer says what Enter will really do: tips 20 places 12 mm and says so', async () => {
  const cmds = await commands();
  const { hits } = find(cmds, 'tips 20');
  assert.equal(hits[0]!.c.title, 'TIPS');
  const s = said(hits[0]!.c, hits[0]!.num, { tips: { on: false } });
  assert.match(s.say, /12 mm TIPS/);
  assert.match(s.sub, /so 20 becomes 12/);
  assert.equal(said(hits[0]!.c, 8, { tips: { on: true, d: 10 } }).say, 'Make the TIPS 8 mm');
});

test('a time phrase moves exactly that far, and only time rows stand beside it', async () => {
  const cmds = await commands();
  assert.equal(parse('+3 months').days, 90);
  assert.equal(parse('in 2 weeks').days, 14);
  assert.equal(parse('+50 years').days, MAX_DAYS);
  const { hits } = find(cmds, 'in 2 weeks');
  assert.ok(hits[0]!.c.time);
  assert.ok(hits.every((h) => h.c.group === 'Time'));
});

test('typos and abbreviations find the thing meant', async () => {
  const cmds = await commands();
  const tisp = find(cmds, 'tisp');
  assert.equal(tisp.hits[0]!.c.title, 'TIPS');
  assert.ok(tisp.typo);
  assert.equal(find(cmds, 'pv').hits[0]!.c.title, 'Portal vein');
  assert.equal(find(cmds, 'narrow pv 50').hits[0]!.c.title, 'Narrow the portal vein');
  const nsbb = find(cmds, 'nsbb').hits.slice(0, 2).map((h) => h.c.title).sort();
  assert.deepEqual(nsbb, ['Carvedilol', 'Propranolol']);
  assert.equal(find(cmds, 'tips').typo, false);
});

test('a slide is found by its title and Enter opens its talk at that slide', async () => {
  const cmds = await commands();
  const hit = find(cmds, 'saag').hits.find((h) => h.c.slide);
  assert.ok(hit, 'a SAAG slide is found');
  started.length = 0;
  hit!.c.run(null);
  assert.deepEqual(started[0], [hit!.c.slide!.deck, hit!.c.slide!.at, hit!.c.slide!.id]);
});

test('a drug that is given says Stop, never a silent toggle', async () => {
  const cmds = await commands();
  const c = cmds.find((x) => x.title === 'Carvedilol')!;
  assert.match(said(c, null, { drugs: { carvedilol: true } }).say, /^Stop/);
  assert.match(said(c, null, { drugs: {} }).say, /^Start/);
});

test('rows: the best answer first, then each kind named once, the rest folded into a more row', async () => {
  const cmds = await commands();
  const rows = rowsOf(find(cmds, 'portal').hits, 2);
  assert.equal(rows[0]!.kind, 'hit');
  assert.ok(rows[0]!.kind === 'hit' && rows[0]!.best);
  const heads = rows.filter((r) => r.head).map((r) => r.head);
  assert.equal(new Set(heads).size, heads.length, 'each kind is named once');
  assert.ok(rows.some((r) => r.kind === 'more'));
});
