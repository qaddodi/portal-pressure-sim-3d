// Plan 43 Part D: a card's layout is frozen while it leaves and settled before it shows. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { measuredWhyOf } from '../src/ui/cards/sizing.ts';
import { frameProps, wordsClasses, tightensTable, dataStepOf, sigOf, type FrameLive } from '../src/ui/cards/frame-props.ts';

const rd = (p: string) => readFileSync(p, 'utf8');
const a: FrameLive = { vars: { '--pz-tk': 0.8 } as never, visual: 'table', sig: 'old|1' };
const b: FrameLive = { vars: undefined, visual: 'ladders', sig: 'new|2' };

test('a card leaving draws with the values it was current with, whatever the view does after', () => {
  assert.equal(frameProps(true, a, undefined), a, 'the current card takes the live values');
  assert.equal(frameProps(false, b, a), a, 'a leaving card keeps its own');
  assert.equal(frameProps(false, b, undefined), b, 'a card with no snapshot yet takes the live ones');
  for (let i = 0; i < 20; i++) assert.equal(frameProps(false, { ...b, sig: `s${i}` }, a).sig, 'old|1');
});

test('the six ladders\' fill and the name tab come from the visual the card was let in with', () => {
  assert.equal(wordsClasses('visual', { visual: 'ladders' }, false), 'fill');
  assert.equal(wordsClasses('visual', { visual: 'table' }, true), 'tabbed');
  assert.equal(wordsClasses('check', { visual: 'ladders' }, true), 'tabbed', 'a quick check has the tab and never the fill');
  assert.equal(wordsClasses('teach', { visual: 'ladders' }, true), undefined);
});

test('CardLayer hands every entry its own snapshot and no raw live values', () => {
  const cl = rd('src/ui/cards/CardLayer.tsx');
  assert.match(cl, /frameProps\(isCurrent, live, frameSnap\.current\[e\.key\]\)/);
  assert.match(cl, /vars=\{fp\.vars as never\} remeasure=\{fp\.sig\}/);
  assert.match(cl, /visual=\{fp\.visual\}/);
  assert.doesNotMatch(cl, /remeasure=\{sig\}/, 'a leaving card is never told to measure for the new slide');
  assert.doesNotMatch(cl, /visual=\{view\.slide\?\.visual\}/);
});

