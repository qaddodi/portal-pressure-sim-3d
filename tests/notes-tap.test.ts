// Print notes opens the notes in a tab of their own (14 Dec 2026, Mohammad: "when I click print note, it should open a new tab, and load the note"): ./?notes=<id>&tab, opened in the tap
// (the only place a browser lets a tab open), whether or not this device kept the figures; the app stays as it was in the tab behind. A browser that blocks the tab leaves the app for the notes
// in this tab (./?notes=<id>, with a way back), as before. Mounted in node with a stand-in window.
import { test } from 'node:test';
import assert from 'node:assert/strict';

function stand(open: (u: string) => unknown) {
  const g = globalThis as Record<string, unknown>;
  const went: string[] = [];
  const had = { window: g.window, document: g.document, location: g.location };
  const loc = Object.assign(new URL('https://x.test/app/?deck=ncph'), { replace: (u: string) => { went.push(u); } });
  g.location = loc;
  g.window = Object.assign(Object.create(globalThis), { open, location: loc, addEventListener() {}, removeEventListener() {} });
  g.document = { body: { append() {} }, head: { append() {} }, getElementById: () => null, createElement: () => ({ style: {} }) };
  return { went, restore: () => { Object.assign(g, had); } };
}

test('Print notes opens the talk\'s notes in a new tab, in the tap, cut from the app, and leaves the app where it is', async () => {
  const opened: string[] = [], tab = { opener: {} as unknown };
  const s = stand((u) => { opened.push(u); return tab; });
  try {
    const { notes } = await import('../src/ui/talk/library.ts');
    notes('ncph');
    assert.deepEqual(opened, ['https://x.test/app/?notes=ncph&tab'], 'a tab, whatever this device kept');
    assert.equal(tab.opener, null, 'cut from the app');
    assert.equal(s.went.length, 0, 'the app stays where it was');
    notes('varices');
    assert.deepEqual(opened.at(-1), 'https://x.test/app/?notes=varices&tab', 'every talk, the same');
    notes('no-such-talk');
    assert.equal(opened.length, 2, 'a talk that is not there goes nowhere');
  } finally { s.restore(); }
});

test('a browser that blocks the new tab leaves the app for the notes in this tab, with a way back', async () => {
  const s = stand(() => null);
  try {
    const { notes } = await import('../src/ui/talk/library.ts');
    notes('ncph');
    assert.deepEqual(s.went, ['https://x.test/app/?notes=ncph'], 'the same-tab page, which has its way back to the app');
  } finally { s.restore(); }
});
