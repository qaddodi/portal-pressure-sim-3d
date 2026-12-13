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

test('the sheet covers the app, the app walks the talk under it, each figure comes in as it is drawn, and Open the notes hands them over', async () => {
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
    w.on!.took(i, i === 1 ? null : `<svg data-i="${i}"></svg>`);
    assert.equal(sheet.querySelectorAll('.nf-pic').length, 1, 'each figure comes in over the last, which eases away (fadeAway; the stand-in DOM has no animation, so at once)');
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
  for (let i = 0; i < asks.length; i++) wm.w.on!.took(i, '<svg></svg>');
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