test('CardFrame: a leaving card never measures; a card already let in is never re-fitted in place by an observer', () => {
  const cf = rd('src/ui/cards/CardFrame.tsx');
  assert.match(cf, /const report = \(full = true, fresh = false\) => \{\s*if \(now\.current\.out\) return;/);
  assert.match(cf, /observeThenFit\(\[el\], \(\) => report\(!now\.current\.live\)\)/);
  assert.match(cf, /if \(full\) \{\s*unfitTitles\(innerRef\.current\);\s*markLong\(/, 'the title\'s long class is judged on a full pass only (a title is never held narrower)');
  assert.match(cf, /if \(full\) card\.style\.removeProperty\('--pz-fit'\)/, 'a pass that is not full continues from the fit it has, it never resets it');
  assert.match(cf, /pz-chart-built/, 'a chart that has drawn tells the card');
});

test('go waits for every chart to have drawn once (the give-up stays the net)', () => {
  const cl = rd('src/ui/cards/CardLayer.tsx');
  const whyData = (open: number) => measuredWhyOf([{ slot: 'data', h: 200, at: { h: 200, open, sig: 's', f: true } }], { sig: 's', settleLeft: 0, docked: false });
  assert.deepEqual([whyData(1), whyData(0)], [['data card has 1 chart or pane not drawn'], []]);
  assert.match(cl, /late === pagesKey/);
  assert.match(rd('src/ui/charts/Chart.tsx'), /setAttribute\('data-built'/);
  assert.match(rd('src/ui/cards/card-want.ts'), /\[data-chart\]:not\(\[data-built\]\)/);
});

test('a chart takes no room until the words are measured (the data card\'s cap is the plan\'s only once it knows the words)', () => {
  assert.match(rd('src/ui/cards/CardLayer.tsx'), /!\(wordsHit && wordsHit\.h > 0\) \? 0 : plan\.maxH\.data/);
});

test('the six ladders have one gap between boxes', () => {
  const css = rd('src/ui/base-overrides.css');
  assert.match(css, /\.pz-panel\.fill \{ --pz-grid-gap: clamp\(8px, calc\(1\.2 \* var\(--pzh\)\), 16px\); gap: var\(--pz-grid-gap\); \}/);
  assert.match(css, /\.pz-panel\.fill \.pz-grid \{ gap: var\(--pz-grid-gap\); \}/);
});

// A phone on its side whose table card stood past its room after every step sits its rows closer (hyperdynamic 11, recompensation 14, 23 Nov review).
test('a tight table card wears pz-tight, and only the visual card', () => {
  assert.equal(wordsClasses('visual', { visual: 'table', tight: true }, false), 'pz-tight');
  assert.equal(wordsClasses('visual', { visual: 'table' }, false), undefined);
  assert.equal(wordsClasses('teach', { visual: 'table', tight: true }, false), undefined);
});

// Treatment 18 at 440 x 736 (audit F-4adb5f): the rows were already close, the table at its 12 px floor, and the panel still stood 3.6 px past its room. A tight panel's own air goes to 8 px between its
// parts and 12 px under them (the clamps give 17.7 and 25 px at 440 x 736; Encephalopathy 14 stood 19.2 px past, 100-slide run 12 Dec), never the lettering.
test('a tight centred panel takes its own air down to the clamps\' floors, on the panel itself', () => {
  const css = rd('src/ui/deck-ui.css');
  assert.match(css, /\.pz-panel\.pz-tight \{ gap: var\(--sp-2\); padding-bottom: var\(--sp-3\); \}/);
  assert.match(rd('src/ui/styles/app-04-presenter.css'), /\.pz-panel \{[^}]*gap: clamp\(12px,[^}]*padding: clamp\(18px,/, 'the base rule\'s clamps stand above these');
});

// TIPS candidacy 16 on a Mac stood 13.8 px past its panel and HVPG 17 at 440 x 736 13.2 px (reviewer on fd652199, measured 12 Dec): the tight step was a stacked screen's and a sideways phone's alone, and the stacked
// phone's own three-class gap and padding rule beat the one that was meant to shed them.
test('a table panel past its room sheds its air on every screen, once, and only a table', () => {
  const at = { tooTall: true, tight: false, pages: 1, cap: 1, visual: 'table' };
  assert.equal(tightensTable(at), true);
  assert.equal(tightensTable({ ...at, tight: true }), false);
  assert.equal(tightensTable({ ...at, tooTall: false }), false);
  assert.equal(tightensTable({ ...at, pages: 1, cap: 2 }), false);
  assert.equal(tightensTable({ ...at, visual: 'plane' }), false);
  assert.match(rd('src/ui/deck-ui.css'), /\.pz\.stack \.pz-panel\.pz-tight \{ gap: var\(--sp-2\); padding-bottom: var\(--sp-3\); \}/);
});

// NCPH 11 and 12, Pregnancy 5 and 6 (13 Dec, no-GPU run): the kept data card stood 354, then 290, then 347 px as the next part's words fitted, because the words' own fit (`wfitK`) was part of the data card's lock key.
test('the data card\'s lock key is its own steps: the words\' fit and tightness never change it, its pages, ladder step, fit and screen do', () => {
  const base = { wordsKey: 'ncph/teach:path-psvdscore', pages: 1, at: 1, w: 440, h: 736, lad: 0, tight: false };
  const key = (o: Partial<Parameters<typeof sigOf>[0]> = {}) => dataStepOf(sigOf({ ...base, ...o }));
  assert.equal(key(), key({ wordsKey: 'ncph/teach:path-psvdscore-2' }), 'the next part of a cut slide is the same step');
  assert.equal(key(), key({ wfitK: 0.93 }), 'the words zooming to their room is a step of the words');
  assert.equal(key(), key({ tight: true }), 'so is a tight table');
  for (const o of [{ pages: 2 }, { at: 2 }, { w: 402, h: 874 }, { lad: 1 }, { fitK: 0.9 }] as const) assert.notEqual(key(), key(o), JSON.stringify(o));
  assert.equal(dataStepOf(undefined), '');
});
