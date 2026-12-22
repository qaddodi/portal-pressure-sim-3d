// The slides' figures in the Lecture notes (owner, 13 Dec 2026, recs.md option A: drawn on the reader's device when Print notes is pressed, the app's own names as real text).
// The pure parts over every talk: which blocks print a figure, the SVG the frame writes, where the notes place it and its key; the frame's paper room and its sealed storage.
// The flow itself mounts in tests/notes-figures-mounts.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import type { Deck, Slide } from '../src/decks/schema.ts';
import { figureAsks, patientStates, figKey, FIG_MAX, showsFigure, boxFor, BOX, NO_PATIENT_TOOLS } from '../src/ui/deck/figures/blocks.ts';
import { figureSvg, figureWords, fontParts, nameGroups } from '../src/ui/deck/figures/svg.ts';
import { TYPE } from '../src/ui/deck/notes-type.ts';
import { GROW_MAX, NAME_PT, PRINT_CAPTION_PT, PRINT_NAME_PT, PLATE_AIR, evenName, growNames, growTransform, parseName, placeFit, placeNames, stackOf } from '../src/ui/deck/figures/grow.ts';
import { legendOf, namesOf } from '../src/ui/deck/figures/legend.ts';
import { keyModel } from '../src/scene/labels/key.ts';
import { KEY_MM, captionMm } from '../src/ui/deck/notes-wrap.ts';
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
    // (a button group's other figures are asked for under keys of their own, `<block>#2`: tests/notes-button-states.test.ts)
    const asks = figureAsks(d).filter((a) => !a.button || a.button.k === 0), byId = new Map(d.slides.map((s) => [s.id, s]));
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
      assert.match(a.block, new RegExp(`^${a.of.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}(#[2-6])?$`), `${d.id}/${a.block}: the block's key`);
      // (a slide whose buttons change its figure is a group, asked for whole even where its own state repeats the block before: states.ts)
    }
    for (const of of new Set(asks.map((a) => a.of))) {
      const mine = asks.filter((a) => a.of === of);
      assert.ok(mine.length <= FIG_MAX, `${d.id}/${of}: at most ${FIG_MAX} figures`);
      mine.forEach((a, k) => assert.equal(a.block, figKey(of, k + 1), `${d.id}/${of}: keys in print order`));
      // (a slide's slider prints its series along the slider, no end of its own: slider-stops.ts, tests/notes-slider-stops.test.ts)
      // (a procedure's steps print its series, the last step the end: proc-steps.ts, tests/notes-proc-steps.test.ts)
      const along = mine.some((a) => a.at.k === 'slider'), steps = mine.some((a) => a.at.k === 'step');
      const isEnd = (m: typeof mine[number]['at']): boolean => m.k === 'end' || (m.k === 'rest' && m.rest === 'end') || (m.k === 'step' && m.n === m.of - 1);
      const last = mine.at(-1)!.at;
      assert.ok(along ? last.k === 'slider' : isEnd(last), `${d.id}/${of}: the end prints last`);
      // (a procedure slide that is also a compare row: the last step is the slide's own end, and each other button is pressed at the end)
      assert.equal(mine.filter((a) => isEnd(a.at)).length, along ? 0 : 1 + (steps ? mine.filter((a) => a.button).length : 0), `${d.id}/${of}: the end once`);
      // (a slide cut into cards plays its procedure on one of them, which the steps are drawn at)
      if (!steps) assert.equal(mine.at(-1)!.slide, bs.find((x) => x.parts[0]!.id === of)!.parts.at(-1)!.id, `${d.id}/${of}: the end is the block's last card`);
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
  assert.deepEqual(lobule.map((a) => a.label), ['Portal tract', 'Sinusoid', 'Central vein', 'Whole lobule'], 'each panel named for the place it shows');
  for (const a of figureAsks((await loadBuiltin('circulation'))!)) { assert.equal(a.at.k, 'end'); assert.equal(a.label, null, 'a block of one figure has no panel label'); }
});

