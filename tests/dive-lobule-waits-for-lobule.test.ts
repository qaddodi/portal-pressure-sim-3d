// 9 Dec 2026, "Loading lobule and sinusoids from anatomy is taking FOREVER": a dive into the Lobule waited for the sinusoid's shapes too (907 of 1,890 priming steps, 1,508 of 3,190 ms in node, 47%),
// which the Lobule never draws. The priming now makes the Lobule's own parts first; a dive into the Lobule goes the moment they are primed, and the sinusoid's shapes are made after, not rushed
// through the flight. A dive into the sinusoid still waits for everything.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { CelScene } = await import('../src/scene/scene.ts');

type Sc = {
  micro: { sinus: { shapeReady: boolean } } | null; microStep(): boolean; microPrimedNow: boolean; lobuleReadyNow: boolean; microWhat: string; microJob: unknown;
  primedFor(v: string): boolean; figureView: string; heldDive: unknown; buildMicroIdle(u?: boolean): void; hold(h: unknown): void; releaseDive(): void; diveParts: boolean;
  microReady: boolean; lobuleLive: boolean; microLive: boolean;
};
const room = { x: 0, y: 0, w: 400, h: 600 };

test('the Lobule is primed before the sinusoid, and a dive into it needs nothing of the sinusoid', () => {
  const s = new CelScene({ joins: 'old' }) as unknown as Sc;
  s.buildMicroIdle = () => undefined;
  let steps = 0, atLobule = -1;
  while (steps < 200000 && !s.microPrimedNow) {
    s.microStep(); steps++;
    if (atLobule < 0 && s.lobuleReadyNow) atLobule = steps;
  }
  assert.ok(s.microPrimedNow, 'everything primes in the end');
  assert.ok(atLobule > 0 && atLobule < steps * 0.65, `the Lobule was ready at step ${atLobule} of ${steps}`);
});

test('at the moment the Lobule is ready the sinusoid is not, and only the Lobule dive may go', () => {
  const s = new CelScene({ joins: 'old' }) as unknown as Sc;
  s.buildMicroIdle = () => undefined;
  let g = 0;
  while (g++ < 200000 && !s.lobuleReadyNow) s.microStep();
  assert.equal(s.micro!.sinus.shapeReady, false, 'no sinusoid shape was made for it');
  assert.equal(s.primedFor('lobule'), true);
  assert.equal(s.primedFor('sinusoid'), false, 'the sinusoid dive still waits for its own parts');
  assert.equal(s.microReady, false);
  assert.equal(s.lobuleLive, true, 'the Lobule is stepped in a frame');
  assert.equal(s.microLive, false, 'the sinusoid is not');
  s.figureView = 'lobule';
  assert.equal(s.diveParts, true, 'the dive frame may be shown for the Lobule');
  s.figureView = 'sinusoid';
  assert.equal(s.diveParts, false, 'not for the sinusoid');
});

test('a held dive into the Lobule is released by the Lobule being primed, and the job that was rushed for it is made again at the idle pace', () => {
  const s = new CelScene({ joins: 'old' }) as unknown as Sc;
  s.buildMicroIdle = () => undefined;
  s.figureView = 'lobule';
  s.hold({ shot: 'play', room });
  assert.ok(s.heldDive);
  let g = 0;
  while (g++ < 200000 && s.heldDive) s.microStep();
  assert.equal(s.heldDive, null, 'the dive went');
  assert.equal(s.microPrimedNow, false, 'with the sinusoid still to make');
  assert.equal(s.micro!.sinus.shapeReady, false);
});

test('a held dive into the sinusoid waits until everything is primed', () => {
  const s = new CelScene({ joins: 'old' }) as unknown as Sc;
  s.buildMicroIdle = () => undefined;
  s.figureView = 'sinusoid';
  s.hold({ shot: 'play', room });
  let g = 0;
  while (g++ < 200000 && !s.lobuleReadyNow) s.microStep();
  s.releaseDive();
  assert.ok(s.heldDive, 'the Lobule alone does not let the sinusoid dive go');
  while (g++ < 200000 && !s.microPrimedNow) s.microStep();
  assert.equal(s.heldDive, null);
});
