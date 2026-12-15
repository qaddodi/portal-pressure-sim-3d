// Print notes makes the notes as a PDF in the background while the app stays in front (15 Dec 2026, Mohammad: "App, progress indicator on the menu but can still continue using the app
// otherwise, then new tab opens once loading successful"; src/ui/deck/notes-bg.ts, tests/notes-bg.test.ts). A page that cannot make the frame opens them in a tab of their own, in the tap
// (14 Dec: ./?notes=<id>&tab), and a browser that blocks that tab leaves the app for the notes in this tab (./?notes=<id>, with a way back). Mounted in node with a stand-in window.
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

test('Print notes makes the notes in the background in a frame of the app (15 Dec 2026, Mohammad: "can still continue using the app"): no tab opens at the tap and the app stays where it is', async () => {
  const opened: string[] = [], frames: { src: string }[] = [];
  const s = stand((u) => { opened.push(u); return {}; });
  const g = globalThis as Record<string, unknown>;
  (g.document as { createElement: unknown }).createElement = () => { const f = { style: {}, src: '', setAttribute() {}, removeAttribute() {}, remove() {} }; frames.push(f); return f; };
  try {
    const { notes } = await import('../src/ui/talk/library.ts');
    notes('ncph', 'Non-cirrhotic portal hypertension');
    assert.deepEqual(frames.map((f) => f.src), ['https://x.test/app/?notes=ncph&bg']);
    assert.deepEqual(opened, [], 'the tab opens when the PDF is ready (tests/notes-bg.test.ts), not at the tap');
    assert.equal(s.went.length, 0, 'the app stays where it was');
    notes('no-such-talk');
    assert.equal(frames.length, 1, 'a talk that is not there makes nothing');
  } finally { s.restore(); (await import('../src/ui/deck/notes-bg.ts')).stopNotesBuild(); }
});

test('a page that cannot make the frame opens the notes in a tab of their own, in the tap, as before; one whose tab is blocked leaves the app for the notes in this tab, with a way back', async () => {
  const opened: string[] = [], tab = { opener: {} as unknown };
  const s = stand((u) => { opened.push(u); return tab; });
  const g = globalThis as Record<string, unknown>;
  (g.document as { createElement: unknown }).createElement = () => { throw new Error('no frames here'); };
  try {
    const { notes } = await import('../src/ui/talk/library.ts');
    notes('varices');
    assert.deepEqual(opened, ['https://x.test/app/?notes=varices&tab']);
    assert.equal(tab.opener, null, 'cut from the app');
  } finally { s.restore(); }
  const b = stand(() => null);
  (g.document as { createElement: unknown }).createElement = () => { throw new Error('no frames here'); };
  try {
    const { notes } = await import('../src/ui/talk/library.ts');
    notes('ncph');
    assert.deepEqual(b.went, ['https://x.test/app/?notes=ncph'], 'the same-tab page, which has its way back to the app');
  } finally { b.restore(); }
});