test('a paper\'s own cohort or the pooled trials print no figure: the patient left on the figure is not who the text is about', async () => {
  let seen = 0;
  for (const d of await all()) {
    const asks = new Set(figureAsks(d).map((a) => a.slide));
    for (const s of d.slides) {
      const kind = String((s.tool as { kind?: unknown } | undefined)?.kind ?? '');
      if (!NO_PATIENT_TOOLS.includes(kind)) continue;
      seen++;
      assert.ok(!showsFigure(s) && !asks.has(s.id), `${d.id}/${s.id}: a ${kind} card prints no figure`);
    }
  }
  assert.ok(seen >= 10, `${seen} such slides found`);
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
  assert.deepEqual(gs.map((g) => g.of), [[1, 2], [4], [5]], 'the name and its value together; a turned text a name of its own; the leader and the lone ground in no group');
  assert.deepEqual(gs[0]!.box, { x: 10, y: 30, w: 98, h: 20, f: 12 });
  const svg = figureSvg({ stage: { ...at, w: 340, h: 280 }, picture: 'data:,', items, label: 'x' });
  assert.ok(svg.indexOf('<line') < svg.indexOf('<g data-name="10 30 98 20 12">'), 'the leader runs under the name');
  assert.deepEqual(parseName('10 30 98 20 12'), gs[0]!.box);
  assert.equal(parseName('10 30 0 20 12'), null);
});

test('two names that each carry their own point stay two names however near the screen set them, and the texts of one name that share a point stay one (Sites Fig. 10: "Portal venule" under "Central vein")', () => {
  const at = { x: 0, y: 0 };
  const lab = (x: number, y: number) => ({ x, y });
  const items: Item[] = [
    text({ text: 'Central vein', x: 100, y: 100, w: 80, lab: lab(300, 200) }),
    text({ text: '+10 mmHg', x: 184, y: 100, w: 60, lab: lab(300, 200) }),
    text({ text: 'Portal venule', x: 100, y: 114, w: 90, lab: lab(700, 90) }),
    text({ text: '+9 mmHg', x: 194, y: 114, w: 54, lab: lab(700, 90) }),
  ];
  assert.deepEqual(nameGroups(items, at).map((g) => g.of), [[0, 1], [2, 3]], 'one name per point, the name and its value together');
});

test('on paper a name grows to the type scale\'s 8 pt about its middle, never past the figure or the words beside it, and is never made smaller to clear another name', () => {
  const stage = { w: 800, h: 600 }, unit = 100 / 800;   // a Mac's room printed 100 mm wide: 12 px names would print at 4.3 pt
  const lone = growNames([{ x: 380, y: 290, w: 40, h: 15, f: 12 }], stage, unit);
  assert.ok(Math.abs(lone[0]!.k * 12 * unit - (NAME_PT * 25.4) / 72) < 0.01, 'a lone name reaches the printed name size');
  assert.ok(growNames([{ x: 380, y: 290, w: 40, h: 15, f: 4 }], stage, unit)[0]!.k <= GROW_MAX);
  assert.deepEqual(growNames([{ x: 100, y: 100, w: 40, h: 15, f: 20 }], stage, 1), [{ k: 1, dx: 0, dy: 0 }], 'a name already over 8 pt is left as it is');
  // (at the figure's edge it is moved in, not cut)
  const edge = growNames([{ x: 760, y: 0, w: 40, h: 15, f: 12 }], stage, unit)[0]!;
  const box = { x: 760, y: 0, w: 40, h: 15, f: 12 }, w = box.w * edge.k, x = box.x + box.w / 2 - w / 2 + edge.dx;
  assert.ok(x + w <= 800 + 0.1 && x >= -0.1, 'inside the figure');
  // (beside a plate's words: never past their edge)
  const r = growNames([box], stage, unit, () => 700)[0]!;
  assert.ok(box.x + box.w / 2 + (box.w * r.k) / 2 + r.dx <= 700 + 0.1);
  // (two names close on the screen both grow to 8 pt, one size: where they then meet, names-dom.ts slides one or leaves it off, never sets them smaller)
  const two = [{ x: 100, y: 100, w: 60, h: 15, f: 12 }, { x: 100, y: 120, w: 60, h: 15, f: 12 }];
  const g = growNames(two, stage, unit);
  assert.ok(g.every((x) => Math.abs(x.k - lone[0]!.k) < 0.001), 'both at 8 pt');
  assert.equal(growTransform(two[0]!, { k: 2, dx: 0, dy: 0 }), 'translate(130 107.5) scale(2) translate(-130 -107.5)');
});

