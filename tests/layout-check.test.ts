// `npm run layout-check` (scripts/layout-check.mjs): the pure parts, and the guards that keep the no-GPU mode from touching a renderer. Node only, no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseArgs, layoutFindings, addressOf, screenOf, shareTalks, NOT_LAYOUT, judgeTapSides, tapClass } from '../scripts/layout-check.mjs';
import { reachOf } from '../scripts/changed-talks.mjs';
import { nextMove, parseArgs as huntArgs, seeded } from '../scripts/tap-hunt.mjs';
import { judgeStep, SLIDE_UNSEEN } from '../src/ui/debug/audit/run.ts';
import { talksAsked, until } from '../src/ui/debug/audit/app.ts';
import { clock } from '../src/clock/frame.ts';
import { SOURCE_IDS } from '../src/decks/source.ts';
import { slideCountOf } from '../src/decks/slide-count.ts';

test('the command line: default sizes, depth and speed; a bad size is refused', () => {
  const o = parseArgs([]);
  assert.deepEqual(o.sizes, ['iphone', 'ipad', 'mac']);
  assert.equal(o.depth, 'quick'); assert.equal(o.speed, 20);
  assert.deepEqual(parseArgs(['--sizes', 'mac', '--depth', 'full', '--speed', '4']).sizes, ['mac']);
  assert.throws(() => parseArgs(['--sizes', 'tablet']), /unknown size/);
});

test('only layout findings are kept: timing kinds are left out', () => {
  const rows = [{ group: 'Talks', label: 'HVPG 3', flags: [
    { kind: 'clipped', sev: 'fail', what: 'text cut', where: 'card' }, { kind: 'stall', sev: 'fail', what: 'gap', where: '' },
    { kind: 'fade-slow', sev: 'warn', what: 'slow', where: '' }, { kind: 'covered', sev: 'warn', what: 'label under card', where: '' },
  ] }];
  const f = layoutFindings({ rows });
  assert.deepEqual(f.map((x: { kind: string }) => x.kind), ['clipped', 'covered']);
  assert.ok(NOT_LAYOUT.has('stall') && !NOT_LAYOUT.has('spill') && !NOT_LAYOUT.has('card'));
  assert.deepEqual(layoutFindings(undefined), []);
});

test('a finding about the figure\'s own canvas is not a layout finding: the layout stage draws none, so it would warn on every step', () => {
  const rows = [{ group: 'Talks', label: 'x', flags: [{ kind: 'a11y-figure-named', sev: 'warn', what: 'The figure has no accessible name', where: 'the stage canvas' }, { kind: 'text-overlap', sev: 'fail', what: 'a over b', where: '' }] }];
  assert.deepEqual(layoutFindings({ rows }).map((x: { kind: string }) => x.kind), ['text-overlap']);
  assert.ok(NOT_LAYOUT.has('a11y-figure-named'));
});

test('a phone as he holds it: the teaching card on top, the notch and home bar, a Safari window that is no listed device', () => {
  const o = parseArgs(['--words-top', '--safe', '62,0,34,0', '--screen', '440x736', '--query', 'sequence=0']);
  assert.equal(o.wordsTop, true);
  assert.deepEqual(o.safe, { top: 62, right: 0, bottom: 34, left: 0 });
  assert.deepEqual(o.sizes, ['440x736']);
  assert.deepEqual(screenOf('440x736', o), { w: 440, h: 736, touch: true });
  assert.match(addressOf('http://x', o), /&sequence=0$/);
  assert.throws(() => parseArgs(['--safe', '62,34']), /top,right,bottom,left/);
  assert.throws(() => parseArgs(['--screen', 'phone']), /WIDTHxHEIGHT/);
});

test('the address asks for the layout mode and the self-test', () => {
  assert.match(addressOf('http://x', { speed: 20, depth: 'quick' }), /\?layout&audit=here&speed=20&depth=quick$/);
});

