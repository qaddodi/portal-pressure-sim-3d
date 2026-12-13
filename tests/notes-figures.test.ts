// The slides' figures in the Lecture notes (owner, 13 Dec 2026, recs.md option A: drawn on the reader's device when Print notes is pressed, the app's own names as real text).
// The pure parts over every talk: which blocks print a figure, the SVG the frame writes, where the notes place it and its key; the frame's paper room and its sealed storage.
// The flow itself mounts in tests/notes-figures-mounts.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import type { Deck } from '../src/decks/schema.ts';
import { figureAsks, pictureSig, showsFigure, boxFor, BOX } from '../src/ui/deck/figures/blocks.ts';
import { figureSvg, figureWords, fontParts } from '../src/ui/deck/figures/svg.ts';
import { isFigureMsg } from '../src/ui/deck/figures/protocol.ts';
import { handoutHTML, figKeyHTML, blocksOf } from '../src/ui/deck/handout.ts';
import { planLayout, setBareRoom, barePlan } from '../src/ui/layout/plan.ts';
import { fluid } from '../src/scene/labels/type.ts';
import { isNotesFrame, sealStorage, NOTES_FRAME } from '../src/boot/started.ts';
import type { Item } from '../src/ui/shell/figure-image.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));

test('a talk prints a figure only on blocks the room sees one on, and only where the picture changes; at the block\'s last card', async () => {
  let blocks = 0, figs = 0;
  for (const d of await all()) {
    const asks = figureAsks(d), byId = new Map(d.slides.map((s) => [s.id, s]));
    const bs = blocksOf(d);
    blocks += bs.length; figs += asks.length;
    let prev = '';
    for (const a of asks) {
      const s = byId.get(a.slide)!, b = bs.find((x) => x.parts[0]!.id === a.block)!;
      assert.ok(b, `${d.id}/${a.block}: a block of the notes`);
      assert.equal(b.parts.at(-1)!.id, a.slide, `${d.id}/${a.block}: drawn at its last card`);
      assert.ok(showsFigure(s), `${d.id}/${a.slide}: shows the figure (no table, no centred panel)`);
      assert.equal(a.lens, s.scene?.lens ?? null);
      assert.notEqual(pictureSig(s), prev, `${d.id}/${a.slide}: the same picture as the block before it is not printed twice`);
      prev = pictureSig(s);
    }
    for (const b of bs) if (b.parts.at(-1)!.table) assert.ok(!asks.some((a) => a.block === b.parts[0]!.id), `${d.id}/${b.parts[0]!.id}: a summary table prints no figure`);
  }
  // (recs.md counted about 378 of 521 blocks with a figure: some, never all)
  assert.ok(figs > blocks / 4 && figs < blocks, `${figs} figures over ${blocks} blocks`);
});

test('the paper box: a subject taller than wide is drawn upright, and both boxes take the phone\'s label sizes', () => {
  assert.equal(boxFor(0.62), 'tall');
  assert.equal(boxFor(1.4), 'wide');
  for (const b of Object.values(BOX)) assert.equal(fluid(b), 0, `${b.w} x ${b.h}: phone label sizes`);
});

