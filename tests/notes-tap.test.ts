// Print notes opens its tab in the tap itself (13 Dec 2026, Mohammad: "Print notes doesn't work" after the drawn figures came in; they are held back, talk/library.ts DRAW_FIGURES):
// one tap of Print notes opens one tab at once, writes the waiting page into it and puts no sheet over the app. Mounted in node with a stand-in window.
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('one tap of Print notes opens the notes tab in that tap, with its waiting page, and no sheet over the app', async () => {
  const g = globalThis as Record<string, unknown>;
  let opened = 0, written = '';
  const appended: unknown[] = [];
  const tab = { closed: false, document: { open() {}, write(s: string) { written += s; }, close() {} }, close() {}, addEventListener() {} };
  const had = { window: g.window, document: g.document, location: g.location };
  g.location = new URL('https://x.test/app/');
  g.window = Object.assign(Object.create(globalThis), { open: () => { opened++; return tab; }, location: g.location, addEventListener() {}, removeEventListener() {} });
  g.document = { body: { append: (n: unknown) => { appended.push(n); } }, head: { append() {} }, getElementById: () => null, createElement: () => ({ style: {} }) };
  (g as { open?: unknown }).open = (g.window as { open: unknown }).open;
  try {
    const { notes } = await import('../src/ui/talk/library.ts');
    notes('ncph');
    assert.equal(opened, 1, 'the tab is opened in the tap, before anything is awaited (Safari opens a tab only inside a tap)');
    assert.ok(written.length > 0, 'the tab shows the waiting page at once');
    assert.equal(appended.length, 0, 'no figure sheet covers the app');
  } finally { Object.assign(g, had); delete (g as { open?: unknown }).open; }
});
