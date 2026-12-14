// The slides' figures in the Lecture notes (owner, 13 Dec 2026, recs.md option A: drawn on the reader's device when Print notes is pressed, the app's own names as real text).
// The pure parts over every talk: which blocks print a figure, the SVG the frame writes, where the notes place it and its key; the frame's paper room and its sealed storage.
// The flow itself mounts in tests/notes-figures-mounts.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import type { Deck, Slide } from '../src/decks/schema.ts';
import { figureAsks, patientStates, figKey, FIG_MAX, showsFigure, boxFor, BOX } from '../src/ui/deck/figures/blocks.ts';
import { figureSvg, figureWords, fontParts, nameGroups } from '../src/ui/deck/figures/svg.ts';
import { GROW_MAX, NAME_PT, growNames, growTransform, parseName } from '../src/ui/deck/figures/grow.ts';
import { handoutHTML, figKeyHTML, blocksOf } from '../src/ui/deck/handout.ts';
import { planLayout, setBareRoom, barePlan } from '../src/ui/layout/plan.ts';
import { fluid } from '../src/scene/labels/type.ts';
import { isNotesFrame, sealStorage, NOTES_FRAME } from '../src/boot/started.ts';
import type { Item } from '../src/ui/shell/figure-image.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));

test('a talk prints a figure only on blocks the room sees one on, and each is news: never a picture the last figures already show; the end of a block last', async () => {
  let blocks = 0, figs = 0;
  for (const d of await all()) {
    const asks = figureAsks(d), byId = new Map(d.slides.map((s) => [s.id, s]));
    const bs = blocksOf(d);
    blocks += bs.length; figs += asks.length;
    const keys = new Set<string>();
    for (const a of asks) {
      assert.ok(!keys.has(a.block), `${d.id}/${a.block}: one key a figure`);
      keys.add(a.block);
      const s = byId.get(a.slide)!, b = bs.find((x) => x.parts[0]!.id === a.of)!;
      assert.ok(b, `${d.id}/${a.of}: a block of the notes`);
      assert.ok(b.parts.some((p) => p.id === a.slide), `${d.id}/${a.block}: drawn at a card of its block`);
      assert.ok(showsFigure(s), `${d.id}/${a.slide}: shows the figure (no table, no centred panel)`);
      assert.match(a.block, new RegExp(`^${a.of.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}(#[2-4])?$`), `${d.id}/${a.block}: the block's key`);
    }
    for (const of of new Set(asks.map((a) => a.of))) {
      const mine = asks.filter((a) => a.of === of);
      assert.ok(mine.length <= FIG_MAX, `${d.id}/${of}: at most ${FIG_MAX} figures`);
      mine.forEach((a, k) => assert.equal(a.block, figKey(of, k + 1), `${d.id}/${of}: keys in print order`));
      assert.equal(mine.at(-1)!.at.k, 'end', `${d.id}/${of}: the end prints last`);
      assert.equal(mine.filter((a) => a.at.k === 'end').length, 1, `${d.id}/${of}: the end once`);
      assert.equal(mine.at(-1)!.slide, bs.find((x) => x.parts[0]!.id === of)!.parts.at(-1)!.id, `${d.id}/${of}: the end is the block's last card`);
    }
    for (const b of bs) if (b.parts.at(-1)!.table) assert.ok(!asks.some((a) => a.of === b.parts[0]!.id), `${d.id}/${b.parts[0]!.id}: a summary table prints no figure`);
  }
  // (recs.md counted about 378 of 521 blocks with a figure: some, never all)
  assert.ok(figs > blocks / 4 && figs < blocks * 1.2, `${figs} figures over ${blocks} blocks`);
});

test('the patient a slide stands on is the one the talk is on there: a slide that sets none keeps the one before it, and sameAs goes back', () => {
  const sl = (id: string): Slide => ({ id, kicker: '', title: id, line: '', notes: '' } as Slide);
  const d = { slides: [sl('a'), sl('b'), sl('c'), sl('d'), sl('e')] };
  const cs = { slides: [{ id: 'a', preset: 'csph' }, { id: 'b' }, { id: 'c', params: { x: 1 } }, { id: 'd' }, { id: 'e', sameAs: 'a' }] };
  const k = patientStates(d, cs);
  assert.equal(k[0], k[1], 'b sets nothing: a\'s patient');
  assert.notEqual(k[1], k[2], 'c changes the parameters: another patient');
  assert.equal(k[2], k[3], 'd sets nothing: c\'s patient');
  assert.equal(k[4], k[0], 'e restores a\'s settled state');
});

