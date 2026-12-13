// Print notes with figures mounts and runs (owner, 13 Dec 2026; deck/figures/run.ts), in node with the small stand-in DOM: the sheet covers the app (made inert), the frame is the app at the
// paper box's size and is told the talk, each figure is asked for in turn and its progress said, a figure that could not be drawn prints none, and Open the notes hands the figures to the
// notes inside its own tap. A talk drawn whole is kept for the next Print notes; a frame that fails offers the notes without figures.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeEl, type FakeNode } from './fr-fake-dom.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import type { Deck } from '../src/decks/schema.ts';

type Msg = { nf: string; [k: string]: unknown };
const proto = FakeEl.prototype as unknown as { remove(): void };
proto.remove = function remove(this: FakeNode) { const p = this.parent; if (p) { p.nodes.splice(p.nodes.indexOf(this), 1); this.parent = null; } };

function stage() {
  const html = new FakeEl('html'), head = new FakeEl('head'), body = new FakeEl('body'), root = new FakeEl('div');
  html.root = true; html.append(head, body); body.append(root); (root as unknown as { id: string }).id = 'root';
  const sent: Msg[] = [];
  const frameWin = { postMessage: (m: Msg, origin: string) => { assert.equal(origin, 'https://x.test'); sent.push(m); } };
  const doc = {
    head, body, documentElement: html,
    getElementById: (id: string) => html.all().find((e) => (e as unknown as { id?: string }).id === id) ?? null,
    createElement: (t: string) => { const e = new FakeEl(t); if (t === 'iframe') Object.assign(e, { contentWindow: frameWin }); return e; },
  };
  const listeners: ((e: { origin: string; source: unknown; data: unknown }) => void)[] = [];
  const win = { location: { origin: 'https://x.test' }, addEventListener: (_t: string, fn: never) => { listeners.push(fn); }, removeEventListener: (_t: string, fn: never) => { listeners.splice(listeners.indexOf(fn), 1); } };
  const say = (data: Msg, source: unknown = frameWin, origin = 'https://x.test') => { for (const fn of [...listeners]) fn({ origin, source, data }); };
  return { doc, win, body, root, sent, say, frameWin, listeners };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test('the sheet draws each figure in the frame, says how far it has got, and Open the notes hands them over', async () => {
  const { drawFigures, FIG_WORDS } = await import('../src/ui/deck/figures/run.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const { NOTES_FRAME } = await import('../src/boot/started.ts');
  const kept = new Map<string, ReadonlyMap<string, string>>();
  const d = (await loadBuiltin('ncph'))!, asks = figureAsks(d);
  const s = stage();
  const got: { f: ReadonlyMap<string, string> | null } = { f: null };
  const env = { doc: s.doc as unknown as Document, win: s.win as never, frameUrl: 'https://x.test/app/', keep: (k: string, f: ReadonlyMap<string, string>) => { kept.set(k, f); } };
  drawFigures(Promise.resolve(d), env, (f) => { got.f = f; });
  const sheet = s.body.querySelector('.nf-sheet')!;
  assert.ok(sheet, 'the sheet is up at once');
  assert.equal(s.root.getAttribute('inert'), '', 'the app under it is inert');
  assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.opening);
  const goAt = sheet.querySelectorAll('button').find((b) => b.text === FIG_WORDS.open)!;
  assert.equal(goAt.getAttribute('data-fade'), 'off', 'Open the notes waits, faded and inert, never hidden in one frame');
  assert.equal(goAt.hasAttribute('inert'), true);
  await tick();
  const frame = sheet.querySelector('iframe') as unknown as { name: string; src: string };
  assert.equal(frame.name, NOTES_FRAME, 'the frame is named, so the app in it knows what it is');
  assert.equal(frame.src, 'https://x.test/app/', 'the frame is the app');
  s.say({ nf: 'hello' }, {}, 'https://x.test');
  assert.equal(s.sent.length, 0, 'a message from anything but the frame is ignored');
  s.say({ nf: 'hello' }, s.frameWin, 'https://evil.test');
  assert.equal(s.sent.length, 0, 'or from another site');
  s.say({ nf: 'hello' });
  assert.deepEqual(s.sent.at(-1), { nf: 'start', deck: 'ncph' });
  s.say({ nf: 'ready' });
  for (let i = 0; i < asks.length; i++) {
    const m = s.sent.at(-1)!;
    assert.equal(m.nf, 'take'); assert.equal(m.i, i); assert.equal(m.slide, asks[i]!.slide);
    assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.progress(i + 1, asks.length));
    s.say({ nf: 'shot', i: i + 5, svg: '<svg>late</svg>' });
    assert.equal(s.sent.at(-1), m, 'an answer for another figure is not taken');
    if (i === 1) s.say({ nf: 'miss', i, why: 'its state did not arrive' });
    else s.say({ nf: 'shot', i, svg: `<svg data-i="${i}"></svg>` });
  }
  assert.deepEqual(s.sent.at(-1), { nf: 'stop' }, 'the frame is told it is done');
  assert.equal(sheet.querySelector('iframe'), null, 'and let go');
  assert.ok(sheet.querySelector('.nf-pic'), 'the last figure drawn stands in its place');
  assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.done(asks.length - 1, asks.length));
  const go = sheet.querySelectorAll('button').find((b) => b.text === FIG_WORDS.open)!;
  assert.equal(go.getAttribute('data-fade'), 'on', 'Open the notes is offered, easing in (fade.tsx)');
  assert.equal(go.hasAttribute('inert'), false);
  assert.equal(kept.get('ncph'), undefined, 'a talk with a figure missing is drawn again next time');
  go.click();
  assert.ok(got.f, 'the notes are opened in the tap');
  assert.equal(got.f.size, asks.length - 1);
  assert.equal(got.f.get(asks[0]!.block), '<svg data-i="0"></svg>');
  assert.equal(got.f.has(asks[1]!.block), false, 'the figure that could not be drawn prints none');
  assert.equal(s.root.getAttribute('inert'), null, 'the app is given back');
  assert.equal(s.body.querySelector('.nf-sheet'), null, 'the sheet eases away and goes (fade.tsx fadeAway; the stand-in DOM has no animation, so at once)');
  assert.equal(s.listeners.length, 0);
});

