// The session survives a reload (review F-25, REL-11): what is written, how it is read back, what a reload does with it, and the place in a talk. The record's rules are Node-only
// (patients/session-store.ts); the round trip runs the engine's own core on this thread, as tests/switch-undo-e2e.test.ts does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { Timeline, type Entry, type Snap, type TimelineHost } from '../src/ui/timeline/model.ts';
import {
  SESSION_KEY, BUDGET, slimTimeline, encodeSession, decodeSession, restoreWanted, worthRestoring, type SavedFree, type SavedSession,
} from '../src/ui/patients/session-store.ts';

const snapOf = (id: string): Snap => { const e: any = new Engine(); e.loadPreset(id); return e.snapshot(); };   // eslint-disable-line @typescript-eslint/no-explicit-any
const entry = (id: number, extra: Partial<Entry> = {}): Entry => ({ id, kind: 'change', label: `Change ${id}`, t: id, day: 0, at: 0, ...extra });
const free = (over: Partial<SavedFree> = {}): SavedFree => {
  const snap = snapOf('cirr-decomp-tips');
  return { presetId: 'cirr-decomp-tips', patientId: 'cirr-decomp-tips', label: 'Decompensated cirrhosis with a TIPS', snap, view: 'anatomic',
    timeline: { entries: [entry(1, { kind: 'start', snap }), entry(2, { snap })], cursor: -1, baseline: snap.params, trimmed: false }, base: { id: 'cirr-decomp-tips', params: snap.params }, days: [{ day: 0, v: { x: 1 } }], ...over };
};

test('the record is this tab\'s own and has one name', () => {
  assert.equal(SESSION_KEY, 'pps3d.session');
  assert.ok(SESSION_KEY.startsWith('pps3d.'), 'Clear my data on this device removes every key with the app\'s prefix, session storage included');
});

test('a moment the model saved goes through the record and the model takes it back as it was', () => {
  const f = free();
  const back = decodeSession(encodeSession({ v: 1, free: f, talk: null }))!.free!;
  const a: any = new Engine(); a.loadPreset('healthy'); a.restore(back.snap);   // eslint-disable-line @typescript-eslint/no-explicit-any
  assert.equal(JSON.stringify(a.snapshot()), JSON.stringify(f.snap), 'a moment that went through the record is the moment the model saved');
});

test('a record keeps the talk\'s place and the free-play session, and nothing else is trusted', () => {
  const rec: SavedSession = { v: 1, free: free(), talk: { id: 'tips-complete', slide: 7 } };
  const back = decodeSession(encodeSession(rec))!;
  assert.deepEqual(back.talk, { id: 'tips-complete', slide: 7 });
  assert.equal(back.free?.presetId, 'cirr-decomp-tips');
  assert.equal(back.free?.timeline.entries.length, 2);
  assert.equal(decodeSession(null), null);
  assert.equal(decodeSession('{not json'), null);
  assert.equal(decodeSession('{"v":2,"talk":{"id":"x","slide":1}}'), null, 'another version of the record is not read');
  assert.equal(decodeSession('{"v":1}'), null);
  assert.deepEqual(decodeSession('{"v":1,"talk":{"id":"x","slide":-3}}'), null, 'a slide that cannot be is not a place');
  assert.equal(decodeSession('{"v":1,"talk":{"id":"x","slide":2.5}}'), null);
  // a bad part is left out, not the whole: a torn moment loses the free session, the talk's place stands
  const torn = JSON.stringify({ v: 1, free: { patientId: 'healthy', snap: { t: 1 } }, talk: { id: 't', slide: 3 } });
  assert.deepEqual(decodeSession(torn), { v: 1, free: null, talk: { id: 't', slide: 3 } });
});

test('History in the record has no pinned frames, keeps its start and the newest entries that fit, and the cursor follows its entry', () => {
  const frame = { P: [1, 2, 3] } as never;
  const entries = [entry(1, { kind: 'start', frame }), ...Array.from({ length: 40 }, (_, i) => entry(i + 2, { frame, detail: 'x'.repeat(200) }))];
  const whole = slimTimeline({ entries, cursor: 30, baseline: null, trimmed: false }, 1e9);
  assert.equal(whole.entries.length, 41); assert.ok(whole.entries.every((e) => e.frame === undefined)); assert.equal(whole.cursor, 30); assert.equal(whole.trimmed, false);
  const small = slimTimeline({ entries, cursor: 40, baseline: null, trimmed: false }, 3000);
  assert.ok(small.entries.length < 41 && small.entries.length >= 3, `some of it (${small.entries.length})`);
  assert.equal(small.entries[0]!.kind, 'start'); assert.equal(small.entries.at(-1)!.id, 41, 'the newest are the ones kept');
  assert.equal(small.trimmed, true, 'History says it let go of its earliest entries');
  assert.equal(small.cursor, small.entries.length - 1, 'the cursor is still on its entry');
  assert.equal(slimTimeline({ entries, cursor: 5, baseline: null, trimmed: false }, 3000).cursor, -1, 'its entry was let go: live');
  assert.deepEqual(slimTimeline({ entries: [], cursor: -1, baseline: 1, trimmed: false }), { entries: [], cursor: -1, baseline: 1, trimmed: false });
});

