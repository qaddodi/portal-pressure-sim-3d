import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placeCards, type CardIn } from '../src/scene/labels/figure-cards.ts';
import { calloutClaims } from '../src/scene/labels/callout-claims.ts';
import { hits, type Box } from '../src/scene/labels/geometry.ts';
import { parseCss } from './css-parse.ts';

// iPhone audit, 21 Nov: a callout stood under the teach card (Sites stop 8, Gradients stop 11) and over the Circuit's names (Portal vein, Left hepatic vein, L kidney).
// Root causes: (1) the sweep of places stopped a card-width or two from its point, then took "the one that covers least", under a card; (2) the Circuit's captions never read the callouts' room.
const VIEW: Box = { x0: 0, y0: 60, x1: 390, y1: 800 };
const card = (over: Partial<CardIn> = {}): CardIn => ({ id: 'c', x: 195, y: 300, w: 150, h: 30, ...over });

test('a callout whose near places are all under cards stands in the nearest clear place, never under a card', () => {
  // a teach card across the whole band the sweep tries (above and below the point, a card width either side)
  const blockers: Box[] = [{ x0: 0, y0: 150, x1: 390, y1: 480 }];
  const [o] = placeCards([card()], VIEW, blockers);
  assert.ok(o!.ok);
  for (const b of blockers) assert.ok(!hits({ x0: o!.x0, y0: o!.y0, x1: o!.x0 + 150, y1: o!.y0 + 30 }, b), 'clear of the card');
  assert.ok(o!.x0 >= VIEW.x0 && o!.x0 + 150 <= VIEW.x1 && o!.y0 >= VIEW.y0 && o!.y0 + 30 <= VIEW.y1, 'inside the view');
});

test('the clear place is the nearest to the point, and the ones placed before it are kept clear too', () => {
  const blockers: Box[] = [{ x0: 0, y0: 150, x1: 390, y1: 480 }];
  const [a, b] = placeCards([card({ id: 'a' }), card({ id: 'b' })], VIEW, blockers);
  const ba: Box = { x0: a!.x0, y0: a!.y0, x1: a!.x0 + 150, y1: a!.y0 + 30 }, bb: Box = { x0: b!.x0, y0: b!.y0, x1: b!.x0 + 150, y1: b!.y0 + 30 };
  assert.ok(!hits(ba, bb), 'two callouts never overlap');
  assert.ok(ba.y1 <= 150 || ba.y0 >= 480);
});

test('a callout with a clear place beside its point keeps it (the sweep is unchanged)', () => {
  const [o] = placeCards([card()], VIEW, []);
  assert.ok(o!.y0 + 30 <= 300, 'above its point, as the original rule stands it first');
  assert.ok(Math.abs(o!.y0 - (300 - 30 - 18)) < 20);
});

test('the callouts\' room is shared: a change tells the listeners once, the same boxes tell nobody', () => {
  let n = 0;
  const off = calloutClaims.subscribe(() => { n++; });
  const b: Box[] = [{ x0: 1, y0: 2, x1: 30, y1: 40 }];
  calloutClaims.set(b); calloutClaims.set(b.map((x) => ({ ...x })));
  assert.equal(n, 1);
  assert.deepEqual(calloutClaims.boxes, b);
  calloutClaims.set([]);
  assert.equal(n, 2);
  off();
});

test('the Circuit\'s captions keep off the callouts as they keep off cards and bars, and place again when the callouts move', () => {
  const src = readFileSync(new URL('../src/scene/circuit/CircuitCaptions.tsx', import.meta.url), 'utf8');
  assert.match(src, /const blockers = \(\): Box\[\] => \{ return \[[^\]]*calloutClaims\.boxes/);
  assert.match(src, /useCaptionLayer\(/, 'the shared core wakes it on every wall, the callouts among them (figure-walls.ts)');
  const fc = readFileSync(new URL('../src/scene/labels/figure-cards.ts', import.meta.url), 'utf8');
  assert.match(fc, /calloutClaims\.set\(this\.boxes, cardRings\(ins\), this\.leads\)/);
});

test('a pressure\'s name on the scope card wraps inside its column rather than lying over its neighbour (nowrap in three equal columns did)', () => {
  const rules = parseCss('endo.css', readFileSync(new URL('../src/ui/tests/endo/endo.css', import.meta.url), 'utf8'));
  const decls = (sel: string) => Object.fromEntries(rules.find((r) => r.sel === sel && !r.ctx)!.decls.map((d) => [d.prop, d.value]));
  const dt = decls('.endo-pr > dt'), col = decls('.endo-pr');
  // (it wraps between words, never inside one: one text rule everywhere, root-cause audit 5 Dec 2026)
  assert.deepEqual([dt['max-width'], dt['white-space'], dt['overflow-wrap']], ['100%', 'normal', undefined]);
  assert.deepEqual([col.flex, col['min-width']], ['1 1 0', '0'], 'three equal columns that may be narrower than a word');
});

// Hyperdynamic 4 and Kidney 9 (iPhone audit, 21 Nov): "SPLEEN" lay over "STOMACH". The solver keeps names apart where it placed them; a dot that moves afterwards (the spleen's growth) carried one over the other.
import { RoomFade } from '../src/scene/labels/ride.ts';
import { FADE } from '../src/scene/labels/alpha.ts';
test('a name carried over a name drawn before it fades out whole and back once clear (the controller feeds each drawn box to the next as a blocker)', () => {
  const room = new RoomFade(), view: Box = { x0: 0, y0: 0, x1: 400, y1: 800 };
  const first: Box = { x0: 100, y0: 100, x1: 180, y1: 120 };
  room.of('spleen', { x0: 300, y0: 100, x1: 380, y1: 120 }, view, [first], 16);
  let a = 1;
  for (let t = 0; t < FADE.roomMs + 64; t += 16) a = room.of('spleen', { x0: 150, y0: 105, x1: 230, y1: 125 }, view, [first], 16);
  assert.equal(a, 0);
  for (let t = 0; t < FADE.roomMs + 64; t += 16) a = room.of('spleen', { x0: 300, y0: 100, x1: 380, y1: 120 }, view, [first], 16);
  assert.equal(a, 1);
  const src = readFileSync(new URL('../src/scene/labels/controller.ts', import.meta.url), 'utf8');
  assert.match(src, /for \(const t of this\.taken\) roomBlk\.push\(t\);\s*\n\s*const ra = this\.room\.of\(id, box, view, roomBlk, dt\);\s*\n\s*if \(ra > 0\) this\.taken\.push\(box\);/);
});

test('every tag on the figure is made by makeTag: words only, with no outline element, glass or fill to build', () => {
  const dom = readFileSync(new URL('../src/scene/labels/tag-dom.ts', import.meta.url), 'utf8');
  assert.match(dom, /el\('small', 'cl-k', root\), n = el\('b', 'cl-n', root\), u = el\('span', 'cl-u', root\)/);
  const fig = readFileSync(new URL('../src/scene/labels/figure-cards.ts', import.meta.url), 'utf8'), cd = readFileSync(new URL('../src/scene/labels/cath-dom.ts', import.meta.url), 'utf8');
  assert.ok(!/makeTag\(/.test(fig.replace(/makeTag\(this\.parent, [^)]*\)/g, '')), 'a tag made another way would miss the halo');
  assert.ok(/makeTag\(parent, 'cl cl-pill'\)/.test(cd) && /makeTag\(sum, /.test(cd));
});