test('a talk drawn whole is kept for the next Print notes; a frame that fails offers the notes without figures; Cancel lets everything go', async () => {
  const { drawFigures, FIG_WORDS } = await import('../src/ui/deck/figures/run.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const kept = new Map<string, ReadonlyMap<string, string>>();
  const d = (await loadBuiltin('ncph'))!, asks = figureAsks(d);
  const a = stage();
  const keep = (k: string, f: ReadonlyMap<string, string>) => { kept.set(k, f); };
  drawFigures(Promise.resolve(d), { doc: a.doc as unknown as Document, win: a.win as never, frameUrl: 'u', keep }, () => {});
  await tick();
  a.say({ nf: 'hello' }); a.say({ nf: 'ready' });
  for (let i = 0; i < asks.length; i++) a.say({ nf: 'shot', i, svg: '<svg></svg>' });
  assert.equal(kept.get('ncph')?.size, asks.length, 'kept whole');
  const mine = stage();
  drawFigures(Promise.resolve({ ...d, id: 'my-script', mine: true } as Deck), { doc: mine.doc as unknown as Document, win: mine.win as never, frameUrl: 'u', keep }, () => {});
  await tick();
  mine.say({ nf: 'hello' }); mine.say({ nf: 'ready' });
  for (let i = 0; i < asks.length; i++) mine.say({ nf: 'shot', i, svg: '<svg></svg>' });
  assert.equal(kept.has('my-script'), false, 'a script of your own can change, so it is never kept');

  const b = stage();
  let opened = 0;
  drawFigures(Promise.resolve(d), { doc: b.doc as unknown as Document, win: b.win as never, frameUrl: 'u' }, (f) => { opened = f.size + 1; });
  await tick();
  b.say({ nf: 'hello' }); b.say({ nf: 'failed', why: 'no WebGL' });
  const sb = b.body.querySelector('.nf-sheet')!;
  assert.equal(sb.querySelector('.nf-say')!.text, FIG_WORDS.failed);
  (sb.querySelectorAll('button').find((x) => x.text === FIG_WORDS.open)!).click();
  assert.equal(opened, 1, 'the notes open, with no figure');

  const c = stage();
  drawFigures(Promise.resolve({ ...d, slides: d.slides.map((x) => ({ ...x, scene: undefined, shot: undefined })) } as Deck), { doc: c.doc as unknown as Document, win: c.win as never, frameUrl: 'u' }, () => {});
  await tick();
  const sc = c.body.querySelector('.nf-sheet')!;
  assert.equal(sc.querySelector('.nf-say')!.text, FIG_WORDS.none, 'a talk with no figure says so and offers the notes at once');
  assert.equal(sc.querySelector('iframe'), null, 'no frame is started for it');

  const e = stage();
  drawFigures(Promise.resolve(d), { doc: e.doc as unknown as Document, win: e.win as never, frameUrl: 'u' }, () => { assert.fail('Cancel opens nothing'); });
  await tick();
  e.say({ nf: 'hello' });
  (e.body.querySelector('.nf-sheet')!.querySelectorAll('button').find((x) => x.text === FIG_WORDS.cancel)!).click();
  assert.deepEqual(e.sent.at(-1), { nf: 'stop' });
  assert.equal(e.listeners.length, 0);
  assert.equal(e.root.getAttribute('inert'), null);
  e.say({ nf: 'ready' });
  assert.deepEqual(e.sent.at(-1), { nf: 'stop' }, 'nothing is asked after Cancel');
});
