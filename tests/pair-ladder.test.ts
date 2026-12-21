import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pairSteps, stepVars, dataFitOf, DK } from '../src/ui/cards/pair-ladder.ts';
import { judge, nextSizing, shownAt, UNSIZED, type JudgeIn, type Lettering, type ShownIn, type Sizing } from '../src/ui/cards/sizing.ts';
import { WIDE, titleFloorK, dkFloorOf } from '../src/ui/layout/card-rules.ts';

// A stacked pair too tall for the screen takes these steps (presenter-ladders.js): the title first, then the data card's blocks, the title ladder run again under each (shunts 3, 4 and 6,
// carvedilol 2 at 1024 x 768 stood 24 to 65 px off the foot of the screen: 3D had only more pages of words and stopped after one per sentence).
test('the steps run in this order: the title at the full blocks, then at each smaller block step', () => {
  const base = { titlePx: 35.5, bodyPx: 17.75, labelPx: 14 };
  const f = titleFloorK(35.5, 17.75), a = Math.max(WIDE.title, f), dkMin = dkFloorOf(14);
  const s = pairSteps(base);
  assert.deepEqual(s[0], { tk: 1, dk: 1 }, 'the first is no step');
  assert.deepEqual(s[1], { tk: a, dk: 1 }, 'the title steps down first (WIDE.title = 0.8, not under its floor)');
  const dks = [...new Set(s.map((x) => x.dk))];
  assert.deepEqual(dks, [1, ...DK.filter((d) => d >= dkMin - 1e-6)]);
  // dk is the outer loop: the title steps come back, in the same order, under each block step
  const tks = s.filter((x) => x.dk === 1).map((x) => x.tk);
  for (const d of dks) assert.deepEqual(s.filter((x) => x.dk === d).map((x) => x.tk), tks);
  assert.ok(Math.min(...s.map((x) => x.tk)) >= WIDE.tight - 1e-9, 'the title never goes under WIDE.tight');
  assert.ok(Math.min(...s.map((x) => x.tk)) >= Math.min(1, 1.4 * 17.75 / 35.5) - 1e-9 || Math.min(...s.map((x) => x.tk)) === WIDE.tight, 'a title stays clearly a title');
});

test('a card whose tile names are already 12 px has no block steps (the blocks never go under 12 px)', () => {
  const s = pairSteps({ titlePx: 35.5, bodyPx: 17.75, labelPx: 12 });
  assert.ok(s.every((x) => x.dk === 1));
  assert.deepEqual(pairSteps({ titlePx: 0, bodyPx: 0, labelPx: 0 }).every((x) => x.dk === 1), true);
});

test('a title already close to the words is not made smaller; step 0 writes no properties', () => {
  assert.deepEqual(pairSteps({ titlePx: 20, bodyPx: 17.75, labelPx: 0 }), [{ tk: 1, dk: 1 }]);
  assert.equal(stepVars({ tk: 1, dk: 1 }), undefined);
  assert.deepEqual(stepVars({ tk: 0.8, dk: 0.9 }), { '--pz-tk': 0.8, '--pz-dk': 0.9 });
});

test('the card layer takes the steps before the words page, and writes them on both cards', () => {
  const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  const layer = src('ui/cards/CardLayer.tsx'), frame = src('ui/cards/CardFrame.tsx');
  assert.match(layer, /vars=\{fp\.vars as never\} remeasure=\{fp\.sig\}/, 'both cards get the step they were let in with, and measure again for it (frame-props.ts)');
  assert.match(layer, /ladOn = pair && !!view/, 'every screen takes the ladder, an iPhone on its side too: its one column width asks for the ladder\'s steps, then the words page (landscape-phone.md)');
  assert.match(frame, /style=\{\{ \.\.\.vars, width: rect\.w/);
  assert.match(frame, /\}, \[entry\.key, Math\.round\(rect\.w\), remeasure\]\);/, 'a step that changes no height is still judged afresh');
  assert.match(layer, /lad, shown\.steps,/, 'the effect runs again when the ladder\'s sizes arrive, or it never takes its first step (the first pass only reads them)');
});

