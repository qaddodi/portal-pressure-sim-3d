// Print notes with figures mounts and runs (owner, 13 Dec 2026; deck/figures/run.ts), in node with the small stand-in DOM. The figures are drawn by the reader's own app (in-app.ts, the walk
// Settings > Capture already runs on his iPhone; 13 Dec: a second copy of the app in a frame made the iPhone load the page again, twice). The sheet covers the app (made inert), the walk is
// told each figure in turn and its progress is said, each figure comes in over the last, one that could not be drawn prints none, and Open the notes hands the figures to the notes inside its
// own tap once the walk has put the app back. A talk drawn whole is kept for the next Print notes; a walk that fails offers the notes without figures; Cancel waits for the app to be put back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeEl, type FakeNode } from './fr-fake-dom.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import type { Deck } from '../src/decks/schema.ts';
import type { FigureAsk } from '../src/ui/deck/figures/blocks.ts';
import type { WalkHooks } from '../src/ui/deck/figures/run.ts';

const proto = FakeEl.prototype as unknown as { remove(): void };
proto.remove = function remove(this: FakeNode) { const p = this.parent; if (p) { p.nodes.splice(p.nodes.indexOf(this), 1); this.parent = null; } };

function stage() {
  const html = new FakeEl('html'), head = new FakeEl('head'), body = new FakeEl('body'), root = new FakeEl('div');
  html.root = true; html.append(head, body); body.append(root); (root as unknown as { id: string }).id = 'root';
  const doc = {
    head, body, documentElement: html,
    getElementById: (id: string) => html.all().find((e) => (e as unknown as { id?: string }).id === id) ?? null,
    createElement: (t: string) => new FakeEl(t),
  };
  return { doc: doc as unknown as Document, body, root };
}
/** A walk the test drives: it records what it was asked, and hands figures over when told. */
function walker() {
  const w = { calls: 0, asks: [] as readonly FigureAsk[], on: null as WalkHooks | null, end: (): void => {}, fail: (_e: unknown): void => {} };
  const walk = (_d: Deck, asks: readonly FigureAsk[], on: WalkHooks): Promise<void> => {
    w.calls++; w.asks = asks; w.on = on;
    return new Promise<void>((ok, no) => { w.end = ok; w.fail = no; });
  };
  return { w, walk };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
const button = (sheet: FakeEl, words: string) => sheet.querySelectorAll('button').find((b) => b.text === words)!;

test('the sheet covers the app, the app walks the talk under it behind a progress bar (no figure is shown as it is drawn), and Open the notes hands them over', async () => {
  const { drawFigures, FIG_WORDS } = await import('../src/ui/deck/figures/run.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const kept = new Map<string, ReadonlyMap<string, string>>();
  const d = (await loadBuiltin('ncph'))!, asks = figureAsks(d);
  const s = stage(), { w, walk } = walker();
  const got: { f: ReadonlyMap<string, string> | null } = { f: null };
  drawFigures(Promise.resolve(d), { doc: s.doc, walk, keep: (k, f) => { kept.set(k, f); } }, (f) => { got.f = f; });
  const sheet = s.body.querySelector('.nf-sheet')!;
  assert.ok(sheet, 'the sheet is up at once');
  assert.equal(s.root.getAttribute('inert'), '', 'the app under it is inert');
  assert.equal(sheet.querySelector('iframe'), null, 'no second copy of the app: no frame');
  assert.equal(button(sheet, FIG_WORDS.open).getAttribute('data-fade'), 'off', 'Open the notes waits, faded and inert, never hidden in one frame');
  await tick();
  assert.equal(w.calls, 1, 'the app is asked to walk the talk once');
  assert.deepEqual(w.asks, asks);
  for (let i = 0; i < asks.length; i++) {
    w.on!.at(i);
    assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.progress(i + 1, asks.length));
    const was = Number(sheet.querySelector('.nf-fill')!.getAttribute('aria-valuenow'));
    w.on!.took(i, i === 1 ? null : `<svg data-i="${i}"></svg>`);
    assert.equal(sheet.querySelectorAll('svg').length, 0, 'no figure is shown on the sheet as it is drawn (14 Dec: "I keep seeing the figures being drawn")');
    assert.ok(Number(sheet.querySelector('.nf-fill')!.getAttribute('aria-valuenow')) > was, 'the bar moves on with each figure');
  }
  assert.equal(w.on!.stopped(), false);
  assert.equal(button(sheet, FIG_WORDS.open).getAttribute('data-fade'), 'off', 'the notes wait until the app is put back');
  w.end(); await tick();
  assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.done(asks.length - 1, asks.length));
  const go = button(sheet, FIG_WORDS.open);
  assert.equal(go.getAttribute('data-fade'), 'on', 'Open the notes is offered, easing in (fade.tsx)');
  assert.equal(button(sheet, FIG_WORDS.cancel).getAttribute('data-fade'), 'off', 'Cancel gives its room to it');
  assert.equal(kept.get('ncph'), undefined, 'a talk with a figure missing is drawn again next time');
  go.click();
  assert.ok(got.f, 'the notes are opened in the tap');
  const f = got.f as ReadonlyMap<string, string>;
  assert.equal(f.size, asks.length - 1);
  assert.equal(f.get(asks[0]!.block), '<svg data-i="0"></svg>');
  assert.equal(f.has(asks[1]!.block), false, 'the figure that could not be drawn prints none');
  assert.equal(s.root.getAttribute('inert'), null, 'the app is given back');
  assert.equal(s.body.querySelector('.nf-sheet'), null, 'the sheet eases away and goes');
});

