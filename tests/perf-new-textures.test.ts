// ?perf names a slow frame that uploaded textures for the first time (3 Dec: a 153 ms first Lobule draw on an iPhone, "most in render", with no late program: the plate's 2048 px pictures
// are sent to the GPU inside the first frame that draws them, and the line could not say so).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frameBegin, frameEnd, renderStats, type InfoLike } from '../src/clock/render-stats.ts';
import { perfReport } from '../src/ui/perf/report.ts';

const info = (): InfoLike => ({ render: { calls: 84, triangles: 1.5e6, lines: 0, points: 0 }, memory: { geometries: 300, textures: 20 }, programs: [], reset() {} });

test('a frame that uploads textures for the first time is named with their count on its slow-frame line; a frame that uploads none says nothing more', () => {
  const i = info();
  frameBegin(i); i.memory.textures += 3; frameEnd(i);
  assert.equal(renderStats()!.newTextures, 3);
  const slow = [{ frame: 671, at: 0, ms: 153, gap: 17, phases: { engine: 0, tween: 0, camera: 1, render: 151, tags: 1 }, tags: ['lobule-captions'], bound: 'cpu' as const, gl: renderStats() }];
  const txt = perfReport({ framesDrawn: 1, windowFrames: 1, p50: 1, p95: 1, max: 153, slow, awake: false, holds: [] }, { ua: 'x', dpr: 3, size: '440x894', look: 'black', hash: 'h' });
  assert.match(txt, /84 calls, 1500000 tris · 3 new textures uploaded/);
  frameBegin(i); frameEnd(i);
  assert.equal(renderStats()!.newTextures, 0);
  const txt2 = perfReport({ framesDrawn: 1, windowFrames: 1, p50: 1, p95: 1, max: 30, slow: [{ ...slow[0]!, gl: renderStats() }], awake: false, holds: [] }, { ua: 'x', dpr: 3, size: '440x894', look: 'black', hash: 'h' });
  assert.doesNotMatch(txt2, /new texture/);
});