test('a talk that goes through several camera views on one slide prints each (the lobule dive), the slide\'s end last; a talk of one view prints one', async () => {
  const lobule = figureAsks((await loadBuiltin('lobule'))!).filter((a) => a.of === 'lobule');
  assert.deepEqual(lobule.map((a) => a.at), [{ k: 'view', n: 0 }, { k: 'view', n: 1 }, { k: 'view', n: 2 }, { k: 'end' }]);
  assert.deepEqual(lobule.map((a) => a.block), ['lobule', 'lobule#2', 'lobule#3', 'lobule#4']);
  for (const a of figureAsks((await loadBuiltin('circulation'))!)) assert.equal(a.at.k, 'end');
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

test('a name is kept whole on paper: its words, value and unit and the chip under them are one group with their box and smallest letters; a leader and a lone ground stay out', () => {
  const at = { x: 100, y: 20 };
  const items: Item[] = [
    { k: 'line', x1: 120, y1: 70, x2: 160, y2: 120, w: 1, color: '#555', alpha: 1 },
    text({ text: 'Portal vein', x: 110, y: 60, w: 70 }),
    text({ text: '18.6', x: 182, y: 60, w: 26, font: 'normal 600 16px Inter' }),
    { k: 'box', x: 300, y: 200, w: 30, h: 8, r: 0, fill: '#eee', bw: 0, bc: '', alpha: 1 },
    text({ text: 'Spleen', x: 300, y: 150, w: 40 }),
    text({ text: 'turned', rot: Math.PI / 2, x: 400, y: 150 }),
  ];
  const gs = nameGroups(items, at);
  assert.deepEqual(gs.map((g) => g.of), [[1, 2], [4]], 'the name and its value together; the leader, the lone ground and a turned text in no group');
  assert.deepEqual(gs[0]!.box, { x: 10, y: 30, w: 98, h: 20, f: 12 });
  const svg = figureSvg({ stage: { ...at, w: 340, h: 280 }, picture: 'data:,', items, label: 'x' });
  assert.ok(svg.indexOf('<line') < svg.indexOf('<g data-name="10 30 98 20 12">'), 'the leader runs under the name');
  assert.deepEqual(parseName('10 30 98 20 12'), gs[0]!.box);
  assert.equal(parseName('10 30 0 20 12'), null);
});

test('on paper a name grows toward 8 pt about its middle, never past the figure, the words beside it or another name it did not meet on the screen', () => {
  const stage = { w: 800, h: 600 }, unit = 100 / 800;   // a Mac's room printed 100 mm wide: 12 px names would print at 4.3 pt
  const lone = growNames([{ x: 380, y: 290, w: 40, h: 15, f: 12 }], stage, unit);
  assert.ok(Math.abs(lone[0]!.k * 12 * unit - (NAME_PT * 25.4) / 72) < 0.01, 'a lone name reaches 8 pt');
  assert.ok(growNames([{ x: 380, y: 290, w: 40, h: 15, f: 4 }], stage, unit)[0]!.k <= GROW_MAX);
  assert.deepEqual(growNames([{ x: 100, y: 100, w: 40, h: 15, f: 20 }], stage, 1), [{ k: 1, dx: 0, dy: 0 }], 'a name already over 8 pt is left as it is');
  // (at the figure's edge it is moved in, not cut)
  const edge = growNames([{ x: 760, y: 0, w: 40, h: 15, f: 12 }], stage, unit)[0]!;
  const box = { x: 760, y: 0, w: 40, h: 15, f: 12 }, w = box.w * edge.k, x = box.x + box.w / 2 - w / 2 + edge.dx;
  assert.ok(x + w <= 800 + 0.1 && x >= -0.1, 'inside the figure');
  // (beside a plate's words: never past their edge)
  const r = growNames([box], stage, unit, () => 700)[0]!;
  assert.ok(box.x + box.w / 2 + (box.w * r.k) / 2 + r.dx <= 700 + 0.1);
  // (two names close on the screen do not meet when grown)
  const two = [{ x: 100, y: 100, w: 60, h: 15, f: 12 }, { x: 100, y: 120, w: 60, h: 15, f: 12 }];
  const g = growNames(two, stage, unit), bs = two.map((b, i) => ({ y: b.y + b.h / 2 - (b.h * g[i]!.k) / 2 + g[i]!.dy, h: b.h * g[i]!.k }));
  assert.ok(bs[0]!.y + bs[0]!.h <= bs[1]!.y + 0.1, 'they clear');
  assert.ok(g[0]!.k > 1, 'and still grow as far as they can');
  assert.equal(growTransform(two[0]!, { k: 2, dx: 0, dy: 0 }), 'translate(130 107.5) scale(2) translate(-130 -107.5)');
});

test('the notes place each figure under its block\'s key line, inside the block\'s top, with its lens key in words; the notes without figures are as they were', async () => {
  const d = (await loadBuiltin('ncph'))!;
  const asks = figureAsks(d);
  assert.ok(asks.length >= 3, 'NCPH has figures');
  const figs = new Map(asks.map((a) => [a.block, `<svg data-fig="${a.block}"></svg>`]));
  const plain = handoutHTML(d, []), withFigs = handoutHTML(d, [], '', undefined, figs);
  assert.ok(!plain.includes('class="fig"'), 'no figure without figures');
  assert.ok(!plain.includes('The figures were drawn at the same time'));
  assert.ok(withFigs.includes('The figures were drawn at the same time'), 'the foot says where the figures came from');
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

test('the snapshot walk takes a slide\'s other camera view at its own beat, a card in front counted; the end at the slide\'s last picture', async () => {
  const { itemFor } = await import('../src/ui/deck/figures/snap-walk.ts');
  const items = [{ slideId: 's', stop: 4, beat: 3, step: null, stepsOf: 0, id: 'end' }, { slideId: 'z', stop: 5, beat: 0, step: null, stepsOf: 0, id: 'z' }];
  const target = (stop: number, beat: number): string => `s${stop}b${beat}`;
  assert.equal(itemFor(items, { slide: 's', at: { k: 'end' } }, 0, target)!.id, 'end');
  assert.deepEqual(itemFor(items, { slide: 's', at: { k: 'view', n: 1 } }, 0, target), { slideId: 's', stop: 4, beat: 1, step: null, stepsOf: 0, id: 's4b1' });
  assert.equal(itemFor(items, { slide: 's', at: { k: 'view', n: 1 } }, 1, target)!.beat, 2, 'a case card in front is a beat of its own');
  assert.equal(itemFor(items, { slide: 'nope', at: { k: 'end' } }, 0, target), null);
});