test('a talk drawn whole is kept; a walk that fails offers the notes without figures; a talk with none walks nothing; Cancel waits for the app to be put back', async () => {
  const { drawFigures, FIG_WORDS } = await import('../src/ui/deck/figures/run.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const kept = new Map<string, ReadonlyMap<string, string>>();
  const d = (await loadBuiltin('ncph'))!, asks = figureAsks(d);
  const keep = (k: string, f: ReadonlyMap<string, string>) => { kept.set(k, f); };
  const a = stage(), wa = walker();
  drawFigures(Promise.resolve(d), { doc: a.doc, walk: wa.walk, keep }, () => {});
  await tick();
  for (let i = 0; i < asks.length; i++) wa.w.on!.took(i, '<svg></svg>');
  wa.w.end(); await tick();
  assert.equal(kept.get('ncph')?.size, asks.length, 'kept whole');
  const mine = stage(), wm = walker();
  drawFigures(Promise.resolve({ ...d, id: 'my-script', mine: true } as Deck), { doc: mine.doc, walk: wm.walk, keep }, () => {});
  await tick();
  for (let i = 0; i < figureAsks({ ...d, id: 'my-script' }).length; i++) wm.w.on!.took(i, '<svg></svg>');
  wm.w.end(); await tick();
  assert.equal(kept.has('my-script'), false, 'a script of your own can change, so it is never kept');

  const b = stage(), wb = walker();
  let opened = -1;
  drawFigures(Promise.resolve(d), { doc: b.doc, walk: wb.walk }, (f) => { opened = f.size; });
  await tick();
  wb.w.fail(new Error('the talk did not open')); await tick();
  const sb = b.body.querySelector('.nf-sheet')!;
  assert.equal(sb.querySelector('.nf-say')!.text, FIG_WORDS.failed);
  button(sb, FIG_WORDS.open).click();
  assert.equal(opened, 0, 'the notes open, with no figure');

  const c = stage(), wc = walker();
  drawFigures(Promise.resolve({ ...d, slides: d.slides.map((x) => ({ ...x, scene: undefined, shot: undefined })) } as Deck), { doc: c.doc, walk: wc.walk }, () => {});
  await tick();
  assert.equal(c.body.querySelector('.nf-sheet')!.querySelector('.nf-say')!.text, FIG_WORDS.none, 'a talk with no figure says so and offers the notes at once');
  assert.equal(wc.w.calls, 0, 'nothing is walked for it');

  const e = stage(), we = walker();
  drawFigures(Promise.resolve(d), { doc: e.doc, walk: we.walk }, () => { assert.fail('Cancel opens nothing'); });
  await tick();
  we.w.on!.at(0);
  const se = e.body.querySelector('.nf-sheet')!;
  button(se, FIG_WORDS.cancel).click();
  assert.equal(we.w.on!.stopped(), true, 'the walk is told to draw no more');
  assert.equal(se.querySelector('.nf-say')!.text, FIG_WORDS.stopping);
  assert.ok(e.body.querySelector('.nf-sheet'), 'the sheet stays while the app is put back');
  assert.equal(e.root.getAttribute('inert'), '');
  we.w.end(); await tick();
  assert.equal(e.body.querySelector('.nf-sheet'), null, 'then it goes');
  assert.equal(e.root.getAttribute('inert'), null);
});

test('a figure is the room the cards leave, where it meets the stage', async () => {
  const { roomOf } = await import('../src/ui/deck/figures/in-app.ts');
  const st = { x: 0, y: 0, w: 440, h: 956 };
  assert.deepEqual(roomOf(st, { x: 0, y: 300, w: 440, h: 420 }), { x: 0, y: 300, w: 440, h: 420 });
  assert.deepEqual(roomOf(st, { x: -10, y: 900, w: 500, h: 200 }), { x: 0, y: 900, w: 440, h: 56 }, 'cut to the stage');
  assert.deepEqual(roomOf(st, null), st, 'no plan yet: the whole stage');
  assert.deepEqual(roomOf(st, { x: 0, y: 0, w: 0, h: 0 }), st);
  assert.deepEqual(roomOf(st, { x: 0, y: 950, w: 440, h: 20 }), st, 'a sliver is no room: the whole stage');
});

test('a walk that cannot open its talk still puts the renderer\'s ratio back, once', async () => {
  const { walkInApp } = await import('../src/ui/deck/figures/in-app.ts');
  const { figureShot } = await import('../src/scene/figure-shot.ts');
  const d = (await loadBuiltin('ncph'))!;
  let released = 0;
  figureShot.bindRelease(() => { released++; });
  try {
    await assert.rejects(walkInApp({ ...d, id: 'no-such-talk' } as Deck, [], { at() {}, took() {}, stopped: () => false }));
    assert.equal(released, 1);
  } finally { figureShot.bindRelease(null); }
});

// ── the notes page (13 Dec 2026, "render Mac size"): the app in a 1280 x 800 frame draws the figures, and the notes are laid out in the page with no tap ──

function framePage() {
  const s = stage();
  const sent: { nf: string; [k: string]: unknown }[] = [];
  const frameWin = { postMessage: (m: { nf: string }, origin: string) => { assert.equal(origin, 'https://x.test'); sent.push(m); } };
  const doc = s.doc as unknown as { createElement: (t: string) => FakeEl; querySelector: (q: string) => FakeEl | null };
  const make = doc.createElement;
  doc.createElement = (t: string) => { const e = make(t); if (t === 'iframe') Object.assign(e, { contentWindow: frameWin }); return e; };
  doc.querySelector = (q: string) => s.body.querySelector(q);
  const listeners: ((e: { origin: string; source: unknown; data: unknown }) => void)[] = [];
  // (the notes are written into this page's document, which has no bar to wire: openHandout ends cleanly whenever the numbers are ready, so the sheet's words never depend on how fast that is.
  // Without this it ended in an error, and the sheet said so, after however many milliseconds the numbers took: a race that a baked cache on disk lost)
  const page = { open() {}, write() {}, close() {}, getElementById: (): null => null };
  const location = { origin: 'https://x.test', href: 'https://x.test/app/?notes=ncph' };
  (globalThis as { location?: unknown }).location = location;
  const win = {
    location, document: page, innerWidth: 440, innerHeight: 956, devicePixelRatio: 3,
    addEventListener: (_t: string, fn: never) => { listeners.push(fn); }, removeEventListener: (_t: string, fn: never) => { listeners.splice(listeners.indexOf(fn), 1); },
  };
  const say = (data: unknown, source: unknown = frameWin, origin = 'https://x.test') => { for (const fn of [...listeners]) fn({ origin, source, data }); };
  return { ...s, sent, frameWin, win, say, listeners };
}

test('the figures\' pixel ratio never asks more of the device than its own app draws', async () => {
  const { frameRatio, MAC } = await import('../src/ui/deck/figures/notes-page.ts');
  assert.deepEqual(MAC, { w: 1280, h: 800 });
  const r = frameRatio(440, 956, 3);
  assert.ok(r >= 1 && 1280 * 800 * r * r <= 440 * 956 * 4 + 1, `iPhone: ${r}`);
  assert.equal(frameRatio(1512, 982, 2), 2, 'a Mac: 2x');
  assert.equal(frameRatio(320, 480, 1), 1, 'never under 1');
});

test('the frame and the page say only well-formed things to each other', async () => {
  const { isFigureMsg } = await import('../src/ui/deck/figures/protocol.ts');
  assert.ok(isFigureMsg({ nf: 'start', deck: 'ncph', ratio: 1.3 }));
  assert.ok(!isFigureMsg({ nf: 'start', deck: 'ncph', ratio: 9 }), 'a ratio past 3 is refused');
  assert.ok(isFigureMsg({ nf: 'shot', i: 2, svg: '<svg></svg>' }));
  assert.ok(!isFigureMsg({ nf: 'shot', i: 2, svg: '<script>' }), 'a figure is an SVG');
  assert.ok(isFigureMsg({ nf: 'shot', i: 2, block: 'tap#4', svg: '<svg></svg>' }) && isFigureMsg({ nf: 'miss', i: 2, block: 'tap#4' }), 'a figure may name its block');
  assert.ok(!isFigureMsg({ nf: 'shot', i: 2, block: 7, svg: '<svg></svg>' }) && !isFigureMsg({ nf: 'miss', i: 2, block: 7 }), 'a block is a string');
  assert.ok(!isFigureMsg({ nf: 'at', i: -1 }));
  assert.ok(!isFigureMsg(null));
});

test('the notes page: with nothing kept, the Mac-size frame under the sheet draws each figure, then the notes are laid out at once, the frame let go first', async () => {
  const { runNotesPage, frameRatio } = await import('../src/ui/deck/figures/notes-page.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const { NOTES_FRAME } = await import('../src/boot/started.ts');
  const { FIG_WORDS } = await import('../src/ui/deck/figures/run.ts');
  const d = (await loadBuiltin('ncph'))!, asks = figureAsks(d);
  const p = framePage();
  runNotesPage('ncph', { doc: p.doc, win: p.win as unknown as Window });
  for (let i = 0; i < 50 && !p.body.querySelector('.nf-frame'); i++) await tick();
  const frame = p.body.querySelector('.nf-frame') as unknown as { name: string; src: string; className: string } | null;
  assert.ok(frame, 'the frame is made as soon as the talk is read and no kept figures were found (keep.ts: none in node)');
  assert.equal(frame.name, NOTES_FRAME, 'named, so the app in it knows what it is');
  assert.equal(frame.src, 'https://x.test/app/', 'the app itself, not another notes page');
  assert.equal(frame.className, 'nf-frame', 'sized as the Mac by its class (1280 x 800, under the sheet)');
  const sheet = p.body.querySelector('.nf-sheet')!;
  assert.ok(sheet);
  for (let i = 0; i < 50 && !p.listeners.length; i++) await tick();
  p.say({ nf: 'hello' }, {});
  assert.equal(p.sent.length, 0, 'a message from anything but the frame is ignored');
  p.say({ nf: 'hello' });
  assert.deepEqual(p.sent.at(-1), { nf: 'start', deck: 'ncph', ratio: frameRatio(440, 956, 3) });
  for (let i = 0; i < asks.length; i++) {
    p.say({ nf: 'at', i });
    assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.progress(i + 1, asks.length));
    p.say(i === 0 ? { nf: 'miss', i } : { nf: 'shot', i, svg: `<svg data-i="${i}"></svg>` });
  }
  p.say({ nf: 'done' });
  await tick();
  assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.laying, 'the notes are laid out with no tap');
  assert.equal(p.body.querySelector('.nf-frame'), null, 'the frame\'s app is let go before the notes\' numbers are worked out');
  assert.equal(p.listeners.length, 0, 'nothing more is listened for');
});

