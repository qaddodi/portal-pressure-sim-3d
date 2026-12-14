// A plate (tissue that runs to its frame) no longer prints as a rounded tile, a box on the paper (figures/fit.ts softPlate; notes art-direction review, 14 Dec 2026, item 10 "Hard crops").
// The rule judged here is general: whatever the plate, the picture is whole in the middle, nothing at the middle of each edge (no straight edge) and nothing at a corner (no box); the names stay text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figureSvg } from '../src/ui/deck/figures/svg.ts';
import { PLATE_CORE, plateAlpha, softPlate, withSoftPlates } from '../src/ui/deck/figures/fit.ts';
import { tagPanel } from '../src/ui/deck/figures/group.ts';

const rows = Array.from({ length: 48 }, () => 1);
const draw = (plate: boolean, id = 'a1', w = 640, h = 360): string => figureSvg({
  stage: { x: 0, y: 0, w, h }, picture: 'data:image/jpeg;base64,AAAA', label: 'Sinusoid', wrap: { id, mask: '', rows, ...(plate ? { plate: true } : {}) },
  items: [{ k: 'text', text: 'Hepatocyte', x: 40, y: 30, w: 80, h: 12, font: '600 12px Inter', fill: '#111', rot: 0, opacity: 1 } as never],
});

test('the fade: whole to its core, nothing at the edge, smooth and never rising', () => {
  assert.equal(plateAlpha(0), 1);
  assert.equal(plateAlpha(PLATE_CORE), 1);
  assert.equal(plateAlpha(1), 0, 'the middle of an edge is paper');
  assert.equal(plateAlpha(Math.SQRT2 / 1), 0, 'a corner is paper');
  let last = 1;
  for (let r = 0; r <= 1.0001; r += 0.01) { const a = plateAlpha(r); assert.ok(a <= last + 1e-12, `r=${r}: it never rises`); last = a; }
  assert.ok(Math.abs(plateAlpha(PLATE_CORE + 0.0001) - 1) < 1e-6 && plateAlpha(1 - 0.0001) < 1e-6, 'flat at both ends: no visible start or end');
});

test('a plate\'s rounded clip becomes a soft ellipse mask on the picture alone, and the names stay text', () => {
  const plate = draw(true), soft = softPlate(plate);
  assert.match(plate, /<clipPath id="fm-a1"/, 'the figure as figureSvg writes it still clips to a rounded tile');
  assert.ok(!soft.includes('<clipPath') && !soft.includes('clip-path='), 'no clip is left');
  assert.match(soft, /<radialGradient id="fm-a1-g" cx="0.5" cy="0.5" r="0.5">/);
  assert.match(soft, /<mask id="fm-a1" maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="360">/);
  assert.match(soft, /<image href="data:image\/jpeg;base64,AAAA"[^>]*mask="url\(#fm-a1\)"/);
  assert.ok(soft.includes('>Hepatocyte</text>') && !/<g[^>]* mask=/.test(soft), 'only the picture is masked');
  assert.ok(soft.startsWith('<svg') && soft.includes('data-plate=""'), 'the plate keeps its layout role (names, outline)');
  const stops = [...soft.matchAll(/<stop offset="([\d.]+)"[^>]*?(?: stop-opacity="([\d.]+)")?\/>/g)].map((m) => [Number(m[1]), m[2] === undefined ? 1 : Number(m[2])] as const);
  assert.equal(stops[0]![0], 0); assert.equal(stops.at(-1)![0], 1); assert.equal(stops.at(-1)![1], 0, 'nothing left at the edge');
  assert.ok(stops.every((s, i) => i === 0 || (s[0] >= stops[i - 1]![0] && s[1] <= stops[i - 1]![1])), 'offsets rise, opacity never does');
});

test('only a plate is touched; a softened plate is left alone; the map is returned as it came when it holds none', () => {
  const faded = draw(false);
  assert.equal(softPlate(faded), faded, 'a figure faded at its own edge has no box to soften');
  const soft = softPlate(draw(true));
  assert.equal(softPlate(soft), soft, 'twice is once');
  assert.equal(softPlate('<svg xmlns="http://www.w3.org/2000/svg" data-plate=""><image href="x"/></svg>'), '<svg xmlns="http://www.w3.org/2000/svg" data-plate=""><image href="x"/></svg>', 'a plate with no clip of ours is left');
  const none = new Map([['a', faded]]);
  assert.equal(withSoftPlates(none), none);
  assert.equal(withSoftPlates(undefined), undefined);
});

test('over every plate shape and every panel of a group: each keeps its own mask id, in any size', () => {
  const m = new Map<string, string>();
  for (const [i, [w, h]] of ([[640, 360], [300, 300], [420, 900], [1200, 200]] as const).entries()) m.set(`s${i}`, draw(true, `p${i}`, w, h));
  m.set('g', tagPanel(draw(true, 'q9'), { label: 'a', lens: 'pressure' }));
  const out = withSoftPlates(m)!;
  assert.equal(out.size, m.size);
  const ids = new Set<string>();
  for (const [k, v] of out) {
    assert.ok(!v.includes('clip-path='), `${k}: no clip`);
    const id = /<mask id="([^"]+)"/.exec(v)![1]!;
    assert.ok(!ids.has(id), `${k}: ${id} is its own`); ids.add(id);
    assert.ok(v.includes(`mask="url(#${id})"`) && v.includes(`fill="url(#${id}-g)"`), `${k}: mask and gradient are tied`);
  }
  assert.ok(out.get('g')!.includes('data-panel'), 'a group panel keeps its panel marks');
});

test('the pass handout.ts already runs softens the plates of every talk', async () => {
  const { builtinDecks, loadBuiltin } = await import('../src/decks/registry.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const { withoutBlankFigures } = await import('../src/ui/deck/figures/fit.ts');
  let seen = 0;
  for (const b of builtinDecks()) {
    const d = (await loadBuiltin(b.id))!, asks = figureAsks(d);
    if (!asks.length) continue;
    const out = withoutBlankFigures(d, new Map(asks.map((a) => [a.block, draw(true, `x${seen++}`)] as const)))!;
    for (const v of out.values()) assert.ok(!v.includes('clip-path=') && v.includes('<mask id='), `${d.id}: a plate leaves the pass soft`);
  }
  assert.ok(seen > 0);
});
