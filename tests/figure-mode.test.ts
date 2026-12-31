// new-feature: docs/approved/figure-mode.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clickerKey, type ClickCtx } from '../src/ui/deck/clicker.ts';
import { owe, glideStep, nothingOwed, PRESS, HELD, type Owed } from '../src/ui/deck/figure-move.ts';
import { forwards } from '../src/ui/deck/presenter-window.ts';
import { commandOf, PROTOCOL } from '../src/ui/deck/kit/presenter-view.js';
import { useUi } from '../src/ui/ui-store.ts';
import { figureGrow, barOf, FIGURE_EXTRA } from '../src/ui/layout/plan.ts';
import { CameraRig } from '../src/scene/camera/rig.ts';

const ctx: ClickCtx = { digits: '', jumpOpen: false, wallet: false, controlOwnsEnter: false, controlOwnsArrows: false, inField: false, stops: 9 };
const key = (k: string, figure: 'turn' | 'flat' | null, more: object = {}) => clickerKey({ key: k, code: '', ...more }, { ...ctx, figure });

test('out of the mode the arrows turn the slides, and V asks for the mode', () => {
  assert.deepEqual(key('ArrowRight', null), { type: 'move', to: 'next' });
  assert.deepEqual(key('v', null), { type: 'figure' });
  assert.equal(key('=', null), null);
  assert.deepEqual(key('v', null, { repeat: true }), { type: 'swallow' });
});

test('in the mode the arrows, = and − move the figure and a held key repeats', () => {
  assert.deepEqual(key('ArrowRight', 'turn'), { type: 'nudge', dir: 'right', slide: false, held: false });
  assert.deepEqual(key('ArrowUp', 'turn', { shiftKey: true }), { type: 'nudge', dir: 'up', slide: true, held: false });
  assert.deepEqual(key('ArrowLeft', 'turn', { repeat: true }), { type: 'nudge', dir: 'left', slide: false, held: true });
  assert.deepEqual(key('ArrowLeft', 'flat'), { type: 'nudge', dir: 'left', slide: true, held: false });   // (a flat view cannot turn: the arrows move it)
  assert.deepEqual(key('=', 'turn'), { type: 'nudge', dir: 'in', slide: false, held: false });
  assert.deepEqual(key('-', 'turn'), { type: 'nudge', dir: 'out', slide: false, held: false });
  assert.deepEqual(key('0', 'turn'), { type: 'fit' });
  assert.deepEqual(key('v', 'turn'), { type: 'figure' });
  assert.deepEqual(key('Escape', 'turn'), { type: 'escape' });
  // (Space and a clicker still reach the talk, which plays a slide's own steps and keeps the slide)
  for (const k of [' ', 'Enter', 'PageDown']) assert.deepEqual(key(k, 'turn'), { type: 'move', to: 'next' });
  assert.deepEqual(key('PageUp', 'turn'), { type: 'move', to: 'back' });
  // (a slider or a list the keyboard is on keeps its arrows)
  assert.equal(clickerKey({ key: 'ArrowLeft', code: '' }, { ...ctx, figure: 'turn', controlOwnsArrows: true }), null);
});

test('the notes window sends the mode’s keys across', () => {
  const ev = (k: string) => ({ key: k, code: '', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false });
  for (const k of ['v', '=', '-', '+', 'ArrowUp', 'ArrowRight']) {
    assert.ok(forwards(ev(k)), k);
    assert.ok(commandOf({ v: PROTOCOL, sid: 'abc', t: 'cmd', c: 'key', k, code: '' } as never, 'abc'), `${k} arrives`);
  }
});

test('the slide stays until the mode is off, whoever asks to leave it', () => {
  const stops = [0, 1, 2].map(() => ({ beats: 1 })) as never;
  const ui = () => useUi.getState();
  ui().setStops(stops);
  ui().move('next');
  ui().setFigure('turn');
  const at = ui().pos, asked = ui().figureKept;
  assert.equal(ui().move('next'), false);
  assert.equal(ui().move('back'), false);
  assert.equal(ui().move('last'), false);
  ui().go(0);
  assert.deepEqual(ui().pos, at);
  assert.equal(ui().figure, 'turn');
  assert.equal(ui().figureKept, asked + 4);   // (each time the talk is told, and says so)
  ui().setFigure(null);
  ui().move('next');
  assert.equal(ui().pos.stop, at.stop + 1);
});

test('a press glides in and lands exactly; a held camera takes nothing', () => {
  let turn = 0, tilt = 0, k = 1, x = 0;
  const hands = { farHand: (dx: number, dy: number, f: number) => { turn += dx; tilt += dy; k *= f; return true; }, farPinch: (_x: number, _y: number, dx: number) => { x += dx; return true; } };
  let o: Owed = nothingOwed();
  o = owe(o, { type: 'nudge', dir: 'right', slide: false, held: false });
  o = owe(o, { type: 'nudge', dir: 'up', slide: false, held: true });
  o = owe(o, { type: 'nudge', dir: 'in', slide: false, held: false });
  o = owe(o, { type: 'nudge', dir: 'left', slide: true, held: false });
  const first = glideStep(o, 16, hands)!;
  assert.ok(turn > 0 && turn < PRESS.turn, 'the first frame moves only a share');
  let left = first;
  for (let i = 0; i < 100 && Object.values(left).some(Boolean); i++) left = glideStep(left, 16, hands)!;
  assert.deepEqual(left, nothingOwed());
  assert.ok(Math.abs(turn - PRESS.turn) < 1e-9 && Math.abs(tilt + HELD.tilt) < 1e-9 && Math.abs(x + PRESS.slide) < 1e-9 && Math.abs(k - PRESS.zoom) < 1e-9);
  assert.equal(glideStep(o, 16, { farHand: () => false, farPinch: () => false }), null);
});

test('the longer pill never reaches over a card', () => {
  const vp = { w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 }, wordsTop: false }, bar = barOf(vp).rect;
  const short = { x: 12, y: 148, w: 489, h: 500 }, tall = { ...short, h: bar.y + 20 - short.y };
  assert.equal(figureGrow(vp, [short, null], 318), FIGURE_EXTRA);
  assert.equal(figureGrow(vp, [tall, null], 318), FIGURE_EXTRA);   // (ends left of where the colour key lands)
  assert.equal(figureGrow(vp, [{ ...tall, w: bar.x - FIGURE_EXTRA - 318 }, null], 318), 0);
  assert.equal(figureGrow({ ...vp, w: 393, h: 852 }, [], 0), 0);
});

test('the keys’ turn is free while the mode has the figure, and the next slide brings it home', () => {
  const room = { x: 0, y: 0, w: 1440, h: 900 };
  const rig = new CameraRig('play', room);
  // (the two gates as scene/Stage.tsx sets them in a talk)
  rig.freeGate = () => rig.borrowed;
  rig.wideGate = () => true;
  rig.resize(1440, 900); rig.goTo('play', room, 0, 0); rig.update(0);
  rig.setOrbit(1.5);
  assert.ok(rig.orbitAngle < 0.5, 'held to the small turn without the keys');
  rig.borrowed = true;
  rig.setOrbit(1.5); rig.setOrbitPitch(0.2);
  assert.ok(Math.abs(rig.orbitAngle - 1.5) < 1e-9 && rig.pitchAngle > 0.1);
  rig.setRoom(room, 1000, undefined, true);
  assert.equal(rig.borrowed, false);
  for (let t = 1000; t < 4000; t += 50) rig.update(t);
  assert.ok(Math.abs(rig.orbitAngle) < 1e-6 && Math.abs(rig.pitchAngle) < 1e-6);
});
