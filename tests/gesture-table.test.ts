// The one gesture table (controls review, 2 Dec 2026, rec 1; src/ui/surface/gesture.ts). Root cause it fixes: 18 recognisers each kept their own list of what a touch must leave alone
// and their own numbers for a tap, a hold and a double tap, so a control added in one place was taken from in another. Rule pinned here: every recogniser reads the table's numbers,
// and its kinds answer the cases that broke (a press just off a slide's slider zoomed the card; a pushed page and the keys did not know a role="slider").
// The lint rule `touch-owner-list` (scripts/lint-rules.mjs) keeps any other selector list of controls out of the source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/ui/surface/gesture.ts';
import * as figure from '../src/scene/gesture/controller.ts';
import { HOLD_MS as LASER_HOLD, HOLD_SLOP as LASER_SLOP } from '../src/ui/deck/laser.ts';
import { AXIS_AT as SLIDE_AXIS, ownsTouch } from '../src/ui/cards/swipe-own.ts';
import { emptyTap } from '../src/ui/cards/card-zoom.ts';
const targetOf = (e: unknown) => G.keyTarget(e as Element | null);   // (useKeys.ts targetOf is this, and pulls in the shell's stylesheets)

/** A stand-in element: its own selectors (a tag, classes, attributes as written in a list) and its parent; `matches` and `closest` read a comma list the way the browser does for these simple parts. */
type El = { own: string[]; parentElement: El | null; nodeType: 1; matches(s: string): boolean; closest(s: string): El | null };
const parts = (s: string) => s.split(/,(?![^[]*\])/).map((x) => x.trim());
const el = (own: string[], parentElement: El | null = null): El => {
  const e: El = { own, parentElement, nodeType: 1,
    matches: (s) => parts(s).some((p) => own.includes(p)),
    closest: (s) => { for (let n: El | null = e; n; n = n.parentElement) if (n.matches(s)) return n; return null; } };
  return e;
};

test('one set of numbers: the figure, the laser, the slide swipe and the links read the table', () => {
  assert.equal(figure.TAP_SLOP_TOUCH, G.TAP_SLOP_TOUCH); assert.equal(figure.TAP_SLOP_MOUSE, G.TAP_SLOP_MOUSE);
  assert.equal(figure.DOUBLE_TAP_MS, G.DOUBLE_TAP_MS); assert.equal(figure.DOUBLE_TAP_PX, G.DOUBLE_TAP_PX);
  assert.equal(figure.HOLD_MS, G.HOLD_MS, 'the figure\'s hold-then-tilt (owner, 25 Nov) is the one hold');
  assert.equal(LASER_HOLD, G.HOLD_MS); assert.equal(LASER_SLOP, G.TAP_SLOP_TOUCH);
  assert.equal(SLIDE_AXIS, G.AXIS_AT);
  assert.equal(G.tapSlop('mouse'), G.TAP_SLOP_MOUSE); assert.equal(G.tapSlop('touch'), G.TAP_SLOP_TOUCH); assert.equal(G.tapSlop('pen'), G.TAP_SLOP_TOUCH);
});

test('a press on a slider row\'s name, value or margin is the slider\'s: a slide card does not zoom', () => {
  const card = el(['.pz-card']);
  const row = el(['.sl-row'], card), name = el(['.sl-n'], row), wrap = el(['.range-wrap'], row);
  assert.equal(emptyTap(name as unknown as Element, card as unknown as Element), false, 'the name');
  assert.equal(emptyTap(row as unknown as Element, card as unknown as Element), false, 'the row\'s margin above and below the input');
  assert.equal(emptyTap(wrap as unknown as Element, card as unknown as Element), false, 'the track');
  assert.equal(emptyTap(el(["p"], card) as unknown as Element, card as unknown as Element), true, 'the words of the card still zoom it');
});

test('every drag control is owned the same way by every recogniser', () => {
  for (const own of [['input[type="range"]'], ['[role="slider"]'], ['[role="separator"]'], ['.range-wrap'], ['.stent-editor'], ['[data-scrub]'], ['[data-own]'], ['textarea'], ['select']]) {
    const t = el(own);
    assert.equal(G.ownsDrag(t), true, `${own} owns its drag`);
    assert.equal(ownsTouch(t as unknown as Element), true, `${own}: the slide swipe and the dock leave it alone`);
    assert.equal(G.isControl(t), true, `${own} is a control`);
  }
  assert.equal(G.ownsDrag(el(['div'])), false);
  assert.equal(G.ownsDrag(el(['button'])), false, 'a button is a place a swipe may start');
  assert.equal(ownsTouch(el(['.sh-sheet']) as unknown as Element), true, 'a sheet over the slide keeps its touches');
});

test('keys: a slider of any kind keeps its arrows, a field every key, a switch its own', () => {
  assert.equal(targetOf(el(['input[type="range"]']) as unknown as Element), 'range');
  assert.equal(targetOf(el(['[role="slider"]']) as unknown as Element), 'range', 'the Chart\'s plot and strip, the case bar');
  assert.equal(targetOf(el(['[role="separator"]']) as unknown as Element), 'range', 'the Tests divider');
  assert.equal(targetOf(el(['textarea']) as unknown as Element), 'text');
  assert.equal(targetOf(el(['[role="switch"]']) as unknown as Element), 'switch');
  assert.equal(targetOf(el(['button']) as unknown as Element), 'button');
  assert.equal(targetOf(el(['canvas']) as unknown as Element), 'figure');
  assert.equal(targetOf(null), 'page');
});

test('a track answers the keys a slider has: arrows a step, Page Up and Down ten, Shift with an arrow grows, Home and End the ends', () => {
  assert.deepEqual(G.trackKey('ArrowRight'), { kind: 'step', by: 1 }); assert.deepEqual(G.trackKey('ArrowDown'), { kind: 'step', by: -1 });
  assert.deepEqual(G.trackKey('ArrowLeft', true), { kind: 'grow', by: -1 });
  assert.deepEqual(G.trackKey('PageUp'), { kind: 'page', by: 1 });
  assert.equal(G.trackKey('Home')?.kind, 'start'); assert.equal(G.trackKey('End')?.kind, 'end');
  assert.equal(G.trackKey('a'), null); assert.equal(G.trackKey(' '), null);
  assert.equal(G.gripReach('touch') * 2, 44, 'a finger has the tap size to take a grip'); assert.equal(G.gripReach('mouse') * 2, 36, 'a mouse has its --hit too (4 Dec UI review K-17)');
});

test('Esc in a plain text field closes the menu it stands in; a field that took Esc itself, a composing key and any other key do not (19 Dec review F-2)', async () => {
  const { escapeInField } = await import('../src/ui/surface/layers.ts');
  const field = el(['textarea']) as unknown as Element, button = el(['button']) as unknown as Element;
  assert.equal(escapeInField({ key: 'Escape', target: field }), true);
  assert.equal(escapeInField({ key: 'Escape', target: field, defaultPrevented: true }), false, 'a field with an Esc of its own');
  assert.equal(escapeInField({ key: 'Escape', target: field, isComposing: true }), false, 'an input method\'s Esc is its own');
  assert.equal(escapeInField({ key: 'Enter', target: field }), false);
  assert.equal(escapeInField({ key: 'Escape', target: button }), false, 'the page\'s keys close a menu from anywhere but a field');
});