test('a record over its room drops History but the start, then the days; the moment and the talk\'s place are always kept', () => {
  const one = snapOf('healthy');
  const many = Array.from({ length: 400 }, (_, i) => entry(i + 2, { snap: one, detail: 'y'.repeat(50) }));
  const f = free({ timeline: { entries: [entry(1, { kind: 'start' }), ...many], cursor: -1, baseline: null, trimmed: false }, days: Array.from({ length: 4000 }, (_, d) => ({ day: d, v: { a: d, b: d, c: d, d: d, e: d, f: d, g: d, h: d } })) });
  const text = encodeSession({ v: 1, free: f, talk: { id: 'ascites', slide: 4 } });
  assert.ok(text.length <= BUDGET.total + 50_000, `within the room (${text.length})`);
  const back = decodeSession(text)!;
  assert.deepEqual(back.talk, { id: 'ascites', slide: 4 });
  assert.equal(back.free?.days.length, 0, 'the days went first');
  assert.ok(back.free!.timeline.entries.length < 401 && back.free!.timeline.trimmed);
  assert.ok(back.free?.snap.day !== undefined, 'the moment itself is kept');
});

test('a reload (or a tab the browser brought back) restores; a fresh visit to the address does not', () => {
  assert.equal(restoreWanted('reload'), true);
  assert.equal(restoreWanted('back_forward'), true);
  assert.equal(restoreWanted(undefined), true, 'where the browser does not say, the tab\'s own record is used');
  assert.equal(restoreWanted('navigate'), false);
  assert.equal(restoreWanted('prerender'), false);
});

test('a page nobody touched is not "restored"; another patient, a change, days gone by or another view is', () => {
  const pristine = free({ presetId: 'healthy', patientId: 'healthy', timeline: { entries: [entry(1, { kind: 'start' })], cursor: -1, baseline: null, trimmed: false } });
  assert.equal(worthRestoring(pristine, 'healthy'), false);
  assert.equal(worthRestoring({ ...pristine, presetId: 'cirr-decomp-tips' }, 'healthy'), true);
  assert.equal(worthRestoring({ ...pristine, timeline: { ...pristine.timeline, entries: [...pristine.timeline.entries, entry(2)] } }, 'healthy'), true);
  assert.equal(worthRestoring({ ...pristine, snap: { ...pristine.snap, day: 12 } }, 'healthy'), true);
  assert.equal(worthRestoring({ ...pristine, view: 'lobule' }, 'healthy'), true);
});

test('History loaded from another page does not share an id with the entries this page makes after it', async () => {
  let now = 0;
  const host: TimelineHost = {
    snapshot: async () => ({ t: 1, day: 0, params: {} }), restore() {}, frame: () => null, params: () => ({}), advance() {}, scenarioLabel: () => 'P', labelsOf: () => new Map(),
    say() {}, announce() {}, now: () => now, later: () => 0, cancel() {},
  };
  const tl = new Timeline(host);
  tl.reset('Fresh page');   // (the page's own counter is at 1)
  tl.load({ entries: [entry(1, { kind: 'start' }), entry(2), entry(7)], cursor: -1, baseline: {}, trimmed: false });
  tl.recordAction('A thing');
  const ids = tl.entries().map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, `ids ${ids}`);
  assert.ok(Math.max(...ids) > 7);
  void now;
});

// ---- the app's own wiring --------------------------------------------------------------------------------------------------------------------------------------------------------
const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

test('the session is written after anything changes, every few seconds while the clock runs and when the page is hidden; never before a reload has been read', () => {
  const w = src('ui/patients/session-wire.ts');
  for (const re of [/timeline\.onChange\(touch\)/, /onParamsChange\(touch\)/, /s\.view !== p\.view \|\| s\.patientId !== p\.patientId/, /s\.pos\.stop !== p\.pos\.stop \|\| s\.deck !== p\.deck/, /visibilitychange/, /pagehide/, /clock\.every\(/]) assert.match(w, re);
  assert.doesNotMatch(w, /setTimeout|setInterval|performance\.now|requestAnimationFrame/, 'one clock, one source of time');
  const o = src('ui/shell/open-link.ts');
  assert.match(o, /try \{ await openFromAddress\(search\); \} finally \{ startSessionKeep\(\); \}/, 'the keeper starts after the restore decision, so a write of the fresh page never replaces the record');
});

test('an address that names a patient or a talk wins, except where it names the very one the session was in; a talk\'s own slide beats the one in its link', () => {
  const o = src('ui/shell/open-link.ts');
  assert.match(o, /back\?\.free && \(!l\.preset \|\| back\.free\.presetId === l\.preset\) && \(!l\.script \|\| back\.talk\?\.id === l\.script\.id\)\) restoreFree\(back\.free\)/);
  assert.match(o, /const mine = back\?\.talk\?\.id === l\.script\.id \? back\.talk : null;\n\s*const slide = mine \? mine\.slide : l\.script\.slide, slideId = mine \? mine\.slideId : l\.script\.slideId;/);
  assert.match(o, /if \(back && !l\.preset && !l\.home\)/);
  // a share link (#s=) is read before any of it and wins
  assert.ok(o.indexOf('openSharedFromAddress()') < o.indexOf('savedForThisLoad()'));
});

test('Reset everything and Clear my data on this device forget the kept session', () => {
  assert.match(src('ui/shell/reset.ts'), /sessionStorage\.removeItem\(SESSION_KEY\)/);
  assert.match(src('ui/shell/Pages.tsx'), /Object\.keys\(sessionStorage\)\) if \(k\.startsWith\(STORAGE_PREFIX\)\) sessionStorage\.removeItem\(k\)/);
});