test('the notes place each figure under its block\'s key line, inside the block\'s top, with its lens key in words; the notes without figures are as they were', async () => {
  const d = (await loadBuiltin('ncph'))!;
  // (a slider's or a procedure's later figures are the group's panels, printed as one figure with the first: tests/notes-figure-group.test.ts)
  const asks = figureAsks(d).filter((a) => (a.at.k !== 'slider' || a.at.n === 1) && (a.at.k !== 'step' || a.at.n === 0));
  assert.ok(asks.length >= 3, 'NCPH has figures');
  const figs = new Map(asks.map((a) => [a.block, `<svg data-fig="${a.block}"><text>Portal vein 21.0</text></svg>`]));
  const plain = handoutHTML(d, []), withFigs = handoutHTML(d, [], '', undefined, figs);
  assert.ok(!plain.includes('class="fig"'), 'no figure without figures');
  for (const html of [plain, withFigs]) {
    assert.ok(html.includes('Patient values and figures are illustrative.'), 'the foot says the values and figures are illustrative');
    assert.ok(!/drawn at the same time|computed when these notes/.test(html), 'the foot is no log of when the pages were made');
  }
  for (const a of asks) {
    const at = withFigs.indexOf(`data-fig="${a.block}"`);
    assert.ok(at > 0, `${a.block}: printed`);
    const sec = withFigs.lastIndexOf('<section class="slide">', at), top = withFigs.indexOf('<div class="top">', sec), topEnd = withFigs.indexOf('</div>\n', withFigs.indexOf('<figure class="fig">', sec));
    assert.ok(top > sec && top < at, `${a.block}: inside the block's top`);
    const key = withFigs.indexOf('class="line-say"', sec);
    if (key > 0 && key < at) assert.ok(key < at, 'under the key line');
    assert.ok(topEnd > at);
  }
  // (each ask prints once; alike figures fold into one figure's panels (pair-alike.ts: the PSVD venule and nodules slides), so there are never more figures than asks)
  assert.equal(withFigs.split('data-fig="').length - 1, asks.length);
  assert.ok(withFigs.split('<figure class="fig">').length - 1 <= asks.length, 'no more figures than asks');
  // (a block not asked for prints none: the map is by the block's first slide)
  assert.equal(handoutHTML(d, [], '', undefined, new Map([['no-such-slide', '<svg></svg>']])).includes('class="fig"'), false);
});