// (20 Dec: the wide views' figures were a second walk, which opened the talk in the frame again, 7 to 11 s; now one walk, the frame made wide inside it)
test('the notes page asks the frame once for every figure, the wide views\' too: the frame is made wide when it asks and the Mac\'s size again', async () => {
  const { runNotesPage } = await import('../src/ui/deck/figures/notes-page.ts');
  const { figureAsks, WIDE_FRAME } = await import('../src/ui/deck/figures/blocks.ts');
  const { isFigureMsg } = await import('../src/ui/deck/figures/protocol.ts');
  assert.ok(isFigureMsg({ nf: 'size', wide: true }) && isFigureMsg({ nf: 'sized' }) && !isFigureMsg({ nf: 'size', wide: 'yes' }));
  const d = (await loadBuiltin('ascites'))!, asks = figureAsks(d), wide = asks.findIndex((a) => a.wide);
  assert.ok(wide >= 0 && asks.some((a) => !a.wide), 'a talk with figures of both shapes');
  const p = framePage();
  runNotesPage('ascites', { doc: p.doc, win: p.win as unknown as Window });
  for (let i = 0; i < 50 && !p.listeners.length; i++) await tick();
  p.say({ nf: 'hello' });
  assert.equal(p.sent.filter((m) => m.nf === 'start').length, 1, 'one walk');
  assert.equal(p.sent.at(-1)!.only, undefined, 'every figure in it');
  const frame = p.body.querySelector('.nf-frame') as unknown as { style: Record<string, string> };
  p.say({ nf: 'size', wide: true });
  assert.equal(frame.style.width, `${WIDE_FRAME.w}px`, 'made wide when the frame asks');
  assert.deepEqual(p.sent.at(-1), { nf: 'sized' }, 'and told so');
  p.say({ nf: 'size', wide: false });
  assert.equal(frame.style.width, '1280px', 'and the Mac\'s size again');
  p.say({ nf: 'done' });
  await tick();
});

