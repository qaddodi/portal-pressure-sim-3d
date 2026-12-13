// Print notes leaves the app for the notes page in the same tab (13 Dec 2026, Mohammad: "When drawing the notes the figures render Mac size so the notes are always good anywhere I open them";
// a second copy of the app beside the first made his iPhone load the page again). One tap replaces the app with ./?notes=<id> (deck/figures/notes-page.ts): no tab, nothing kept behind.
// Mounted in node with a stand-in window.
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Print notes replaces the app with the notes page of that talk, and opens no tab', async () => {
  const g = globalThis as Record<string, unknown>;
  const went: string[] = [];
  let opened = 0;
  const had = { window: g.window, document: g.document, location: g.location };
  const loc = Object.assign(new URL('https://x.test/app/?deck=ncph'), { replace: (u: string) => { went.push(u); } });
  g.location = loc;
  const open = () => { opened++; return null; };
  g.window = Object.assign(Object.create(globalThis), { open, location: loc, addEventListener() {}, removeEventListener() {} });
  g.document = { body: { append() {} }, head: { append() {} }, getElementById: () => null, createElement: () => ({ style: {} }) };
  (g as { open?: unknown }).open = open;
  try {
    const { notes } = await import('../src/ui/talk/library.ts');
    notes('ncph');
    assert.deepEqual(went, ['https://x.test/app/?notes=ncph'], 'the app is replaced, in the tap, by the notes page');
    assert.equal(opened, 0, 'no tab');
    notes('no-such-talk');
    assert.equal(went.length, 1, 'a talk that is not there goes nowhere');
  } finally { Object.assign(g, had); delete (g as { open?: unknown }).open; }
});
