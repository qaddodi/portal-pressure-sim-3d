// Print notes with figures (13 Dec 2026, Mohammad: "I need figures in the notes as you mocked"): the first tap puts the figure sheet over THIS app (its own walk draws them, deck/figures/in-app.ts;
// a second copy of the app made his iPhone load the page again) and opens no tab yet: the tab opens on Open the notes, in that tap. Mounted in node with a stand-in window.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeEl } from './fr-fake-dom.ts';

test('the first tap of Print notes puts the figure sheet over the app and opens no tab yet', async () => {
  const g = globalThis as Record<string, unknown>;
  let opened = 0;
  const had = { window: g.window, document: g.document, location: g.location };
  const html = new FakeEl('html'), head = new FakeEl('head'), body = new FakeEl('body');
  html.root = true; html.append(head, body);
  g.location = new URL('https://x.test/app/');
  const open = () => { opened++; return null; };
  g.window = Object.assign(Object.create(globalThis), { open, location: g.location, addEventListener() {}, removeEventListener() {} });
  g.document = { head, body, documentElement: html, getElementById: () => null, createElement: (t: string) => new FakeEl(t) };
  (g as { open?: unknown }).open = open;
  try {
    const { notes } = await import('../src/ui/talk/library.ts');
    notes('ncph');
    for (let i = 0; i < 200 && !body.querySelector('.nf-sheet'); i++) await new Promise((r) => setTimeout(r, 10));
    assert.ok(body.querySelector('.nf-sheet'), 'the figure sheet covers the app');
    assert.equal(body.querySelector('iframe'), null, 'with no second copy of the app');
    assert.equal(opened, 0, 'no tab yet: it opens on Open the notes');
  } finally { Object.assign(g, had); delete (g as { open?: unknown }).open; }
});
