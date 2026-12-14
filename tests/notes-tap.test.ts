// Print notes leaves the app for the notes page in the same tab (13 Dec 2026, Mohammad: "When drawing the notes the figures render Mac size so the notes are always good anywhere I open them";
// a second copy of the app beside the first made his iPhone load the page again). One tap replaces the app with ./?notes=<id> (deck/figures/notes-page.ts): no tab, nothing kept behind.
// A talk whose figures this device kept for this build (deck/figures/keep.ts; 14 Dec, "loads everything fast in a new tab") has nothing to draw and starts no app: its notes open in a tab.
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

test('Print notes of a talk whose figures are kept on this device opens them in a tab of their own, the app left as it is', async () => {
  const g = globalThis as Record<string, unknown>;
  const went: string[] = [], opened: string[] = [];
  const had = { window: g.window, document: g.document, location: g.location, indexedDB: g.indexedDB };
  const loc = Object.assign(new URL('https://x.test/app/?deck=ncph'), { replace: (u: string) => { went.push(u); } });
  g.location = loc;
  const tab = { opener: {} as unknown };
  const open = (u: string) => { opened.push(u); return tab; };
  g.window = Object.assign(Object.create(globalThis), { open, location: loc, addEventListener() {}, removeEventListener() {} });
  g.document = { body: { append() {} }, head: { append() {} }, getElementById: () => null, createElement: () => ({ style: {} }) };
  const req = <T>(v: T) => { const q: { result: T; onsuccess?: () => void } = { result: v }; setTimeout(() => q.onsuccess?.(), 0); return q; };
  const db = { close() {}, transaction: () => ({ objectStore: () => ({ getKey: (k: string) => req(k === 'b@1|ncph|' ? k : undefined) }) }) };
  g.indexedDB = { open: () => req(db) };
  const { setKeepBuild } = await import('../src/ui/deck/figures/keep.ts');
  setKeepBuild('b@1');
  try {
    const { notes, primeNotes } = await import('../src/ui/talk/library.ts');
    primeNotes('ncph');
    for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0));
    notes('ncph');
    assert.deepEqual(opened, ['https://x.test/app/?notes=ncph&tab'], 'a tab, in the tap');
    assert.equal(tab.opener, null, 'cut from the app');
    assert.equal(went.length, 0, 'the app stays where it was');
    notes('varices');
    assert.deepEqual(went, ['https://x.test/app/?notes=varices'], 'a talk with nothing kept leaves the app in this tab, as before');
  } finally { setKeepBuild(null); Object.assign(g, had); }
});
