// Print notes makes the PDF in the background while the app stays in front (15 Dec 2026, Mohammad: "App, progress indicator on the menu but can still continue using the app otherwise, then new
// tab opens once loading successful"). src/ui/deck/notes-bg.ts (the app's side), figures/notes-page.ts `&bg` (the frame's side).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildNotesInBackground, useNotesBuild, BG_WORDS } from '../src/ui/deck/notes-bg.ts';
import { useShell } from '../src/ui/shell/store.ts';

/** A page with the app: a body that takes a frame, a window that hears messages and opens tabs (or has them blocked), no service worker (so the PDF is a blob address of the app's page). */
function app(o: { blocked?: boolean } = {}) {
  const listeners = new Set<(e: MessageEvent) => void>(), opened: string[] = [], frames: { src: string; removed: boolean; contentWindow: object }[] = [];
  const win = {
    location: { href: 'https://x.test/app/', origin: 'https://x.test' }, navigator: {}, caches: undefined,
    addEventListener: (_t: string, f: (e: MessageEvent) => void) => { listeners.add(f); }, removeEventListener: (_t: string, f: (e: MessageEvent) => void) => { listeners.delete(f); },
    open: (u: string) => { opened.push(u); return o.blocked ? null : {}; },
    fetch: async () => new Response('', { status: 404 }),
  } as unknown as Window;
  const doc = {
    createElement: () => { const f = { style: {}, src: '', removed: false, contentWindow: {}, setAttribute() {}, remove() { f.removed = true; } }; frames.push(f as never); return f; },
    body: { append() {} },
  } as unknown as Document;
  const send = (data: unknown, from = frames.at(-1)!.contentWindow) => { for (const f of [...listeners]) f({ origin: 'https://x.test', source: from, data } as MessageEvent); };
  return { win, doc, opened, frames, send, listeners };
}
const settle = () => new Promise((r) => setImmediate(r));

test('the app stays in front: the notes are made in a frame of its page, how far they have got is on Print notes in the menu, and the PDF opens in a new tab by itself when ready', async () => {
  const a = app();
  assert.equal(buildNotesInBackground('circulation', 'The portal circulation', a), true);
  assert.match(a.frames[0]!.src, /\?notes=circulation&bg$/);
  assert.deepEqual(useNotesBuild.getState(), { id: 'circulation', done: 0 });
  assert.equal(useShell.getState().toast?.text, BG_WORDS.making('The portal circulation'));
  a.send({ npdf: 'say', done: 0.4 });
  assert.equal(useNotesBuild.getState().done, 0.4, 'the menu\'s bar follows the notes');
  a.send({ npdf: 'say', done: 0.3 }, {});
  assert.equal(useNotesBuild.getState().done, 0.4, 'another page\'s message is not heard, and the bar never runs back');
  a.send({ npdf: 'pdf', bytes: new TextEncoder().encode('%PDF-1.5').buffer, talk: 'circulation', title: 'The portal circulation' });
  await settle(); await settle();
  assert.equal(a.opened.length, 1, 'the new tab is opened by the app itself');
  assert.match(a.opened[0]!, /^blob:/, 'no worker: a blob address of the app\'s own page, which stays open, so the viewer can read it again');
  assert.equal(a.frames[0]!.removed, true, 'the frame and all it held are let go');
  assert.deepEqual(useNotesBuild.getState(), { id: null, done: 0 });
  assert.equal(a.listeners.size, 0);
});

test('a browser that blocks a tab not opened in a tap gets a note whose Open opens it inside that tap; a build that fails offers the notes page', async () => {
  const a = app({ blocked: true });
  buildNotesInBackground('ascites', 'Ascites', a);
  a.send({ npdf: 'pdf', bytes: new TextEncoder().encode('%PDF-1.5').buffer, talk: 'ascites', title: 'Ascites' });
  await settle(); await settle();
  const t = useShell.getState().toast!;
  assert.equal(t.text, BG_WORDS.ready('Ascites'));
  assert.equal(t.action?.label, BG_WORDS.open);
  t.action!.run();
  assert.equal(a.opened.length, 2, 'Open tries again, now inside the tap');
  const b = app();
  buildNotesInBackground('hvpg', 'HVPG', b);
  assert.equal(buildNotesInBackground('kidney', 'Kidney', b), true);
  assert.equal(useShell.getState().toast?.text, BG_WORDS.busy('HVPG'), 'one build at a time');
  b.send({ npdf: 'failed', why: 'x' });
  const f = useShell.getState().toast!;
  assert.equal(f.tone, 'bad');
  f.action!.run();
  assert.match(b.opened[0]!, /\?notes=hvpg&tab$/, 'the notes page with its Print button, as before');
  assert.equal(useNotesBuild.getState().id, null);
});