test('the notes page: Skip the figures stops the frame and lays the notes out at once', async () => {
  const { runNotesPage } = await import('../src/ui/deck/figures/notes-page.ts');
  const { FIG_WORDS } = await import('../src/ui/deck/figures/run.ts');
  const p = framePage();
  runNotesPage('ncph', { doc: p.doc, win: p.win as unknown as Window });
  for (let i = 0; i < 50 && !p.listeners.length; i++) await tick();
  p.say({ nf: 'hello' }); p.say({ nf: 'at', i: 0 });
  const sheet = p.body.querySelector('.nf-sheet')!;
  button(sheet, FIG_WORDS.skip).click();
  await new Promise((r) => setTimeout(r, 450));
  assert.deepEqual(p.sent.at(-1), { nf: 'stop' }, 'the frame is told to draw no more');
  assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.laying);
  assert.equal(p.listeners.length, 0);
});

test('the notes page: a talk that is not there says so, with the way back to the app', async () => {
  const { runNotesPage } = await import('../src/ui/deck/figures/notes-page.ts');
  const { W } = await import('../src/ui/deck/words.ts');
  const p = framePage();
  p.win.location.href = 'https://x.test/app/?notes=nope';
  const run = runNotesPage('nope', { doc: p.doc, win: p.win as unknown as Window });
  for (let i = 0; i < 50 && !p.body.querySelector('.nf-back'); i++) await tick();
  const sheet = p.body.querySelector('.nf-sheet')!;
  assert.equal(sheet.querySelector('.nf-say')!.text, W.notFound);
  assert.equal((p.body.querySelector('.nf-back') as unknown as { href: string }).href, 'https://x.test/app/');
  run.close();
});

