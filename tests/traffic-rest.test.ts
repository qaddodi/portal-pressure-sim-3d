// What a still picture does not wait for (src/debug/snapshot/traffic-rest.ts): motion that never ends. Gastric varices 5 (13 Dec headless run, round 1) is a body slide with a pool's ripple going round and the lobule's
// pictures going up to the GPU out of sight: the scene's "every mover is ambient" is false for the micro work alone, so the settle waited 2 x 400 ms on a ripple.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trafficOnly, type MotionFacts } from '../src/debug/snapshot/traffic-rest.ts';

const facts = (o: Partial<MotionFacts> = {}): MotionFacts => ({
  ids: ['micro', 'disease'], offView: true, microWhy: 'away', sceneAmbient: false, diseaseAmbient: true, procsLoopOnly: true, probesLoopOnly: true, ...o,
});

test('a body slide: the lobule\'s pictures going up and a pool\'s ripple are no change to wait for', () => {
  assert.equal(trafficOnly(facts()), true);
});
test('the ripple is judged on the disease layer\'s own motion: a layer that is really changing is waited for', () => {
  assert.equal(trafficOnly(facts({ diseaseAmbient: false })), false);
});
test('with the lobule in the picture its pictures going up are a change that is waited for', () => {
  assert.equal(trafficOnly(facts({ offView: false })), false);
  assert.equal(trafficOnly(facts({ offView: false, microWhy: 'lobule3d-traffic', ids: ['micro'] })), true, 'the lobule\'s own traffic is not');
});
test('a procedure or a probe that is not only looping, or any other mover, is waited for', () => {
  assert.equal(trafficOnly(facts({ ids: ['procedures'], procsLoopOnly: false })), false);
  assert.equal(trafficOnly(facts({ ids: ['probes'], probesLoopOnly: false })), false);
  assert.equal(trafficOnly(facts({ ids: ['micro', 'camera'] })), false);
  assert.equal(trafficOnly(facts({ ids: [] })), false);
});
