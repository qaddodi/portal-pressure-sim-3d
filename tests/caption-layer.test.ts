// new-feature: src/scene/labels/caption-layer.ts (19 Dec review R2: one label core under every view's captions)
// Every claim store tells its listeners on a real move and only then, and one list wakes every label layer on every wall; the layers go through that list, never a subset of their own.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxStore, boxesKey } from '../src/scene/labels/claim-store.ts';
import { ANATOMY_OWN_WALLS, WALL_SOURCES, onFigureWalls } from '../src/scene/labels/figure-walls.ts';
import { calloutClaims } from '../src/scene/labels/callout-claims.ts';
import { chromeClaims } from '../src/scene/labels/chrome-claims.ts';
import { creditClaim } from '../src/scene/labels/credit-claim.ts';
import { probeClaims } from '../src/scene/labels/probe-claims.ts';
import { scopeClaims } from '../src/scene/labels/scope-claims.ts';
import { setFootNote } from '../src/shared/foot-note.ts';
import { setTestsPlace } from '../src/ui/tests/room.ts';
import { useUi } from '../src/ui/ui-store.ts';

const B = (x: number) => ({ x0: x, y0: 10, x1: x + 50, y1: 40 });

test('a claim store tells its listeners when a box moves by a pixel or more, never for less, and stops when unsubscribed', () => {
  const s = boxStore();
  let n = 0;
  const off = s.subscribe(() => { n++; });
  assert.equal(s.put([B(100)]), true);
  assert.equal(s.put([B(100.3)]), false, 'under half a pixel is the same room');
  assert.equal(s.put([B(101)]), true);
  assert.equal(n, 2);
  off();
  s.put([B(200)]);
  assert.equal(n, 2);
  assert.equal(boxesKey(s.now), '200,10,250,40');
});

test('every wall source wakes a layer: the callouts, the chrome, the ©, the probe, the scope ring (it used to tell no one), the Tests card, the foot note and the cards\' boxes', () => {
  const heard: string[] = [];
  let after = false;
  let now = '';
  const off = onFigureWalls(() => { if (after) heard.push('after'); else if (now && !heard.includes(now)) heard.push(now); });
  const move: Record<(typeof WALL_SOURCES)[number], () => void> = {
    callouts: () => calloutClaims.set([B(10)]),
    chrome: () => chromeClaims.set([B(20)]),
    credit: () => creditClaim.set({ x: 30, y: 30, w: 40, h: 12 }),
    probe: () => probeClaims.set([B(400)]),
    scope: () => scopeClaims.set([B(50)]),
    tests: () => setTestsPlace({ kind: 'side', rect: { x: 600, y: 60, w: 300, h: 500 } } as Parameters<typeof setTestsPlace>[0]),
    footNote: () => setFootNote({ x0: 0, y0: 700, x1: 200, y1: 740 }),
    boxes: () => useUi.setState({ boxes: { ...useUi.getState().boxes } }),
  };
  for (const k of WALL_SOURCES) { now = k; move[k](); }
  off();
  assert.deepEqual(heard, [...WALL_SOURCES]);
  // (and the remover takes every listener off)
  after = true;
  scopeClaims.set([B(60)]); calloutClaims.set([B(70)]);
  assert.equal(heard.length, WALL_SOURCES.length, 'nothing heard after the remover');
  for (const reset of [() => calloutClaims.set([]), () => chromeClaims.set([]), () => creditClaim.set(null), () => probeClaims.set([]), () => scopeClaims.set([]), () => setTestsPlace(null), () => setFootNote(null)]) reset();
});

test('the core makes the one ride and ghosts each caption layer rides on (none keeps its own)', async () => {
  const { startCaptionLayer } = await import('../src/scene/labels/caption-layer.ts');
  const { CaptionRide, CaptionGhosts } = await import('../src/scene/labels/ride.ts');
  const style = { setProperty: () => undefined };
  let got: { gate: unknown; ghosts: unknown } | null = null, gone = false;
  const run = startCaptionLayer({ style } as unknown as HTMLDivElement, {
    tag: 't', name: 'T', vars: () => ({}), setup: (core) => { got = core; return { tick: () => false, dispose: () => { gone = true; } }; },
  }, () => 'light');
  assert.ok(got!.gate instanceof CaptionRide && got!.ghosts instanceof CaptionGhosts);
  run.stop();
  assert.ok(gone, 'the view is told when the layer goes');
});

// 1802cae: the anatomy layer heard the callouts it writes itself, so each solve woke the next and the figure redrew at 60 fps at rest (the speed thread, 721 of 724 idle frames).
test('a layer that writes walls in its own frame (the anatomy: callouts, probe) rests: a solve never wakes the next, while every other wall still wakes it', () => {
  let dirty = true, solves = 0, x = 100;
  const off = onFigureWalls(() => { dirty = true; }, ANATOMY_OWN_WALLS);
  // (its frame: a solve writes its own claims a pixel on each time, as the leaders follow the figure's drift)
  const frame = () => { if (!dirty) return false; dirty = false; solves++; x++; calloutClaims.set([B(x)], [], [[x, 0, x + 9, 9]]); probeClaims.set([B(x + 300)]); return true; };
  let asked = 0;
  for (let i = 0; i < 120; i++) if (frame()) asked++;
  assert.equal(solves, 1, 'one solve, then rest');
  assert.ok(asked <= 1, `asked ${asked} frames at rest`);
  chromeClaims.set([B(33)]);
  assert.ok(dirty, 'a wall it does not write still wakes it');
  off();
  for (const reset of [() => calloutClaims.set([]), () => probeClaims.set([]), () => chromeClaims.set([])]) reset();
});
