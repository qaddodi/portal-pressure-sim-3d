import { mergedCss } from './merged-css.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitRailName, nameFit, railOf } from '../src/ui/cards/proc-rail.ts';

// Mohammad, 22 Nov: a procedure's steps (a wrapped paragraph of numbered words) and its Play button (a row of its own) were "wasting so much space" on the teaching card.
// He picked mock A, the one-row step rail, "for all": ONE row for every procedure of every deck, from the one component, ui/cards/ProcRow.tsx.
const steps = ['Catheter in', 'Needle across', 'Tract dilated', 'Stent in'].map((t, i) => [`s${i}`, t, `caption ${i}`]);
const base = { steps, at: -1, ring: -1, phase: 'wait' as const, why: '', name: 'TIPS' };

test('before Play: the procedure and its step count, no ring, the play button', () => {
  const r = railOf(base);
  assert.deepEqual([r.count, r.name, r.sub, r.action, r.icon, r.disabled, r.ringOn, r.fill], ['', 'TIPS', '4 steps', 'Play TIPS', 'play', false, false, 0]);
  assert.deepEqual(r.dots, ['todo', 'todo', 'todo', 'todo']);
});

test('playing: "2/4" and the step\'s name, the fill on the step the figure is on, the ring on the one Next reached', () => {
  const r = railOf({ ...base, phase: 'play', at: 1, ring: 2 });
  assert.equal(r.count, '3/4'); assert.equal(r.name, 'Tract dilated'); assert.equal(r.sub, '');
  assert.equal(r.fill, 1 / 3); assert.equal(r.ring, 2 / 3); assert.equal(r.ringOn, true);
  assert.deepEqual(r.dots, ['done', 'on', 'todo', 'todo']);
  assert.equal(r.action, 'Next step');
});

test('the catheter on its way in (at -1, ring 0) already shows step 1', () => {
  const r = railOf({ ...base, phase: 'play', at: -1, ring: 0 });
  assert.equal(r.count, '1/4'); assert.equal(r.name, 'Catheter in'); assert.equal(r.fill, 0); assert.equal(r.ring, 0);
});

test('on the last step Next moves on, so the button rests; a ring past the end holds the last dot', () => {
  assert.equal(railOf({ ...base, phase: 'play', at: 3, ring: 3 }).disabled, true);
  const past = railOf({ ...base, phase: 'wait', at: 3, ring: 4 });
  assert.equal(past.ring, 1); assert.equal(past.count, '4/4');
});

test('done: every dot played, Replay', () => {
  const r = railOf({ ...base, phase: 'done', at: 3, ring: 3 });
  assert.deepEqual(r.dots, ['done', 'done', 'done', 'done']); assert.equal(r.action, 'Replay TIPS'); assert.equal(r.icon, 'replay'); assert.equal(r.fill, 1);
});

test('a procedure this patient cannot have: dimmed with why, the button off', () => {
  const r = railOf({ ...base, phase: 'idle', why: 'No TIPS with a bilirubin this high' });
  assert.equal(r.disabled, true); assert.equal(r.ringOn, false); assert.equal(r.name, 'TIPS');
});

test('one step: no division by zero, a single dot', () => {
  const r = railOf({ ...base, steps: [steps[0]!], phase: 'play', at: 0, ring: 0 });
  assert.equal(r.fill, 0); assert.equal(r.ring, 0); assert.equal(r.sub, ''); assert.equal(r.count, '1/1');
});

