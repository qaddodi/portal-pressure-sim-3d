// Print notes opens the notes' own tab in the tap itself (13 Dec 2026, Mohammad: "It loaded pictures then loaded the app again", "No notes": the figures were drawn by a second whole app
// in the app's own page). One tap opens one tab at ./?notes=<id>, apart from this one (noopener), and puts nothing over the app: the tab draws the figures (deck/figures/notes-tab.ts).
// Mounted in node with a stand-in window.
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('one tap of Print notes opens the notes tab in that tap, apart from the app, and draws nothing in the app', async () => {
  const g = globalThis as Record<string, unknown>;
  const opened: unknown[][] = [];
  const appended: unknown[] = [];
  const had = { window: g.window, document: g.document, location: g.location };
  g.location = new URL('https://x.test/app/?deck=ncph');
  const open = (...a: unknown[]) => { opened.push(a); return null; };
  g.window = Object.assign(Object.create(globalThis), { open, location: g.location, addEventListener() {}, removeEventListener() {} });
  g.document = { body: { append: (n: unknown) => { appended.push(n); } }, head: { append() {} }, getElementById: () => null, createElement: () => ({ style: {} }) };
  (g as { open?: unknown }).open = open;
  try {
    const { notes } = await import('../src/ui/talk/library.ts');
    notes('ncph');
    assert.equal(opened.length, 1, 'the tab is opened in the tap, before anything is awaited (Safari opens a tab only inside a tap)');
    assert.deepEqual(opened[0], ['https://x.test/app/?notes=ncph', '_blank', 'noopener'], 'the notes page of that talk, in a tab of its own');
    assert.equal(appended.length, 0, 'nothing is put over the app');
    notes('no-such-talk');
    assert.equal(opened.length, 1, 'a talk that is not there opens no tab');
  } finally { Object.assign(g, had); delete (g as { open?: unknown }).open; }
});
