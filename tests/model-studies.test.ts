// new-feature: src/ui/validation
// The model against published studies: the page says the ledger's own numbers and verdicts, misses included, and names no guideline but Baveno VIII.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ledger from '../src/ui/validation/ledger.json' with { type: 'json' };
import { num, publishedWords, verdict, scale, tally, inGroup, EXPECT, type Row } from '../src/ui/validation/words.ts';
import { ROWS, WRONG, WAYS } from '../src/ui/validation/data.ts';
import { ABOUT, type Node } from '../src/ui/shell/about.ts';

const row = (id: string): Row => ROWS.find((r) => r.id === id)!;

test('every ledger row is on the page, in one of the four counts', () => {
  const t = tally(ROWS);
  assert.equal(t.ok + t.near + t.out + t.none, ledger.rows.length);
  assert.equal(ROWS.filter((r) => inGroup(r, 'outside')).length, t.out);
  assert.equal(WAYS.ok + WAYS.wrong + WAYS.unjudged, WAYS.total);
  assert.equal(WRONG.length, WAYS.wrong);
  for (const r of ROWS) assert.equal(!!scale(r), r.model != null && (r.pub.lo ?? r.pub.hi ?? r.pub.mean) != null, r.id);
});

test('every miss names its study, and the page names no guideline but Baveno VIII', () => {
  for (const r of ROWS) assert.ok(r.study.name, r.id);
  for (const w of WRONG) assert.ok(w.studies.length && EXPECT[w.expect], w.id);
  assert.ok(ROWS.some((r) => r.study.url?.includes('pubmed.ncbi.nlm.nih.gov')));
  assert.doesNotMatch(JSON.stringify(ledger), /\b(AASLD|EASL|WSACS|Baveno (?:IV|V|VI|VII))\b/);
});

test('numbers and verdicts read as a physician would say them', () => {
  assert.equal(num(-14.66, true), '−14.7');
  assert.equal(num(0.09, true), '+0.09');
  assert.equal(num(6.01), '6');
  assert.equal(num(496.7), '497');
  assert.equal(verdict(row('nsbb.prop.azy.bosch')), 'smaller fall');
  assert.equal(verdict(row('rest.ra.bosch')), 'above');
  assert.equal(publishedWords(row('rest.hvpg.csph.predesci')), '14.8 (95% CI 14 to 16)');
  assert.equal(publishedWords(row('rest.hvpg.csph')), 'at least 10');
});

test('About leads to it from Validation targets', () => {
  const find = (n: Node | string): boolean => typeof n !== 'string' && (n.t === 'studies-row' || (n.k ?? []).some(find));
  assert.ok(find(ABOUT.body));
});
