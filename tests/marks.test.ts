// new-feature: src/ui/shell/marks.ts
// A mark stays on its layer while any holder holds it, goes with the last, and a release twice does nothing more (two dialogs up, one closing).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { holdMark } from '../src/ui/shell/marks.ts';

const layer = () => { const a = new Map<string, string>(); return { a, setAttribute: (k: string, v: string) => { a.set(k, v); }, removeAttribute: (k: string) => { a.delete(k); } } as unknown as Element & { a: Map<string, string> }; };

test('a mark is written on the layer as data-<name> and goes with its only holder', () => {
  const el = layer(), release = holdMark(el, 'dialog-up');
  assert.equal(el.a.has('data-dialog-up'), true);
  release();
  assert.equal(el.a.has('data-dialog-up'), false);
});

test('two holders keep the mark until both let go; a second release of one holder changes nothing', () => {
  const el = layer(), a = holdMark(el, 'dialog-up'), b = holdMark(el, 'dialog-up');
  a(); a();
  assert.equal(el.a.has('data-dialog-up'), true, 'the other dialog still holds it');
  b();
  assert.equal(el.a.has('data-dialog-up'), false);
});

test('marks of different names on one layer are separate', () => {
  const el = layer(), t = holdMark(el, 'treat-up'), c = holdMark(el, 'case-own');
  t();
  assert.equal(el.a.has('data-treat-up'), false);
  assert.equal(el.a.has('data-case-own'), true);
  c();
});
