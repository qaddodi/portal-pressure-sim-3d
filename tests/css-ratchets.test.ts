// The three stylesheet ratchets (scripts/css-ratchets.mjs; review 3 Dec: R11 raw-space, R5 type-ladder, R4 instrument-prefix). Each has a passing and a failing source, a judge that only lets a count go down,
// and a tree-wide check that no stylesheet is above its frozen allowance (scripts/lint-raw-space.json, tests/type-ratchet.json, scripts/lint-instrument-prefix.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { rawSpaceOf, typeLadderOf, instrumentPrefixOf, ratchetCounts, judgeRatchet, lowerRatchet, RATCHET_FILES, INSTRUMENTS } from '../scripts/css-ratchets.mjs';

test('raw-space: a px padding, margin or gap off the 4px scale is counted; tokens, the scale, auto and percentages are not', () => {
  const ok = '.a { padding: var(--sp-2) var(--sp-4); margin: 0 auto; gap: 12px; padding-left: 48px; margin-top: -8px; } .b { gap: calc(var(--sp-2) + 0px); padding: 5%; margin: 0.5em; } /* padding: 7px; */ .c { top: 7px; width: 13px; }';
  assert.equal(rawSpaceOf(ok), 0);
  assert.equal(rawSpaceOf('.a { padding: 6px 10px; } .b { margin-left: -3px; } .c { gap: 5px; row-gap: 2px; } .d { padding-block: 14px; } .e { padding: 8px 9px !important; }'), 6, 'one per declaration, any side, negative, logical, important');
  assert.equal(rawSpaceOf('.a { padding: 8px 6px 8px 6px; }'), 1, 'one count for a declaration however many values are off');
  assert.equal(rawSpaceOf('.a { grid-gap: 10px; margin-inline-start: 2.5px; }'), 2);
});

test('type-ladder: px sizes, the two token ladders, off-ladder weights and tracking are counted per kind; the ladder is not', () => {
  assert.deepEqual(typeLadderOf('.a { font-size: var(--t-body); font-weight: 500; letter-spacing: var(--caps-ls); } .b { font: 600 var(--t-lab)/1.2 var(--ui); letter-spacing: 0; font-weight: inherit; } /* font-size: 13px; */'), {});
  assert.deepEqual(typeLadderOf('.a { font-size: 13px; } .b { font: 500 14px/1.3 var(--ui); } .c { font-size: calc(12px * 1.1); }'), { 'px-size': 3 });
  assert.deepEqual(typeLadderOf('.a { font-size: var(--fs-12); } .b { padding: var(--fs-14); font-size: var(--fs-14); }'), { 'fs-token': 3 });
  assert.deepEqual(typeLadderOf('.a { font-size: var(--s-body); } .b { font-size: var(--s-cap); }'), { 's-token': 2 });
  assert.deepEqual(typeLadderOf('.a { font-weight: 700; } .b { font-weight: bold; } .c { font: 450 12px var(--ui); } .d { font-weight: 400; }'), { weight: 3, 'px-size': 1 });
  assert.deepEqual(typeLadderOf('.a { letter-spacing: .02em; } .b { letter-spacing: -.015em; } .c { letter-spacing: var(--ls-tight); } .d { letter-spacing: normal; }'), { tracking: 2 });
});

test('instrument-prefix: an instrument class in a sheet outside its folder is counted; inside its folder, and other prefixes, are not', () => {
  const css = '.dop-card { top: 0; } .dop-x .dop-y, .endo-a, .ab-b, .hvpg-c, .ir-d, .rp-e, .fibroscan-f { top: 0; } .adop-z, .undo-x, .x-ab-y { top: 0; } /* .dop-gone { } */';
  assert.deepEqual(instrumentPrefixOf(css, 'src/ui/styles/app-09-tests.css'), { doppler: 3, endo: 1, abdomen: 1, ir: 2, readouts: 1, fibro: 1 });
  assert.deepEqual(instrumentPrefixOf(css, 'src/ui/tests/doppler/doppler-card.css'), { endo: 1, abdomen: 1, ir: 2, readouts: 1, fibro: 1 }, "the owner's own folder is not counted");
  assert.equal((instrumentPrefixOf(css, 'src/ui/tests/ir/copied/x.css') as Record<string, number>).ir, undefined, 'a copied sheet inside the folder belongs to it');
  assert.deepEqual(Object.keys(INSTRUMENTS), ['doppler', 'endo', 'abdomen', 'ir', 'readouts', 'fibro', 'trials']);
  // a compound counts wherever the class stands in it, and the bare root class counts too; a longer class that only starts with the prefix's letters does not
  assert.deepEqual(instrumentPrefixOf('.instrument-view.dop { top: 0; } .x.dop-y, .pz-tool .ab { top: 0; } .dopple, .abc, .ir2 { top: 0; }', 'src/ui/styles/app-06-plate.css'), { doppler: 2, abdomen: 1 });
});

test('the ratchets only go down: a sheet may not gain a hit, a new sheet may have none, fewer is a prompt to lower, lowering never raises', () => {
  assert.deepEqual(judgeRatchet({ 'src/a.css': 3 }, { 'src/a.css': 3 }).over, []);
  assert.equal(judgeRatchet({ 'src/a.css': 4 }, { 'src/a.css': 3 }).over.length, 1, 'a fourth fails');
  assert.equal(judgeRatchet({ 'src/new.css': 1 }, {}).over.length, 1, 'an unlisted sheet has an allowance of 0');
  assert.deepEqual(judgeRatchet({ 'src/a.css': { weight: 2, tracking: 1 } }, { 'src/a.css': { weight: 1, tracking: 1 } }).over.map((o: { kind: string }) => o.kind), ['weight'], 'per kind');
  assert.equal(judgeRatchet({ 'src/a.css': 1 }, { 'src/a.css': 3 }).under.length, 1);
  assert.deepEqual(lowerRatchet({ 'src/a.css': 9, 'src/b.css': 1 }, { 'src/a.css': 3, 'src/b.css': 5, 'src/gone.css': 2 }), { 'src/a.css': 3, 'src/b.css': 1 });
  assert.deepEqual(lowerRatchet({ 'src/a.css': { weight: 9 } }, { 'src/a.css': { weight: 2, tracking: 4 } }), { 'src/a.css': { weight: 2 } });
});

test('no stylesheet in src/ is above its frozen allowance for raw-space, type-ladder or instrument-prefix (the 2D sheets in styles/ and the *.copied.* sheets are judged too)', () => {
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.css') ? [`${dir}/${e.name}`] : []);
  const counts = ratchetCounts(walk('src').map((path) => ({ path, text: readFileSync(path, 'utf8') })));
  assert.ok(Object.keys(counts.type).length > 20, 'the walk found the stylesheets');
  for (const k of Object.keys(RATCHET_FILES) as Array<keyof typeof RATCHET_FILES>) {
    const allow = JSON.parse(readFileSync(RATCHET_FILES[k], 'utf8'));
    const { over } = judgeRatchet(counts[k], allow) as { over: Array<{ path: string; kind: string; count: number; allowed: number }> };
    assert.deepEqual(over, [], `${k}: ${over.map((o) => `${o.path} ${o.kind} ${o.count} > ${o.allowed}`).join(', ')}`);
  }
});