test('the frame stands no card: the room is the whole box, the pill keeps nothing out', () => {
  const vp = { w: 340, h: 280, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
  const needs = [{ id: 'teach' as const, slot: 'words' as const, h: 200 }, { id: 'ladder' as const, slot: 'data' as const, h: 180 }];
  assert.ok(planLayout(vp, needs).cards.length > 0, 'a person\'s page still lays its cards out');
  setBareRoom(true);
  try {
    const p = planLayout(vp, needs);
    assert.deepEqual(p.cards, []);
    assert.deepEqual(p.free, { x: 0, y: 0, w: 340, h: 280 });
    assert.equal(p.pillKey.w * p.pillKey.h, 0);
    assert.deepEqual(p, barePlan(vp));
  } finally { setBareRoom(false); }
});

const text = (over: Partial<Extract<Item, { k: 'text' }>> = {}): Item => ({
  k: 'text', text: 'Portal vein 18.6', x: 110, y: 60, w: 90, font: 'normal 600 12px Inter, "Helvetica Neue", sans-serif', fill: '#333', halo: 'rgb(255, 255, 255)', haloW: 3, spacing: 0, rot: 0, alpha: 1, ...over,
});

test('the figure SVG: the picture once, the names as real text with their halo, leaders and shapes, moved to the box\'s corner; faded and off-box ones left out', () => {
  const stage = { x: 100, y: 20, w: 340, h: 280 };
  const items: Item[] = [
    text(),
    text({ text: 'leaving', alpha: 0.2 }),
    text({ text: 'off the box', x: 900 }),
    { k: 'line', x1: 120, y1: 70, x2: 160, y2: 120, w: 1, color: '#555', alpha: 1 },
    { k: 'path', d: 'M0 0L10 10', m: [1, 0, 0, 1, 130, 40], fill: null, stroke: '#666', sw: 1.5, join: 'round', cap: 'round', alpha: 0.8 },
    { k: 'box', x: 140, y: 80, w: 20, h: 20, r: 10, fill: { angle: 90, stops: [[0, '#000'], [1, '#fff']] }, bw: 1, bc: '#222', alpha: 1 },
    text({ text: 'A < B & "C"' }),
  ];
  const svg = figureSvg({ stage, picture: 'data:image/jpeg;base64,AAAA', items, label: 'Wedge: Portal vein 18.6' });
  assert.match(svg, /^<svg [^>]*viewBox="0 0 340 280"[^>]*role="img"[^>]*aria-label="Wedge: Portal vein 18.6">/);
  assert.equal(svg.split('<image ').length - 1, 1, 'one picture');
  assert.match(svg, /<text x="10" y="40" dominant-baseline="central" font-style="normal" font-weight="600" font-size="12" font-family="Inter, &quot;Helvetica Neue&quot;, sans-serif" fill="#333" stroke="rgb\(255, 255, 255\)" stroke-width="3" stroke-linejoin="round" paint-order="stroke">Portal vein 18.6<\/text>/);
  assert.ok(!svg.includes('leaving') && !svg.includes('off the box'), 'only settled names on the box');
  assert.match(svg, /<line x1="20" y1="50" x2="60" y2="100"/);
  assert.match(svg, /<path d="M0 0L10 10" transform="translate\(-100 -20\) matrix\(1 0 0 1 130 40\)" fill="none" stroke="#666"[^>]*opacity="0.8"\/>/);
  assert.match(svg, /<linearGradient id="g0"[^>]*><stop offset="0" stop-color="#000"\/><stop offset="1" stop-color="#fff"\/><\/linearGradient>/);
  assert.match(svg, /<rect x="40" y="60" width="20" height="20" rx="10" fill="url\(#g0\)" stroke="#222" stroke-width="1"\/>/);
  assert.ok(svg.includes('A &lt; B &amp; &quot;C&quot;'), 'words are escaped');
  assert.equal(figureWords(items, stage), 'Portal vein 18.6, A < B & "C"');
  assert.deepEqual(fontParts('italic 700 16.5px Inter'), { style: 'italic', weight: '700', size: 16.5, family: 'Inter' });
  assert.equal(fontParts('12px Inter'), null);
  const turned = figureSvg({ stage, picture: 'data:,', items: [text({ rot: Math.PI / 2 })], label: 'x' });
  assert.match(turned, /transform="rotate\(90 55 40\)"/);
});

test('the frame and the page say only well-formed things to each other', () => {
  assert.ok(isFigureMsg({ nf: 'take', i: 0, slide: 'a', title: 'A' }));
  assert.ok(isFigureMsg({ nf: 'shot', i: 2, svg: '<svg></svg>' }));
  assert.ok(!isFigureMsg({ nf: 'shot', i: 2, svg: '<script>' }), 'a figure is an SVG');
  assert.ok(!isFigureMsg({ nf: 'take', i: -1, slide: 'a', title: 'A' }));
  assert.ok(!isFigureMsg({ capture: 'hello' }));
  assert.ok(!isFigureMsg(null));
});

test('the notes place each figure under its block\'s key line, inside the block\'s top, with its lens key in words; the notes without figures are as they were', async () => {
  const d = (await loadBuiltin('ncph'))!;
  const asks = figureAsks(d);
  assert.ok(asks.length >= 3, 'NCPH has figures');
  const figs = new Map(asks.map((a) => [a.block, `<svg data-fig="${a.block}"></svg>`]));
  const plain = handoutHTML(d, []), withFigs = handoutHTML(d, [], '', undefined, figs);
  assert.ok(!plain.includes('class="fig"'), 'no figure without figures');
  assert.ok(!plain.includes('The figures were drawn by the app'));
  assert.ok(withFigs.includes('The figures were drawn by the app'), 'the foot says where the figures came from');
  for (const a of asks) {
    const at = withFigs.indexOf(`data-fig="${a.block}"`);
    assert.ok(at > 0, `${a.block}: printed`);
    const sec = withFigs.lastIndexOf('<section class="slide">', at), top = withFigs.indexOf('<div class="top">', sec), topEnd = withFigs.indexOf('</div>\n', withFigs.indexOf('<figure class="fig">', sec));
    assert.ok(top > sec && top < at, `${a.block}: inside the block's top`);
    const key = withFigs.indexOf('class="line-say"', sec);
    if (key > 0 && key < at) assert.ok(key < at, 'under the key line');
    assert.ok(topEnd > at);
  }
  assert.equal(withFigs.split('<figure class="fig">').length - 1, asks.length);
  // (a block not asked for prints none: the map is by the block's first slide)
  assert.equal(handoutHTML(d, [], '', undefined, new Map([['no-such-slide', '<svg></svg>']])).includes('class="fig"'), false);
});

test('a figure\'s key: the lens\'s name, unit, end numbers and colours, from the app\'s own key; none for Anatomy', () => {
  const k = figKeyHTML('pressure');
  assert.match(k, /^<p class="fig-key"><span class="fk-name">Pressure, mmHg<\/span>/);
  assert.match(k, /class="fk-bar" style="background: linear-gradient\(in oklab to right/);
  assert.equal(figKeyHTML('neutral'), '');
  assert.equal(figKeyHTML(null), '');
  assert.equal(figKeyHTML('no-such-lens'), '');
});

test('the figure frame is told apart by its name, and its storage writes are dropped while its reads work', () => {
  const top = { name: NOTES_FRAME } as Window;
  assert.equal(isNotesFrame({ name: NOTES_FRAME, parent: top } as unknown as Window), true);
  const self = { name: NOTES_FRAME } as { name: string; parent?: unknown };
  self.parent = self;
  assert.equal(isNotesFrame(self as unknown as Window), false, 'a page standing alone is not the frame');
  assert.equal(isNotesFrame({ name: 'other', parent: top } as unknown as Window), false);
  const data = new Map<string, string>([['kept', 'yes']]);
  class FakeStorage { getItem(k: string) { return data.get(k) ?? null; } setItem(k: string, v: string) { data.set(k, v); } removeItem(k: string) { data.delete(k); } clear() { data.clear(); } }
  sealStorage({ Storage: FakeStorage as unknown as { prototype: Storage } });
  const s = new FakeStorage();
  s.setItem('kept', 'overwritten'); s.removeItem('kept'); s.clear();
  assert.equal(s.getItem('kept'), 'yes');
});