test('the card has one row and no paragraph or button row left (the old .pz-procs / .pz-abb in ProcRow), and it moves by transform only', () => {
  const src = readFileSync('src/ui/cards/ProcRow.tsx', 'utf8');
  assert.doesNotMatch(src, /pz-procs|pz-abb|pz-ab"/);
  assert.match(src, /railOf\(st\)/);
  assert.match(src, /transform: `scaleX/); assert.match(src, /transform: `translateX/);
  const css = mergedCss('app-04-presenter.css');
  assert.doesNotMatch(readFileSync('src/ui/base-overrides.css', 'utf8'), /\.pz-procs/);   // (the copied sheet still carries the old rules, dead: nothing renders them)
  for (const sel of ['.pz-prail-fill {', '.pz-prail-at {']) {
    const at = css.indexOf(`\n${sel}`), rule = css.slice(at, css.indexOf('}', at));
    assert.match(rule, /transition: transform var\(--d-surface\)/, `${sel} glides`);
  }
  assert.match(css, /\.pz-prail-tx \{[^}]*animation: pz-prail-in/, 'the name fades in, never pops');
  // every deck's procedure comes through this one row
  assert.match(readFileSync('src/ui/cards/TeachingCard.tsx', 'utf8'), /<ProcRow slide=\{slide\} deck=\{deck\} \/>/);
});

test('EUS glue: every step\'s short line is on the card (never behind hover), the current one shown, all in one cell so nothing reflows', () => {
  const glue = ['Varix found', 'Needle in', 'Coils'].map((t, i) => [`g${i}`, t, 'c', '', '', '', '', '', `line ${i}`]);
  assert.equal(railOf({ ...base, steps: glue }).line, 0, 'step 1\'s line before Play');
  const r = railOf({ ...base, steps: glue, phase: 'play', at: 1, ring: 2 });
  assert.deepEqual(r.lines, ['line 0', 'line 1', 'line 2']); assert.equal(r.line, 2);
  assert.equal(railOf(base).lines, null, 'no lines row for a procedure without them');
  const css = mergedCss('app-04-presenter.css');
  assert.match(css, /\.pz-prail-cap > span \{ grid-area: 1 \/ 1; opacity: 0; transition: opacity/);
  assert.doesNotMatch(readFileSync('src/ui/cards/ProcRow.tsx', 'utf8'), /s\[8\]/, 'the line is not a tooltip');
});

test('a long name is never cut off: measured and scaled to fit its room (to the 12 px floor in CSS), wrapped only past that', () => {
  assert.equal(nameFit(120, 200), 1, 'fits: full size');
  assert.equal(nameFit(200, 200.4), 1, 'a half pixel of rounding fits');
  assert.equal(nameFit(250, 200), 0.8, 'too wide: the scale that fits');
  assert.ok(250 * nameFit(250, 199) <= 199, 'never a hair over');
  assert.equal(nameFit(0, 200), 1, 'nothing measured yet: full size');
  const src = readFileSync('src/ui/cards/ProcRow.tsx', 'utf8');
  assert.match(src, /fitRailName\(el\)/); assert.match(src, /observeThenFit\(/); assert.match(src, /fonts\.ready\.then/);
  assert.doesNotMatch(src, /--ch|chars/, 'no character-count guess');
  const css = mergedCss('app-04-presenter.css');
  assert.doesNotMatch(css.slice(css.indexOf('.pz-prail {'), css.indexOf('.pz-prail-cap')), /text-overflow: ellipsis|cqi/);
  assert.match(css, /\.pz-prail-tx \{[^}]*font-size: max\(var\(--t-cap\), calc\(1em \* var\(--pr-z, 1\)\)\)/);
  assert.match(css, /\.pz-prail-tx\[data-wrap\] \{[^}]*white-space: normal/);
  // the scale is on the words, not the room: the name they replace keeps its own size while it fades out behind them (motion review fault 5, 25 Dec)
  const el = (w: number) => { const m = new Map<string, string>(), at = new Map<string, string>(); return { m, at, scrollWidth: w,
    setAttribute: (k: string, v: string) => at.set(k, v), removeAttribute: (k: string) => at.delete(k), style: { setProperty: (k: string, v: string) => m.set(k, v), removeProperty: (k: string) => m.delete(k) } }; };
  const now = el(250), old = el(160), room = { ...el(0), clientWidth: 200, firstElementChild: now };
  old.m.set('--pr-z', '1');
  fitRailName(room as never);
  assert.deepEqual([now.m.get('--pr-z'), old.m.get('--pr-z'), room.m.size], ['0.8', '1', 0]);
});

test('a late font never resizes the name on screen: the words stay hidden until they are fitted with it, then fade in', () => {
  const src = readFileSync('src/ui/cards/ProcRow.tsx', 'utf8');
  assert.match(src, /fonts\.status === 'loaded'/); assert.match(src, /setAttribute\('data-fit', ''\)/);
  const css = mergedCss('app-04-presenter.css');
  assert.match(css, /\.pz-prail-t \{[^}]*opacity: 0; transition: opacity/);
  assert.match(css, /\.pz-prail-t\[data-fit\] \{ opacity: 1; \}/);
});