test('a figure\'s key: the lens\'s end numbers and colours, the unit once after the top end, swatches in full words; none for Anatomy', () => {
  const k = figKeyHTML('pressure');
  assert.match(k, /^<p class="fig-key fig-scale" data-key="[^"]+"><span class="fk-legend">/);
  assert.match(k, /class="fk-bar" style="background: linear-gradient\(in oklab to right/);
  // (the top end is the lens's own, never typed here: it went from 30 to "≥45" with the ramp's new stop, 20 Dec, audit F-6)
  const top = keyModel('pressure', 'light')!.scale!.hi;
  assert.ok(k.includes(`<span class="n">${top} mmHg</span></span></span></p>`), 'the unit stands after the top end, which closes the scale');
  assert.equal(k.split('mmHg').length - 1, 1, 'the unit stands once');
  assert.ok(!k.includes('fk-name'), 'what the colours count is the legend\'s: the key carries no name');
  const o = figKeyHTML('origin');
  for (const w of ['Superior mesenteric', 'Inferior mesenteric', 'Splenic', 'Systemic', 'Hepatic artery']) assert.ok(o.includes(`</span>${w}</span>`), `${w}: a swatch in words, not SMV, IMV, SV`);
  assert.equal(figKeyHTML('neutral'), '');
  assert.equal(figKeyHTML(null), '');
  assert.equal(figKeyHTML('no-such-lens'), '');
});

test('a name set as one text of spaced letters is the word again in the legend, never "E s o p h a g u s" (hvpg Fig. 11, 15 Dec)', () => {
  const g = (words: string[], y: number): string => `<g data-name="0 ${y} 60 16 12">${words.map((w, i) => `<text x="${i * 40}" y="${y}" font-size="12">${w}</text>`.repeat(2)).join('')}</g>`;
  const svg = `<svg>${g(['E S O P H A G U S'], 5)}${g(['S P L E E N'], 30)}${g(['Portal', 'vein'], 60)}</svg>`;
  assert.deepEqual(namesOf(svg), ['esophagus', 'spleen', 'portal vein']);
  assert.ok(!/\b\w \w \w/.test(legendOf({ view: 'body', lens: 'pressure', key: keyModel('pressure', 'light'), names: namesOf(svg) }).sentence), 'no letters a space apart in the sentence');
});

test('a figure\'s legend: its number, a short title and one sentence that says what the figure shows, from the slide\'s view and lens and the names the figure carries', () => {
  const g = (name: string, ...words: string[]): string => `<g data-name="${name}">${words.map((w, i) => `<text x="${i * 40}" y="5" font-size="12">${w}</text>`.repeat(2)).join('')}</g>`;
  const svg = `<svg>${g('0 20 90 16 12', 'Portal', 'vein', '9.5', 'mmHg')}${g('0 5 60 16 12', 'S', 'P', 'L', 'E', 'E', 'N')}${g('0 40 60 16 12', 'IVC', '5.4', 'mmHg')}${g('0 60 60 16 12', 'Portal', 'vein', '9.5')}</svg>`;
  assert.deepEqual(namesOf(svg), ['spleen', 'portal vein', 'IVC'], 'the names, top down, each once, with their readings left out, letters joined, a long capital name in lower case');
  const k = keyModel('pressure', 'light');
  const l = legendOf({ view: 'body', lens: 'pressure', key: k, names: namesOf(svg) });
  assert.equal(l.title, 'Portal circulation, pressure');
  // (the title says the measure; the sentence does not say it again: audit item 9, 14 Dec 2026)
  assert.equal(l.sentence, 'The portal veins in the abdomen, seen from the front; IVC is the inferior vena cava.');
  assert.equal(legendOf({ view: 'lobule', lens: null, key: null, names: [] }).title, 'Liver lobule');
  assert.equal(legendOf({ view: 'lobule', lens: null, key: null, names: [] }).sentence, 'Seen in section.');
  assert.equal(legendOf({ view: null, shot: 'wedge', lens: null, key: null, names: [] }).title, 'Wedged catheter');
  assert.match(legendOf({ view: 'body', lens: 'origin', key: keyModel('origin', 'light'), names: [] }).sentence, /each vein keeps the color of its source\.$/);
  // (a legend with no word of clinical claim: only the view, the lens and the names the figure carries)
  assert.equal(legendOf({ view: 'sinusoid', lens: 'flow', key: keyModel('flow', 'light'), names: [] }).title, 'Hepatic sinusoid, flow volume');
});

test('the caption\'s room grows with its words and its key line, never under the old one-line room', () => {
  assert.equal(captionMm({ chars: 10, row: false }, 110), KEY_MM);
  const long = captionMm({ chars: 170, row: true }, 110), short = captionMm({ chars: 90, row: false }, 110);
  assert.ok(long > short && long > KEY_MM, `${long} mm over ${short} mm`);
  assert.ok(captionMm({ chars: 170, row: false }, 60) > captionMm({ chars: 170, row: false }, 110), 'a narrower figure sets the same words in more lines');
});

test('a name set in two sizes (words, then a larger value and unit) is set in one, each part where the one before it now ends, the value marked', () => {
  const box = { x: 100, y: 50, w: 190, h: 26, f: 12 };
  const texts = [{ x: 100, y: 62, size: 13.6 }, { x: 142, y: 62, size: 13.6 }, { x: 180, y: 59.5, size: 20.8 }, { x: 225, y: 62.5, size: 12 }];
  const e = evenName(box, texts)!;
  assert.equal(e.size, 13.6, 'the size of the words');
  assert.equal(e.val, 180, 'the value begins at the old start of the larger text');
  assert.ok(e.box.h < box.h && e.box.f === 13.6, `its box is one line of the words' size: ${e.box.h} high, was ${box.h}`);
  const xs = [100, 142, 180, 225].map((x) => e.at.get(x)!);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i]! > xs[i - 1]!, 'in the same order, none on another');
  assert.equal(e.at.get(100), 100, 'from the name\'s own left');
  assert.equal(evenName({ x: 0, y: 0, w: 50, h: 17, f: 12 }, [{ x: 0, y: 8, size: 12 }, { x: 20, y: 8, size: 12 }]), null, 'a name at one size is left as it is');
  assert.equal(evenName({ x: 0, y: 0, w: 50, h: 40, f: 12 }, [{ x: 0, y: 8, size: 12 }, { x: 0, y: 30, size: 22 }]), null, 'a name on two lines is left as it is');
  // (stackOf finds the value by its mark when every size is the same)
  const st = stackOf(e.box, [{ x: 0, y: 0, size: 13.6 }, { x: 40, y: 0, size: 13.6, val: true }, { x: 70, y: 0, size: 13.6, val: true }]);
  assert.ok(st && st.w2 > 0, 'two lines from the mark');
});

