// One owner of Esc (review 16 Dec, INT-01, INT-02): everything that opens over the page is a layer (src/ui/surface/layers.ts), and Esc closes the layer that opened last and nothing else.
// Before it, about nine listeners decided by the order they were added in: a slider's open − and + lost Esc to the card or sheet under them, and in a talk it ended the talk.
// These drive the real stack, the real dialog shell and the real slider focus rule with a fake key and a fake focus, for every pair of layers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openLayer, layerEscape, topLayer, layerIds, layerKeeps, type Layer } from '../src/ui/surface/layers.ts';
import { openDialog, dialogKey, keyIsAbove } from '../src/ui/surface/dialog-stack.ts';
import { foldWants, commitLanded } from '../src/ui/controls/slider-focus.ts';
import { decideKey, type KeyCtx } from '../src/ui/keys/keymap.ts';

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

test('a held Esc never closes a second layer or reaches the page underneath', () => {
  const log: string[] = [], l = layers(log);
  const dialog = openLayer(l.dialog), menu = openLayer(l.menu);
  layerEscape(key('Escape'), nowhere);
  menu();
  const held = key('Escape', { repeat: true });
  assert.ok(layerEscape(held, nowhere) && held.stopped);
  dialog();
  assert.deepEqual(log, ['menu:esc']);
  assert.ok(layerEscape(key('Escape', { repeat: true }), nowhere));
  assert.ok(!layerEscape(key('Escape'), nowhere));
});

test('an open popup keeps Space and page shortcuts even after a pointer press, while sliders and Search keep their own rules', () => {
  const ctx: KeyCtx = { target: 'button', tabbed: false, searchOpen: false, sheetOpen: false, talk: false, keysOn: true, cardOpen: true };
  const page = (k: string, talk = false) => decideKey({ key: k }, { ...ctx, talk, keptByLayer: keyIsAbove(k) });
  const popup = openLayer({ id: 'vessel-menu', close() {} });
  for (const k of [' ', 't', 'a', '1', 'Delete', '/', '?']) {
    assert.equal(page(k), null, k);
    assert.equal(page(k, true), null, k);
  }
  popup();
  const steps = openLayer({ id: 'slider-steps', keeps: (k) => k === 'Escape', close() {} });
  assert.equal(page(' ')?.type, 'play-pause');
  assert.equal(page('t')?.type, 'treat');
  steps();
  const search = openDialog({ id: 'search', box: () => null, cancel() {} });
  const toggle = (repeat: boolean) => decideKey({ key: 'k', ctrlKey: true, repeat }, { ...ctx, target: 'text', searchOpen: true, keptByLayer: keyIsAbove('k') });
  assert.equal(toggle(false)?.type, 'search-toggle');
  assert.deepEqual(toggle(true), { type: 'ignore', prevent: true });
  search();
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

// ── Esc and Back over a talk (16 Dec): what is over the page closes before the talk ends or goes back a slide ──
import { isOver } from '../src/ui/keys/escape.ts';
import { talkHistory } from '../src/ui/shell/talk-history.ts';

test('what is over the page: a dialog, a menu or panel, the Tests and Treat cards, and in free play a selected structure; in a talk a selection, the sinusoid and a toast are the slide\'s', () => {
  for (const step of ['dialog', 'sheet', 'tests-focus', 'tests', 'treat'] as const) assert.ok(isOver(step, true) && isOver(step, false), step);
  assert.ok(isOver('selection', false) && !isOver('selection', true));
  for (const step of ['sinusoid', 'toast', 'talk', null] as const) assert.ok(!isOver(step, true) && !isOver(step, false), String(step));
});

/** A browser history that fires popstate for the entry it drops, like the real one (a Back is async there; here it is at once, which is the harder order for the wiring). */
function fakeBrowser() {
  const stack: unknown[] = [null], fire: (() => void)[] = [];
  const history = { get state() { return stack[stack.length - 1]; }, pushState(s: unknown) { stack.push(s); }, back() { if (stack.length > 1) { stack.pop(); fire.forEach((f) => f()); } } } as unknown as Pick<History, 'pushState' | 'back' | 'state'>;
  return { stack, history, listen: (f: () => void) => { fire.push(f); return () => {}; }, href: () => '/x' };
}

test('Back with something over the page closes it and keeps the talk where it is; Back with nothing over goes back a slide; the entry is held only while something is up', () => {
  const b = fakeBrowser();
  let on = false, over = 0, slide = 5; const closed: string[] = [];
  const h = talkHistory(b, { on: () => on, back: () => { slide--; }, clean() {}, over: () => over > 0, closeOver: () => { over--; closed.push('over'); } });
  // free play: a menu opens: one entry; it closes by itself: the entry goes
  over = 1; h.sync(); assert.equal(b.stack.length, 2, 'a menu is up: one entry');
  over = 2; h.sync(); assert.equal(b.stack.length, 2, 'two things up: still one entry');
  b.history.back(); assert.deepEqual(closed, ['over'], 'Back closes the top one'); assert.equal(b.stack.length, 2, 'one thing is still up: the entry is put back');
  b.history.back(); assert.deepEqual(closed, ['over', 'over']); assert.equal(b.stack.length, 1, 'nothing is up: no entry; Back did not leave the app');
  over = 1; h.sync(); over = 0; h.sync(); assert.equal(b.stack.length, 1, 'closed another way (Esc, a tap): the entry is taken off');
  // a talk with a menu over it
  on = true; h.sync(); assert.equal(b.stack.length, 2, 'the talk\'s entry');
  over = 1; h.sync(); assert.equal(b.stack.length, 3, 'and the menu\'s');
  b.history.back(); assert.equal(slide, 5, 'the menu closes; the slide stays'); assert.deepEqual(closed.slice(2), ['over']);
  b.history.back(); assert.equal(slide, 4, 'nothing over now: back one slide');
  assert.ok(b.stack.length >= 2, 'the talk\'s entry is back');
  // the menu closes by Esc while the talk's entry is above it: nothing of it is left to cut
  over = 1; h.sync(); over = 0; h.sync();
  b.history.back(); assert.equal(slide, 3, 'Back lands on the spent entry or the talk\'s, and still means one slide back');
  // the talk ends: its entries go, nothing moves back a slide
  on = false; h.sync(); assert.equal(b.stack.length, 1, 'no talk, nothing over: no entry left'); assert.equal(slide, 3);
  h.off();
});

test('a real browser\'s Back is asynchronous: an entry wanted again before it has come is pushed after it, never cut by it', async () => {
  const stack: unknown[] = [null], fire: (() => void)[] = [];
  const history = { get state() { return stack[stack.length - 1]; }, pushState(s: unknown) { stack.push(s); },
    back() { queueMicrotask(() => { if (stack.length > 1) { stack.pop(); fire.forEach((f) => f()); } }); } } as unknown as Pick<History, 'pushState' | 'back' | 'state'>;
  let over = 0;
  const h = talkHistory({ history, listen: (f) => { fire.push(f); return () => {}; }, href: () => '/x' }, { on: () => false, back() {}, clean() {}, over: () => over > 0, closeOver: () => { over = 0; } });
  over = 1; h.sync(); assert.equal(stack.length, 2);
  over = 0; h.sync();                       // closed: its Back is asked for, not here yet
  over = 1; h.sync();                       // opened again at once
  assert.equal(stack.length, 2, 'nothing is pushed while the Back is on its way');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(stack.length, 2, 'the Back came, and the entry for the new one is there');
  h.off();
});
