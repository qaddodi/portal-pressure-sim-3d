// One owner of Esc (review 16 Dec, INT-01, INT-02): everything that opens over the page is a layer (src/ui/surface/layers.ts), and Esc closes the layer that opened last and nothing else.
// Before it, about nine listeners decided by the order they were added in: a slider's open − and + lost Esc to the card or sheet under them, and in a talk it ended the talk.
// These drive the real stack, the real dialog shell and the real slider focus rule with a fake key and a fake focus, for every pair of layers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openLayer, layerEscape, topLayer, layerIds, layerKeeps, type Layer } from '../src/ui/surface/layers.ts';
import { openDialog, dialogKey, keyIsAbove } from '../src/ui/surface/dialog-stack.ts';
import { foldWants, commitLanded } from '../src/ui/controls/slider-focus.ts';

const key = (k: string, extra: Record<string, unknown> = {}) => { const e = { key: k, ...extra, prevented: false, stopped: false, preventDefault() { e.prevented = true; }, stopImmediatePropagation() { e.stopped = true; } }; return e; };
const nowhere = { activeElement: null };
/** A node that contains the nodes it is told of: all `contains` needs. */
const box = (...inside: unknown[]) => ({ contains: (n: unknown) => inside.includes(n) }) as unknown as Element;

function layers(log: string[]) {
  const mk = (id: string, extra: Partial<Layer> = {}): Layer => ({ id, close: (by) => log.push(`${id}:${by}`), ...extra });
  return {
    dialog: mk('dialog'), menu: mk('menu'), steps: mk('steps', { keeps: (k) => k === 'Escape' }), shunt: mk('shunt', { keeps: (k) => k === 'Escape' }),
  };
}

test('Esc closes only the layer on top, for every pair of layers, and the key goes no further', () => {
  const names = ['dialog', 'menu', 'steps', 'shunt'] as const;
  for (const a of names) for (const b of names) {
    if (a === b) continue;
    const log: string[] = [], L = layers(log);
    const offA = openLayer(L[a]), offB = openLayer(L[b]);
    assert.deepEqual(layerIds(), [a, b]);
    const e = key('Escape');
    assert.ok(layerEscape(e, nowhere), `${a} then ${b}: a layer took the key`);
    assert.ok(e.prevented && e.stopped, 'the key goes no further: not the other layer, not the talk, not the page');
    assert.deepEqual(log, [`${b}:esc`], `${a} then ${b}: only the one opened last closes`);
    offB();
    assert.ok(layerEscape(key('Escape'), nowhere));
    assert.deepEqual(log, [`${b}:esc`, `${a}:esc`], 'the next Esc closes the one under it');
    offA();
    const none = key('Escape');
    assert.ok(!layerEscape(none, nowhere) && !none.prevented && !none.stopped, 'with none up the key is the page\'s and the talk\'s');
    assert.deepEqual(layerIds(), []);
  }
});

test('a layer opened over a dialog gets Esc before it (a slider\'s − and + inside a dialog fold first); keys other than Esc are not routed', () => {
  const log: string[] = [];
  const offD = openDialog({ id: 'about', box: () => null, cancel: (by) => log.push(`about:${by}`) });
  const offS = openLayer({ id: 'steps', keeps: (k) => k === 'Escape', close: (by) => log.push(`steps:${by}`) });
  assert.ok(dialogKey(key('Escape'), nowhere));
  assert.deepEqual(log, ['steps:esc'], 'the slider\'s steps fold; the dialog stays');
  offS();
  assert.ok(dialogKey(key('Escape'), nowhere));
  assert.deepEqual(log, ['steps:esc', 'about:esc'], 'then the dialog');
  const arrow = key('ArrowRight');
  assert.ok(!layerEscape(arrow, nowhere) && !arrow.prevented);
  offD();
  assert.equal(topLayer(nowhere), null);
});

test('an input method that is composing keeps its Esc', () => {
  const log: string[] = [], off = openLayer({ id: 'menu', close: () => log.push('x') });
  assert.ok(!layerEscape(key('Escape', { isComposing: true }), nowhere));
  assert.deepEqual(log, []);
  off();
});

test('a layer that is Esc\'s only while the focus is in it is passed over elsewhere, and the one under it gets the key', () => {
  const log: string[] = [], inRow = {}, elsewhere = {};
  const offA = openLayer({ id: 'menu', close: () => log.push('menu') });
  const offB = openLayer({ id: 'row', within: () => box(inRow), close: () => log.push('row') });
  assert.ok(layerEscape(key('Escape'), { activeElement: inRow as Element })); assert.deepEqual(log, ['row']);
  assert.ok(layerEscape(key('Escape'), { activeElement: elsewhere as Element })); assert.deepEqual(log, ['row', 'menu'], 'focus elsewhere: the row is passed over');
  assert.ok(layerKeeps('Escape'));
  offB(); offA();
  assert.ok(!layerKeeps('Escape'));
});

test('the talk\'s question: a popup keeps every key, a slider\'s open − and + only Esc, and with nothing up the talk takes them all', () => {
  assert.ok(!keyIsAbove('Escape') && !keyIsAbove('ArrowRight'));
  const offP = openLayer({ id: 'menu', close() {} });
  assert.ok(keyIsAbove('Escape') && keyIsAbove('ArrowRight') && keyIsAbove('Home'));
  offP();
  const offS = openLayer({ id: 'steps', keeps: (k) => k === 'Escape', close() {} });
  assert.ok(keyIsAbove('Escape') && !keyIsAbove('ArrowRight'));
  offS();
  assert.ok(!keyIsAbove('Escape'));
});

test('slider focus (INT-02): Esc or focus on − or + folds back to the range, after the commit; a tap or the timer leaves focus where it is; a What if lets go of focus', () => {
  assert.equal(foldWants('esc', false, false), 'range', 'Esc from anywhere in the row (Safari leaves the page focused after a tap)');
  assert.equal(foldWants('idle', true, false), 'range', 'the timer folds under a focused − or +: the focus would fall to the page');
  assert.equal(foldWants('tap', true, false), 'range');
  assert.equal(foldWants('idle', false, false), null, 'the timer with focus elsewhere does not steal it');
  assert.equal(foldWants('tap', false, false), null);
  assert.equal(foldWants('esc', true, true), null, 'a row that lets go of focus for the deck\'s arrows');
  // focus before the commit lands on an inert node: the wish waits for it
  assert.ok(!commitLanded('steps', false), 'opening: the steps are still inert');
  assert.ok(commitLanded('steps', true));
  assert.ok(!commitLanded('range', true), 'folding: the range is still inert');
  assert.ok(commitLanded('range', false));
  assert.ok(!commitLanded(null, true) && !commitLanded(null, false));
});