test('the notes page: figures kept on this device, each under its key, are laid in with no frame and no app', async () => {
  const { runNotesPage } = await import('../src/ui/deck/figures/notes-page.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const { FIG_WORDS } = await import('../src/ui/deck/figures/run.ts');
  const { figKey, setKeepBuild } = await import('../src/ui/deck/figures/keep.ts');
  const { figureKey } = await import('../src/ui/deck/figures/figure-key.ts');
  const d = (await loadBuiltin('ncph'))!, asks = figureAsks(d);
  const g = globalThis as { indexedDB?: unknown };
  const had = g.indexedDB;
  // (a stand-in store holding each of this talk's figures under its figure key, drawn by this build's code (no VITE_FIGURE_CODE: the build))
  const held = new Map<string, unknown>(asks.map((a, i) => [figKey('b@1', figureKey(d, a)), { svg: `<svg data-i="${i}"></svg>`, at: 1 }]));
  const req = <T>(v: T) => { const q: { result: T; onsuccess?: () => void } = { result: v }; setTimeout(() => q.onsuccess?.(), 0); return q; };
  const db = { close() {}, transaction: () => ({ objectStore: () => ({ get: (k: string) => req(held.get(k)), getKey: (k: string) => req(held.has(k) ? k : undefined) }) }) };
  g.indexedDB = { open: () => { const q: { result: unknown; onsuccess?: () => void } = { result: db }; setTimeout(() => q.onsuccess?.(), 0); return q; } };
  setKeepBuild('b@1');
  try {
    const p = framePage();
    runNotesPage('ncph', { doc: p.doc, win: p.win as unknown as Window });
    const sheet = p.body.querySelector('.nf-sheet')!;
    for (let i = 0; i < 100 && sheet.querySelector('.nf-say')!.text !== FIG_WORDS.laying; i++) await tick();
    assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.laying, 'the notes are laid out at once');
    assert.equal(p.body.querySelector('.nf-frame'), null, 'no frame, no app: nothing to draw');
    assert.equal(p.listeners.length, 0);
  } finally { g.indexedDB = had; setKeepBuild(null); }
});