test('a figure\'s names print at one size: a name is moved off the ink and the others before any is made smaller', () => {
  const stage = { w: 818, h: 792 }, unit = 0.14, ink = { w: 160, h: 155, grid: new Uint8Array(160 * 155) };
  const names = [0, 1, 2, 3].map((i) => ({ box: { x: 300 + i * 20, y: 300 + i * 6, w: 150, h: 17, f: 13.6 }, anchor: { x: 290 + i * 20, y: 330 + i * 6 } }));
  const laid = placeNames(names, stage, unit, { ink });
  assert.equal(new Set(laid.map((x) => x.k)).size, 1, 'one size for every name');
  assert.ok(laid.every((x) => Math.abs(x.k - 1.481) < 0.01), 'at 8 pt, the one type scale (13.6 units at 0.14 mm a unit is 5.4 pt: grown by 1.48)');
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

test('a crowded figure never sets its names smaller to stand clear of the ink: one type scale (design lead, 15 Dec 2026)', () => {
  // a picture inked everywhere but one pocket, 120 units wide: a 13.6 name 90 units wide printed at 8 pt does not fit it, at a smaller size it does
  const pic = { w: 800, h: 800 }, gw = 160, grid = new Uint8Array(gw * gw).fill(1);
  for (let y = 70; y < 90; y++) for (let x = 20; x < 20 + 28; x++) grid[y * gw + x] = 0;
  const ink = { w: gw, h: gw, grid }, names = [{ box: { x: 120, y: 380, w: 90, h: 17, f: 13.6 } }];
  const unit = 100 / pic.w;
  const full = placeNames(names, pic, unit, { ink });
  const fit = placeFit(names, pic, unit, { ink });
  assert.ok((full[0]!.cost ?? 0) > 0, 'at 8 pt the name has no clear ground');
  assert.equal(fit.scale, 1, 'the figure keeps its names at 8 pt');
});

test('a name no ground near it holds goes to clear ground anywhere when the figure has no column for it (a panel of a group)', () => {
  const pic = { w: 800, h: 800 }, grid = new Uint8Array(100 * 100).fill(1);
  for (let y = 0; y < 100; y++) for (let x = 60; x < 100; x++) grid[y * 100 + x] = 0;
  const ink = { w: 100, h: 100, grid }, names = [{ box: { x: 100, y: 400, w: 90, h: 17, f: 13.6 }, anchor: { x: 120, y: 430 } }];
  const near = placeNames(names, pic, 100 / pic.w, { ink })[0]!, far = placeNames(names, pic, 100 / pic.w, { ink, anywhere: true })[0]!;
  assert.ok((near.cost ?? 0) > 0, 'near the name there is only ink');
  assert.equal(far.cost, 0, 'anywhere finds the clear strip');
  assert.deepEqual(far.from, { x: 120, y: 430 }, 'and the name keeps a leader to the point its label names');
});

test('a name the app set on two lines (words, value, "+17.0 vs healthy" under) is not stacked again: its delta stays under its value', () => {
  const box = { x: 100, y: 100, w: 160, h: 40, f: 13.6 };
  const two = [{ x: 100, y: 110, size: 13.6 }, { x: 190, y: 110, size: 20.8 }, { x: 100, y: 132, size: 13.6 }];
  assert.equal(stackOf(box, two), null);
  assert.ok(stackOf({ ...box, h: 22 }, [{ x: 100, y: 110, size: 13.6 }, { x: 190, y: 110, size: 20.8 }]), 'a one-line name still stacks');
});

test('a leaderless name that stands well away from where it was keeps a leader to its anchor; one that only slid a little does not', () => {
  const pic = { w: 800, h: 800 }, grid = new Uint8Array(100 * 100).fill(1);
  for (let y = 0; y < 100; y++) for (let x = 60; x < 100; x++) grid[y * 100 + x] = 0;
  const ink = { w: 100, h: 100, grid };
  const far = placeNames([{ box: { x: 100, y: 400, w: 90, h: 17, f: 13.6 }, anchor: { x: 95, y: 410 } }], pic, 100 / pic.w, { ink, anywhere: true })[0]!;
  assert.deepEqual(far.from, { x: 95, y: 410 });
  const still = placeNames([{ box: { x: 500, y: 400, w: 90, h: 17, f: 13.6 } }], pic, 100 / pic.w, { ink })[0]!;
  assert.equal(still.from, undefined);
});

test('a name on a plate stands off the frame\'s edge, not flush against it', () => {
  const pic = { w: 800, h: 800 }, names = [{ box: { x: 3, y: 400, w: 90, h: 17, f: 13.6 } }];
  const flush = placeNames(names, pic, 100 / pic.w, { inset: 0 })[0]!, aired = placeNames(names, pic, 100 / pic.w, { inset: PLATE_AIR * pic.w })[0]!;
  assert.ok(aired.dx + names[0]!.box.x - (names[0]!.box.w * (aired.k - 1)) / 2 >= PLATE_AIR * pic.w - 1e-6, 'the name stands inside the air');
  assert.ok(flush.dx + names[0]!.box.x - (names[0]!.box.w * (flush.k - 1)) / 2 < PLATE_AIR * pic.w, 'with no air it stands at the edge');
});

test('a close view of the hepatic veins and the heart is not called the portal veins in the abdomen', () => {
  const l = legendOf({ view: 'body', lens: 'heat', key: keyModel('heat', 'light'), names: ['right atrium', 'right hepatic vein', 'IVC'] });
  assert.ok(!/portal veins in the abdomen/.test(l.sentence), l.sentence);
  // (the names are in the title once, the sentence says how the picture is seen: audit item 9, 14 Dec 2026)
  assert.equal(l.title, 'Right atrium, right hepatic vein and IVC, congestion');
  assert.match(l.sentence, /^Shown close up; vessels colored by the pressure above its healthy value/);
  assert.ok(!/right atrium/i.test(l.sentence), 'no name said twice');
  assert.match(l.sentence, /IVC is the inferior vena cava\.$/);
  assert.equal(legendOf({ view: 'body', lens: 'pressure', key: keyModel('pressure', 'light'), names: ['spleen', 'stomach'] }).sentence.startsWith('The portal veins in the abdomen'), true);
});

test('the snapshot walk takes a slide\'s other camera view at its own beat, a card in front counted; the end at the slide\'s last picture', async () => {
  const { itemFor } = await import('../src/ui/deck/figures/item-of.ts');
  const items = [{ slideId: 's', stop: 4, beat: 3, step: null, stepsOf: 0, id: 'end' }, { slideId: 'z', stop: 5, beat: 0, step: null, stepsOf: 0, id: 'z' }];
  const target = (stop: number, beat: number): string => `s${stop}b${beat}`;
  assert.equal(itemFor(items, { slide: 's', at: { k: 'end' } }, 0, target)!.id, 'end');
  assert.deepEqual(itemFor(items, { slide: 's', at: { k: 'view', n: 1 } }, 0, target), { slideId: 's', stop: 4, beat: 1, step: null, stepsOf: 0, id: 's4b1' });
  assert.equal(itemFor(items, { slide: 's', at: { k: 'view', n: 1 } }, 1, target)!.beat, 2, 'a case card in front is a beat of its own');
  assert.equal(itemFor(items, { slide: 'nope', at: { k: 'end' } }, 0, target), null);
});

test('a name\'s words on one line print as one text in the page\'s own font, never at the screen font\'s word places (Sites Figs. 4 to 14, 14 Dec: "mmHg  above  healthy")', async () => {
  const { wordRuns } = await import('../src/ui/deck/figures/svg.ts');
  const font = 'normal 500 12px Inter', big = 'normal 700 13px Inter';
  const t = (text: string, x: number, w: number, f = font, extra = {}) => ({ k: 'text' as const, text, x, y: 100, w, font: f, fill: '#333', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1, ...extra });
  const runs = wordRuns([t('PV', 10, 16), t('11.2', 30, 24, big), t('mmHg', 58, 34), t('above', 96, 36), t('healthy', 136, 44), t('Clot', 10, 26, font, { y: 130 })]);
  assert.deepEqual(runs.map((r) => (r as { text: string }).text), ['PV', '11.2', 'mmHg above healthy', 'Clot'], 'the words of one look and line join; the value and the next line stay apart');
  const joined = runs[2] as { x: number; w: number };
  assert.equal(joined.x, 58);
  assert.equal(joined.w, 136 + 44 - 58, 'the run spans its words');
  assert.equal(wordRuns([t('a', 0, 10), t('b', 40, 10)]).length, 2, 'words far apart on one line are two names');
  // (an organ's caption read letter by letter (tracked capitals) is one word again, with its tracking, never "S T O M A C H" (Sites Fig. 4, 14 Dec))
  const cap = wordRuns([...'STOMACH'].map((c, k) => t(c, k * 10, 10, font, { spacing: 2.4 }))) as { text: string; spacing: number; w: number }[];
  assert.deepEqual(cap.map((r) => r.text), ['STOMACH'], 'the letters are one word');
  assert.equal(cap[0]!.spacing, 2.4, 'set with the tracking the screen gave it');
  assert.equal(cap[0]!.w, 70);
  assert.equal(wordRuns([t('IVC', 0, 20), t('4', 24, 7)]).length, 1, 'a one-figure reading still joins its name');
});

test('letters the capture read one at a time join as the text\'s own spaces say, whatever gaps the browser put between them (hvpg Fig. 11, 15 Dec: "E s o p h a g u s", "RIGHTATRIUM")', async () => {
  const { wordRuns } = await import('../src/ui/deck/figures/svg.ts');
  const font = 'normal 600 11px Inter', look = { spacing: 1.6 };
  const t = (text: string, x: number, wb: boolean) => ({ k: 'text' as const, text, x, y: 100, w: 8, font, fill: '#333', halo: '', haloW: 0, rot: 0, alpha: 1, ...look, wb });
  // (the gaps are the wrong ones on purpose: wide between the letters of one word, none between two words)
  const wide = [...'ESOPHAGUS'].map((c, k) => t(c, k * 14, k === 0));
  assert.deepEqual(wordRuns(wide).map((r) => (r as { text: string }).text), ['ESOPHAGUS'], 'wide gaps, still one word');
  const none = [...'RIGHT'].map((c, k) => t(c, k * 8, k === 0)).concat([...'ATRIUM'].map((c, k) => t(c, 40 + k * 8, k === 0)));
  assert.deepEqual(wordRuns(none).map((r) => (r as { text: string }).text), ['RIGHT ATRIUM'], 'no gap between two words, still two words');
});

test('a name the capture read letter by letter (Safari: "ortal vei n", "gast ri c") is set as whole words, one space between words, and its number and unit stay their own texts', async () => {
  const { wordRuns } = await import('../src/ui/deck/figures/svg.ts');
  // (letters as Safari's capture reads them: each letter's box its advance, so the letters of a word abut, and a space of about 0.28 em between words; halo letters first, then the fills)
  const font = 'normal 600 13.6px Inter', big = 'normal 700 20.8px Inter';
  const letters = (said: string, x0: number, f: string, look: { fill: string; halo: string; haloW: number }) => {
    const size = Number(/([\d.]+)px/.exec(f)![1]), adv = 0.55 * size, out: ReturnType<typeof t>[] = [];
    let x = x0;
    for (const c of said) { if (c === ' ') { x += 0.28 * size; continue; } out.push(t(c, x, adv, f, look)); x += adv; }
    return out;
  };
  const t = (text: string, x: number, w: number, f: string, extra = {}) => ({ k: 'text' as const, text, x, y: 100, w, font: f, fill: '#333', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1, ...extra });
  const halo = { fill: 'rgba(0,0,0,0)', halo: '#fff', haloW: 3 }, ink = { fill: '#8a1c4a', halo: '', haloW: 0 };
  const items = [...letters('Left gastric vein', 0, font, halo), ...letters('Left gastric vein', 0, font, ink), ...letters('10', 130, big, halo), ...letters('10', 130, big, ink),
    ...letters('mmHg', 160, font, halo), ...letters('mmHg', 160, font, ink)];
  const runs = wordRuns(items) as { text: string }[];
  assert.deepEqual(runs.map((r) => r.text), ['Left gastric vein', 'Left gastric vein', '10', '10', 'mmHg', 'mmHg'], 'whole words; the halo and the ink each a run; number and unit their own');
});

test('a label in a printed figure is never smaller than the words under it: names at a caption\'s size, an organ\'s caption at the fine step (owner, 16 Dec 2026, "bigger font for those please")', () => {
  assert.equal(PRINT_NAME_PT, Number.parseFloat(TYPE.note), 'a name prints at the caption\'s size');
  assert.equal(NAME_PT, PRINT_NAME_PT, 'one size for a name to grow to');
  assert.equal(PRINT_CAPTION_PT, Number.parseFloat(TYPE.fine), 'an organ\'s caption stands on the scale, never between two steps');
});