test('the data card\'s own fit is the last step: to its room, never under 12 px', () => {
  assert.equal(dataFitOf(400, 500, 14), 1, 'it fits: no fit');
  assert.equal(dataFitOf(0, 500, 14), 1);
  assert.equal(dataFitOf(462, 383, 16), Math.max(12 / 16, (383 / 462) * 0.985), 'zoomed to its room');
  assert.equal(dataFitOf(900, 383, 16), 0.5, 'past the 12 px floor the half is the last resort: no row is cut off (Recompensation 7, capture 2c00c0ce)');
  assert.equal(dataFitOf(500, 383, 16), (383 / 500) * 0.985, 'a card the 12 px floor can hold is zoomed only as far as its room asks');
  assert.equal(dataFitOf(900, 383, 12), 0.5, 'lettering already at 12 px: the last resort, half (dataFloor)');
  assert.equal(dataFitOf(462, 437, 12), (437 / 462) * 0.985, 'Shunts 4 at 1024 x 768: the pair\'s 25 px come off the data card');
  assert.equal(dataFitOf(900, 383, 8), 0.5);
  assert.equal(dataFitOf(900, 383, Infinity), 1);
  const layer = readFileSync(new URL('../src/ui/cards/CardLayer.tsx', import.meta.url), 'utf8');
  // (the words zoom only as the last resort past their last page, where the alternative is a clipped card: card-fit.ts wordsFitOf, tests/card-fit-rule.test.ts)
  // (wordsLive: the words' vars and the lens key's rise, key-dock.ts keyRise, which is room under the words and never a fit)
  assert.match(layer, /vars: \(slot === 'data' \? dataVars : wordsLive\) as CSSProperties/, 'the fit is the data card\'s; the words\' only past their last page');
});

// Root of the Mac audit's card-fit findings (21 Nov, e93a825a): the ladder read its base sizes with the first match in the page, which during a slide change is the card still leaving,
// so the title's floor came from the wrong card (a title at 1.24 times its words), and a card sliding in snapped to a new height because only a landed card glided.
test('the ladder measures the standing card, and a card sliding in takes its height at once (25 Nov: an arriving card never glides, it is drawn at its landed height: card-height-frames.test.ts)', () => {
  const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  const layer = src('ui/cards/CardLayer.tsx'), frame = src('ui/cards/CardFrame.tsx');
  assert.match(layer, /const liveCard = /);
  assert.doesNotMatch(layer, /document\.querySelector<HTMLElement>\('\.dk-pos\[data-slot/, 'no ladder measure reads the first card in the page');
  assert.match(frame, /now\.current\.live = live \|\| gate\.current/);
  assert.match(frame, /prev === hOn \|\| !live\) return;/);
});

// The sizing (sizing.ts) driven the way the layer drives it: draw a step, measure both cards at it, take the change, draw again.
const SHOW: ShownIn = { cap: 3, page: 0, live: false, late: false, ladOn: true, keeps: false, alone: false };
const PX: Lettering = { base: { titlePx: 35.5, bodyPx: 17.75, labelPx: 15 }, dataMinPx: 16, wordsPx: 17.75 };
const at = (words: number, data: number, sig = 'now', over = ['teach', 'ladder']): JudgeIn => ({
  sig: 'now', cap: SHOW.cap, ladOn: true, alone: false, wordsId: 'teach', dataId: 'ladder', visual: undefined,
  words: { h: words, open: 0, sig, f: true }, data: { h: data, open: 0, sig, f: true }, plan: { overflow: over, short: false, maxH: { words: 300, data: 300 } },
});
const step = (s: Sizing, m: JudgeIn, show = SHOW) => {
  const now = shownAt(s, show), v = judge(s, now, m), change = nextSizing(s, now, m, v, PX);
  return { why: v.growing, s: change === 'settled' ? s : { ...s, ...change }, settled: change === 'settled' };
};

test('a pair too tall takes every ladder step, then the data card\'s fit, then the words\' pages, then the words\' fit, and only then is it held', () => {
  const order: string[] = [];
  let s = UNSIZED;
  for (let i = 0; i < 40; i++) {
    const r = step(s, at(400, 400));
    if (r.settled) break;
    if (r.why && order.at(-1) !== r.why) order.push(r.why);
    s = r.s;
    if (s.pages > 1) s = { ...s, walked: { [s.pages]: Array(s.pages).fill(400) } };
  }
  assert.deepEqual(order, ['ladder', 'data fit', 'pages', 'words fit']);
  assert.equal(s.lad, pairSteps(PX.base!).length - 1, 'every step was tried');
  assert.equal(s.fitK, dataFitOf(400, 300, 16));
  assert.equal(s.pages, SHOW.cap, 'the words zoom only past their last page');
  assert.equal(s.dataHeld && s.wordsHeld, true, 'spent and still too tall: both keep their height');
  const now = shownAt(s, SHOW);
  assert.equal(now.dataVars!['--pz-fit'], s.fitK);
  assert.equal(now.wordsVars!['--pz-fit'], s.wfitK);
});

test('a measure taken at an older step is not judged, and a card that keeps its size never steps its blocks', () => {
  assert.deepEqual(step(UNSIZED, at(400, 400, 'older')), { why: '', s: UNSIZED, settled: true });
  const kept = { ...SHOW, keeps: true };
  const based = step(UNSIZED, at(400, 400), kept).s;
  assert.deepEqual(based, { ...UNSIZED, base: PX.base }, 'the first measure only reads the sizes');
  assert.equal(step(based, at(400, 200, 'now', ['teach']), kept).why, 'pages', 'no ladder step is left: the words give way');
  assert.equal(shownAt(based, kept).dataVars, undefined);
});
