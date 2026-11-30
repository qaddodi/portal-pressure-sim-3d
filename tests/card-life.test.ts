// The page's own reading of a card's size after it showed (cards/card-life.ts): a landed card keeps its height until the screen changes. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newLife, stepLife, lifeFindings, clearLife, type CardRead } from '../src/ui/cards/card-life.ts';

const A = {}, B = {};
const r = (el: unknown, h: number, o: Partial<CardRead> = {}): CardRead => ({ el, card: 'teach', slot: 'words', phase: 'in', h, vp: '390x844', tucked: false, ...o });

test('a card that keeps its height through its whole life is not a finding, whatever happens to its neighbour', () => {
  const l = newLife();
  stepLife(l, [r(A, 300, { phase: 'wait' })]);
  stepLife(l, [r(A, 300), r(B, 220, { slot: 'data', card: 'ladder' })]);
  stepLife(l, [r(A, 300), r(B, 220, { slot: 'data', card: 'ladder' })]);
  stepLife(l, [r(A, 300.6), r(B, 221, { slot: 'data', card: 'ladder' })]);
  assert.deepEqual(lifeFindings(l), []);
});

test('a card that grows or shrinks after it showed is a failing finding that names the card and both heights', () => {
  const l = newLife();
  stepLife(l, [r(A, 300)]); stepLife(l, [r(A, 330)]); stepLife(l, [r(A, 310)]);
  const f = lifeFindings(l);
  assert.equal(f.length, 2);
  assert.ok(f.every((x) => x.kind === 'card-size-changed' && x.sev === 'fail'));
  assert.match(f[0]!.what, /300 px to 330 px/);
  clearLife(l);
  assert.deepEqual(lifeFindings(l), []);
});

test('a real change of screen, a tucked card, and a card leaving are not changes', () => {
  const l = newLife();
  stepLife(l, [r(A, 300)]);
  stepLife(l, [r(A, 260, { vp: '844x390' })]);
  stepLife(l, [r(A, 90, { tucked: true })]);
  stepLife(l, [r(A, 260, { vp: '844x390' })]);
  stepLife(l, [r(A, 120, { phase: 'out', vp: '844x390' })]);
  assert.deepEqual(lifeFindings(l), []);
});

test('a card still waiting (hidden) is not read: its first height is the one it shows at', () => {
  const l = newLife();
  stepLife(l, [r(A, 120, { phase: 'wait' })]); stepLife(l, [r(A, 340, { phase: 'wait' })]); stepLife(l, [r(A, 340)]);
  assert.deepEqual(lifeFindings(l), []);
});

test('the audit reads every frame and reports what the reader found', () => {
  const app = readFileSync('src/ui/debug/audit/app.ts', 'utf8');
  assert.match(app, /lifeFindings\(life\)/);
  assert.match(app, /clearLife\(life\)/);
  assert.match(app, /readLife\(\); \}, sampleRealMs/, 'read on the audit\'s own sampling timer, never a frame callback of its own');
});
