// A custom property that follows content is written on the elements that read it, never on <html> (13 Dec 2026, audit-to-app item 1: an inherited custom property on the root restyles every element
// under it, 97 to 143 ms a time on SwiftShader). The readers: the zoom pill, the note, the view pill, the case's own line. No browser: the binding is driven with plain elements, and the readers
// are rendered for real with react-dom/server, so a reader that lost its ref or its hook fails here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { bindReaderVars, publishReaderVar, readerVar, ZOOM_PILL_VARS, TOAST_VARS, VIEW_PILL_VARS, CASE_LINE_VARS, NOTE_VARS, type ReaderVar } from '../src/ui/shell/foot-note.ts';

const box = () => { const m = new Map<string, string>(); return { m, el: { style: { setProperty: (k: string, v: string) => { m.set(k, v); }, removeProperty: (k: string) => { m.delete(k); } } } as unknown as HTMLElement }; };
const ALL: ReaderVar[] = ['--card-occ', '--stain-lift', '--case-lift', '--note-dx', '--note-lift', '--note-w'];

test('a published value lands on each reader that names it, follows every change, and goes with the reader', () => {
  const root = { documentElement: { style: { setProperty: () => { throw new Error('a custom property was written on <html>'); } }, classList: { toggle() {} } } };
  (globalThis as { document?: unknown }).document = root;
  for (const k of ALL) publishReaderVar(k, null);
  const pill = box(), note = box(), views = box();
  publishReaderVar('--card-occ', '120px');
  const offs = [bindReaderVars(pill.el, ZOOM_PILL_VARS), bindReaderVars(note.el, TOAST_VARS), bindReaderVars(views.el, VIEW_PILL_VARS)];
  assert.equal(pill.m.get('--card-occ'), '120px', 'a value published before the reader mounted is taken on mount');
  assert.equal(views.m.has('--card-occ'), false, 'the view pill reads the case lift only');
  publishReaderVar('--stain-lift', '48px'); publishReaderVar('--case-lift', '60px'); publishReaderVar('--note-w', '300px');
  assert.deepEqual([pill.m.get('--stain-lift'), pill.m.get('--case-lift'), pill.m.has('--note-w')], ['48px', '60px', false]);
  assert.deepEqual([note.m.get('--stain-lift'), note.m.get('--note-w'), note.m.has('--case-lift')], ['48px', '300px', false]);
  assert.equal(views.m.get('--case-lift'), '60px');
  publishReaderVar('--card-occ', '0px');
  assert.equal(pill.m.get('--card-occ'), '0px'); assert.equal(note.m.get('--card-occ'), '0px');
  publishReaderVar('--note-w', null);
  assert.equal(note.m.has('--note-w'), false, 'a value taken away is taken off the reader');
  offs[0]!();
  assert.equal(pill.m.size, 0, 'a reader that goes takes its values off');
  publishReaderVar('--card-occ', '7px');
  assert.equal(pill.m.size, 0, 'and stops following');
  assert.equal(note.m.get('--card-occ'), '7px');
  offs[1]!(); offs[2]!();
  for (const k of ALL) publishReaderVar(k, null);
  assert.equal(readerVar('--card-occ'), null);
  assert.deepEqual([...ZOOM_PILL_VARS, ...TOAST_VARS, ...VIEW_PILL_VARS, ...CASE_LINE_VARS, ...NOTE_VARS].filter((v) => !ALL.includes(v)), []);
});

test('the readers render, each wearing its hook', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    const { ZoomGroup } = await server.ssrLoadModule('/src/ui/shell/ZoomGroup.tsx');
    const { CaseOwnLine } = await server.ssrLoadModule('/src/ui/case/CaseGuard.tsx');
    const { ContextNote } = await server.ssrLoadModule('/src/scene/ContextNote.tsx');
    const { ErrorNote } = await server.ssrLoadModule('/src/ui/shell/ErrorNote.tsx');
    assert.ok(renderToString(createElement(ZoomGroup)).includes('class="zoom-pill '), 'the zoom pill');
    assert.ok(renderToString(createElement(CaseOwnLine, { away: false })).includes('class="cs-own"'), 'the case line');
    assert.ok(renderToString(createElement(ContextNote)).includes('class="sh-glnote"'), 'the context note');
    assert.ok(renderToString(createElement(ErrorNote)).includes('class="sh-glnote sh-errnote"'), 'the error note');
  } finally { await server.close(); }
});

test('the shell and the card layer hand the values to the readers: no file writes them on the root', () => {
  const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
  for (const [f, names] of [['ui/shell/Shell.tsx', ['--card-occ', '--stain-lift', '--case-lift']], ['ui/cards/CardLayer.tsx', ['--note-dx', '--note-lift', '--note-w']]] as const)
    for (const n of names) { assert.ok(src(f).includes(`publishReaderVar('${n}'`), `${f} publishes ${n}`); assert.ok(!src(f).includes(`setProperty('${n}'`), `${f} does not set ${n} itself`); }
});

test('a note on its way out keeps the place it had: the next slide moves the room, the note fades where it stood (motion review fault 10, 25 Dec)', () => {
  const cue = box();
  publishReaderVar('--note-dx', '12px'); publishReaderVar('--note-w', '300px');
  const stop = bindReaderVars(cue.el, NOTE_VARS);
  stop(true);
  publishReaderVar('--note-dx', '-90px'); publishReaderVar('--note-w', null);
  assert.deepEqual([cue.m.get('--note-dx'), cue.m.get('--note-w')], ['12px', '300px']);
  const back = bindReaderVars(cue.el, NOTE_VARS);
  assert.deepEqual([cue.m.get('--note-dx'), cue.m.has('--note-w')], ['-90px', false], 'shown again: it stands in the room now');
  back(); publishReaderVar('--note-dx', null);
});
