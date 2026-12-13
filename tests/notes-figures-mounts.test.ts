// Print notes with figures mounts and runs (owner, 13 Dec 2026; deck/figures/run.ts and notes-tab.ts), in node with the small stand-in DOM. In the notes' own tab (./?notes=<id>) the sheet
// is up at once, the frame is the app at the paper box's size and is told the talk, each figure is asked for in turn and its progress said, a figure that could not be drawn prints none,
// and once the last is in the frame is let go FIRST and then the notes are laid out with the figures, with no second tap (13 Dec, Mohammad: "No notes"). A frame that fails, a talk with no
// figure and "Notes without figures" lay out the notes without them; a talk that is not there says so on the sheet, and the tab stays.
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
/** The frame eases away (D_SMALL) before the notes are laid out; a little longer than that, of real time. */
const eased = () => new Promise((r) => setTimeout(r, 400));
const button = (sheet: FakeEl, words: string) => sheet.querySelectorAll('button').find((b) => b.text === words)!;

test('the tab draws each figure in the frame, says how far it has got, lets the frame go, then lays out the notes with them', async () => {
  const { drawFigures, FIG_WORDS } = await import('../src/ui/deck/figures/run.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const { NOTES_FRAME } = await import('../src/boot/started.ts');
  const d = (await loadBuiltin('ncph'))!, asks = figureAsks(d);
  const s = stage();
  const got: { f: ReadonlyMap<string, string> | null; frameThen: unknown } = { f: null, frameThen: undefined };
  const env = { doc: s.doc as unknown as Document, win: s.win as never, frameUrl: 'https://x.test/app/' };
  drawFigures(Promise.resolve(d), env, (f) => { got.f = f; got.frameThen = s.body.querySelector('iframe'); });
  const sheet = s.body.querySelector('.nf-sheet')!;
  assert.ok(sheet, 'the sheet is up at once');
  assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.opening);
  const skip = button(sheet, FIG_WORDS.skip);
  assert.equal(skip.getAttribute('data-fade'), 'on', 'the notes can be had without figures at any time');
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
  assert.equal(sheet.querySelector('iframe'), null, 'and let go (fadeAway; the stand-in DOM has no animation, so at once)');
  assert.ok(sheet.querySelector('.nf-pic'), 'the last figure drawn stands in its place');
  assert.equal(sheet.querySelector('.nf-title')!.text, FIG_WORDS.laying);
  assert.equal(sheet.querySelector('.nf-say')!.text, FIG_WORDS.done(asks.length - 1, asks.length));
  assert.equal(skip.getAttribute('data-fade'), 'off', 'the way out eases away once the notes are being laid out');
  assert.equal(s.listeners.length, 0, 'nothing more is listened for');
  assert.equal(got.f, null, 'the notes wait for the frame to be gone');
  await eased();
  const f = got.f as ReadonlyMap<string, string> | null;
  assert.ok(f, 'then they are laid out, with no tap');
  assert.equal(got.frameThen, null, 'never with the frame still there');
  assert.equal(f.size, asks.length - 1);
  assert.equal(f.get(asks[0]!.block), '<svg data-i="0"></svg>');
  assert.equal(f.has(asks[1]!.block), false, 'the figure that could not be drawn prints none');
});

test('a frame that fails, a talk with no figure, and Notes without figures lay out the notes without them', async () => {
  const { drawFigures, FIG_WORDS } = await import('../src/ui/deck/figures/run.ts');
  const d = (await loadBuiltin('ncph'))!;
  const b = stage();
  let opened = -1;
  drawFigures(Promise.resolve(d), { doc: b.doc as unknown as Document, win: b.win as never, frameUrl: 'u' }, (f) => { opened = f.size; });
  await tick();
  b.say({ nf: 'hello' }); b.say({ nf: 'failed', why: 'no WebGL' });
  assert.equal(b.body.querySelector('.nf-sheet')!.querySelector('.nf-say')!.text, FIG_WORDS.failed);
  await eased();
  assert.equal(opened, 0, 'the notes are laid out, with no figure');

  const c = stage();
  let none = -1;
  drawFigures(Promise.resolve({ ...d, slides: d.slides.map((x) => ({ ...x, scene: undefined, shot: undefined })) } as Deck), { doc: c.doc as unknown as Document, win: c.win as never, frameUrl: 'u' }, (f) => { none = f.size; });
  await tick();
  const sc = c.body.querySelector('.nf-sheet')!;
  assert.equal(sc.querySelector('.nf-say')!.text, FIG_WORDS.none, 'a talk with no figure says so');
  assert.equal(sc.querySelector('iframe'), null, 'no frame is started for it');
  await eased();
  assert.equal(none, 0);

  const e = stage();
  let skipped: ReadonlyMap<string, string> | null = null;
  drawFigures(Promise.resolve(d), { doc: e.doc as unknown as Document, win: e.win as never, frameUrl: 'u' }, (f) => { skipped = f; });
  await tick();
  e.say({ nf: 'hello' }); e.say({ nf: 'ready' }); e.say({ nf: 'shot', i: 0, svg: '<svg></svg>' });
  const se = e.body.querySelector('.nf-sheet')!;
  button(se, FIG_WORDS.skip).click();
  assert.deepEqual(e.sent.at(-1), { nf: 'stop' });
  assert.equal(e.listeners.length, 0);
  assert.equal(se.querySelector('.nf-say')!.text, FIG_WORDS.skipped);
  e.say({ nf: 'ready' });
  assert.deepEqual(e.sent.at(-1), { nf: 'stop' }, 'nothing is asked after it');
  await eased();
  assert.equal(skipped!.size, 0, 'the notes come without any figure, even one already drawn');
});

test('the notes tab: a talk that is not there says so on the sheet, and the tab stays', async () => {
  const { runNotesTab } = await import('../src/ui/deck/figures/notes-tab.ts');
  const { FIG_WORDS } = await import('../src/ui/deck/figures/run.ts');
  const { W } = await import('../src/ui/deck/words.ts');
  const s = stage();
  const win = Object.assign(s.win, { location: { origin: 'https://x.test', href: 'https://x.test/app/?notes=no-such-talk' } });
  runNotesTab('no-such-talk', { doc: s.doc as unknown as Document, win: win as unknown as Window });
  await tick(); await tick();
  const sheet = s.body.querySelector('.nf-sheet')!;
  assert.equal(sheet.querySelector('.nf-title')!.text, FIG_WORDS.cant);
  assert.equal(sheet.querySelector('.nf-say')!.text, W.notFound);
  assert.equal(sheet.querySelector('iframe')?.getAttribute('src') ?? null, null, 'no frame is started');
});

test('the notes tab draws in a frame of the app itself, at the address without ?notes', async () => {
  const { runNotesTab } = await import('../src/ui/deck/figures/notes-tab.ts');
  const s = stage();
  const win = Object.assign(s.win, { location: { origin: 'https://x.test', href: 'https://x.test/app/?notes=ncph' } });
  const run = runNotesTab('ncph', { doc: s.doc as unknown as Document, win: win as unknown as Window });
  for (let i = 0; i < 50 && !(s.body.querySelector('iframe') as unknown as { src?: string } | null)?.src; i++) await tick();
  assert.equal((s.body.querySelector('iframe') as unknown as { src: string }).src, 'https://x.test/app/', 'the frame is the app, not another notes page');
  s.say({ nf: 'hello' });
  assert.deepEqual(s.sent.at(-1), { nf: 'start', deck: 'ncph' });
  run.tell('done', 'here');
  assert.deepEqual(s.sent.at(-1), { nf: 'stop' }, 'what the sheet says last stops the frame and its waits');
});