test('the progress bar: the opening, then each figure evenly, up to where the notes are laid out', async () => {
  const { shareAt } = await import('../src/ui/deck/figures/run.ts');
  assert.ok(shareAt(0, 8) > 0 && shareAt(0, 8) < shareAt(1, 8));
  for (let i = 0; i < 8; i++) assert.ok(shareAt(i + 1, 8) > shareAt(i, 8));
  assert.ok(shareAt(8, 8) < 1, 'the laying out still to come');
  assert.equal(shareAt(9, 8), shareAt(8, 8));
  assert.equal(shareAt(0, 0), shareAt(8, 8), 'no figure: straight to the laying out');
});

test('kept figures are keyed by build, talk and (a talk of your own) its words', async () => {
  const { keepKey, wordsSig } = await import('../src/ui/deck/figures/keep.ts');
  assert.equal(keepKey('b@1', 'ncph', null), 'b@1|ncph|');
  assert.notEqual(keepKey('b@2', 'ncph', null), keepKey('b@1', 'ncph', null), 'a new build draws them again');
  assert.notEqual(wordsSig({ steps: [{ a: 1 }] }), wordsSig({ steps: [{ a: 2 }] }), 'edited words draw them again');
  assert.equal(wordsSig({ steps: [1] }), wordsSig({ steps: [1] }));
});

test('the notes page with ?nofig, one talk or several picked on the list, starts no app and lays the notes out', async () => {
  const { runNotesPage } = await import('../src/ui/deck/figures/notes-page.ts');
  for (const id of ['ncph', 'ncph,sites']) {
    const p = framePage();
    Object.assign(p.win.location, { search: `?notes=${id}&tab&nofig` });
    const notes = runNotesPage(id, { doc: p.doc, win: p.win as unknown as Window });
    for (let i = 0; i < 20; i++) await tick();
    assert.equal(p.body.querySelector('.nf-frame'), null, `${id}: no 3D app`);
    assert.equal(p.listeners.length, 0, `${id}: nothing is asked of a frame`);
    assert.doesNotMatch(p.body.querySelector('.nf-say')!.text, /figure/i, `${id}: no figure is drawn`);
    notes.close();
  }
});
