// The notes window mounts and behaves (12 Dec 2026 outside review, M8 and L4), in node with the small stand-in DOM: a good state from the talk draws the slide; a malformed one changes nothing (the last notes
// stay); the slide position is the one live status and the clock is a timer that is not announced.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeEl } from './fr-fake-dom.ts';

test('the notes window draws a good state, ignores a malformed one, and keeps its clock out of the live region', async () => {
  const html = new FakeEl('html'), rootEl = new FakeEl('div'), head = new FakeEl('head');
  rootEl.root = true;
  Object.assign(html, { style: { removeProperty() {}, setProperty() {} } });
  const sid = 'pvmount0123456789abc';
  Object.assign(globalThis, {
    document: { documentElement: html, head, title: '', getElementById: (id: string) => (id === 'root' ? rootEl : null), createElement: (t: string) => new FakeEl(t), hidden: false, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {} },
    window: Object.assign(globalThis, { matchMedia: () => ({ matches: true }), addEventListener() {}, removeEventListener() {} }),
    location: { search: `?presenter-view=${sid}`, href: 'https://x.test/?presenter-view=' + sid },
  });
  const { run } = await import('../src/ui/deck/presenter-window.ts');
  const { channelOf, PROTOCOL } = await import('../src/ui/deck/from2d/presenter-view.js');
  run();
  const mid = rootEl.querySelector('.pv-mid')!, top = rootEl.querySelector('.pv-top')!;
  assert.ok(mid && top, 'the window is built');
  const out = top.querySelector('output')!;
  assert.equal(out.getAttribute('role'), 'timer'); assert.equal(out.getAttribute('aria-live'), 'off');
  assert.equal(top.getAttribute('role'), null, 'the whole top line is no live region any more');
  assert.equal(top.children[0]!.getAttribute('role'), 'status', 'the slide position is the status');
  const tx = new BroadcastChannel(channelOf(sid));
  const state = { v: PROTOCOL, sid, t: 'state', deck: { id: 'd', title: 'A deck', n: 5, minutes: 10 }, i: 1, beat: 0, beats: 1, cur: { title: 'Second', say: 'Say the second' }, next: { title: 'Third' }, talk0: Date.now() - 65000, slide0: Date.now() };
  tx.postMessage(state);
  await new Promise((r) => setTimeout(r, 80));
  assert.match(mid.textContent, /Say the second/, 'a good state is drawn');
  tx.postMessage({ ...state, i: 99, cur: undefined });
  tx.postMessage({ ...state, deck: undefined });
  await new Promise((r) => setTimeout(r, 80));
  assert.match(mid.textContent, /Say the second/, 'a malformed state leaves the last notes as they were');
  tx.close();
});