test('the layout stage draws nothing: no renderer, canvas or programs in its bridge', () => {
  const src = readFileSync(new URL('../src/scene/Stage.tsx', import.meta.url), 'utf8');
  const a = src.indexOf('function LayoutBridge'), b = src.indexOf('function GlStage');
  const body = src.slice(a, b);
  assert.ok(a > 0 && b > a);
  assert.doesNotMatch(body, /useThree|<Canvas|warmPrograms|\.render\(|setRenderer/);
});

test('a slide read with no card up is a layout finding, never a pass; a page with no talk open owes no card', () => {
  const step = { group: 'Talks', id: 'x:go:3', label: 'stop 4', run: () => undefined };
  const reads = (slideUp: boolean, cards: { id: string; title: string; box: [number, number, number, number]; kids: []; charts: [] }[]) =>
    ({ samples: [], gaps: [], work: { p95: 0, max: 0 }, layout: { vw: 402, vh: 874, cards, bars: [], labels: [] }, slideUp, problems: [], console: [], hidden: false });
  const unseen = (r: ReturnType<typeof reads>) => layoutFindings({ rows: [judgeStep(step, step.label, r, 100, true)] }).filter((f: { kind: string }) => f.kind === SLIDE_UNSEEN).length;
  assert.equal(unseen(reads(true, [])), 1);
  assert.equal(unseen(reads(true, [{ id: 'words', title: '', box: [10, 500, 390, 800], kids: [], charts: [] }])), 0);
  assert.equal(unseen(reads(false, [])), 0);
});

test('named talks, a share of them and a published copy: the address, the shares and what is refused', () => {
  const o = parseArgs(['--talks', 'varices,ascites', '--url', 'https://x/preview/']);
  assert.deepEqual([o.talks, o.depth, o.url], [['varices', 'ascites'], 'full', 'https://x/preview']);
  assert.match(addressOf('http://x', o), /&talks=varices,ascites$/);
  assert.deepEqual([parseArgs(['--changed', '--json']).changed, parseArgs(['--changed', 'main']).changed, parseArgs([]).changed], ['', 'main', null]);
  assert.throws(() => parseArgs(['--share', '9/8']), /1\/8 to 8\/8/);
  assert.throws(() => parseArgs(['--talks', '']), /talk ids/);
  const talks: [string, number][] = SOURCE_IDS.map((id) => [id, slideCountOf(id)]), shares = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => shareTalks(talks, { i, n: 8 }));
  assert.deepEqual(shares.flat().sort(), [...SOURCE_IDS].sort(), 'every talk is on exactly one machine');
  const slides = shares.map((s) => s.reduce((n: number, id: string) => n + slideCountOf(id), 0));
  assert.ok(Math.max(...slides) - Math.min(...slides) <= Math.max(...talks.map((t) => t[1])), `about as many slides each: ${slides}`);
  assert.deepEqual(talksAsked('ascites', ['varices', 'ascites']), ['ascites']);
  assert.equal(talksAsked(null, ['varices']), null);
  assert.throws(() => talksAsked('asites', ['varices', 'ascites']), /no talk called asites/, 'a misspelt talk stops the run: a walk of nothing is not a pass');
});

test('which talks a change reaches: the page reaches all, a deck its own, notes and tests none', () => {
  assert.equal(reachOf(['src/ui/styles/app-09-tests.css', 'src/decks/ag/ascites.ts']).reach, 'every');
  assert.equal(reachOf(['src/engine/hales/portal/engine.js']).reach, 'every');
  assert.equal(reachOf(['package.json', 'package-lock.json']).reach, 'every');
  assert.equal(reachOf(['src/decks/ag/ascites.ts', 'tests/x.test.ts']).reach, 'decks');
  assert.equal(reachOf(['HANDOFF.md', 'package.json', 'docs/audit.md', 'tests/x.test.ts', 'src/ui/deck/first-pages/varices.json']).reach, 'none');
  assert.equal(reachOf(['src/a-new-folder/thing.ts']).reach, 'every', 'a file nobody has placed counts as the page');
});

test('the tap hunt: the same seed gives the same taps, and all of them land on the screen', () => {
  const targets = [{ x: 40, y: 60, name: 'Next' }, { x: 300, y: 700, name: 'Back' }], screen = { w: 402, h: 874 };
  const run = (seed: number) => { const rnd = seeded(seed); return Array.from({ length: 400 }, () => nextMove(rnd, targets, screen)); };
  assert.deepEqual(run(7), run(7));
  assert.notDeepEqual(run(7), run(8));
  const moves = run(7);
  assert.deepEqual([...new Set(moves.map((m) => m.do))].sort(), ['key', 'swipe', 'tap', 'turn']);
  for (const m of moves) for (const p of [m.at, m.to]) if (p) assert.ok(p[0] >= 0 && p[0] <= 402 && p[1] >= 0 && p[1] <= 874, JSON.stringify(m));
  assert.equal(nextMove(seeded(3), [], screen).on, undefined, 'a page with no controls is still tapped');
  assert.throws(() => huntArgs(['--talks', 'nope']), /no talk called nope/);
});

test('the walk waits real time for a talk that arrives late, whatever the page speed', async () => {
  const was = clock.scale;
  clock.setScale(20);
  try {
    const t0 = Date.now();
    await until(() => Date.now() - t0 > 400, 3000);   // (3 s of page time at this speed is 150 ms)
    assert.ok(Date.now() - t0 > 400, `gave up after ${Date.now() - t0} ms`);
    const t1 = Date.now();
    await until(() => false, 200);
    assert.ok(Date.now() - t1 < 2000, 'and it does give up');
  } finally { clock.setScale(was); }
});

test('tap sizes as rendered: a control under the floor fails unless listed, a shorter one fails, and the list only comes down', () => {
  const list = { 'a': 14, 'b': 8, 'unreached': 10 };
  const j = judgeTapSides({ a: 30, b: 44, c: 32, d: 43.8, e: 44 }, 44, list);
  assert.deepEqual(j.found, [{ key: 'c', side: 32, was: null }]);
  assert.deepEqual(j.lowered, { a: 14, unreached: 10 }, 'b cleared the floor and leaves; a control the walk did not reach stays');
  assert.deepEqual(j.measured, { a: 14, c: 12 });
  assert.deepEqual(judgeTapSides({ a: 28 }, 44, list).found, [{ key: 'a', side: 28, was: 14 }]);
  assert.deepEqual(judgeTapSides({ a: 34 }, 44, list).lowered.a, 10);
  assert.deepEqual(['mac', 'iphone', 'iphone-landscape', 'ipad', 'ipad-portrait'].map((id) => tapClass(screenOf(id, {}))), ['mouse', 'phone', 'phone-side', 'tablet', 'tablet-tall']);
});
