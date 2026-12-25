// The page learns what the procedure player is doing from shared/procedure-state.ts, never by importing the scene (16 Dec review ARCH-01: ReadingTool held the clock page-only
// while still importing scene/api.ts, which the one-clock rule in figure-dirty.test.ts forbids). One writer (the procedure layer), many readers (the page's cards).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { procedureDriven, procedurePlaying, publishProcedure } from '../src/shared/procedure-state.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = `${dir}/${n}`; return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(n) ? [p] : []; });

test('the store holds what the layer published and clears with nulls', () => {
  publishProcedure({ kind: 'hvpgcath', t: 1200 }, { kind: 'hvpgcath', t: 1200, goal: 3000, moving: true });
  assert.deepEqual(procedurePlaying(), { kind: 'hvpgcath', t: 1200 });
  assert.equal(procedureDriven()?.moving, true);
  publishProcedure(null, null);
  assert.equal(procedurePlaying(), null); assert.equal(procedureDriven(), null);
});

test('the procedure layer publishes at every change and after every frame it advanced', () => {
  const s = read('src/scene/procedures/layer.ts');
  assert.match(s, /update\(now: number, motionDt\?: number\): boolean \{\s*const moving = this\.advance\(now, motionDt\);\s*this\.publish\(\);/, 'update = advance, then publish');
  // every place that starts, aims or ends a run/step says so at once (a page card reads between frames)
  for (const m of ['play(kind', 'drive(kind', 'aimAt(goal', 'stop(keep', 'private endReplaced']) {
    const at = s.indexOf(m); assert.ok(at > 0, `${m} found`);
    const body = s.slice(at, s.indexOf('\n  }\n', at));
    assert.match(body, /this\.publish\(\)/, `${m} publishes`);
  }
});

test('the reading card reads the store, not the scene', () => {
  const s = read('src/ui/talk/ReadingTool.tsx');
  assert.match(s, /shared\/procedure-state\.ts/);
  assert.ok(!/scene\/|sceneApi/.test(s.replace(/\/\/.*$/gm, '')), 'ReadingTool does not import or call the scene');
});

test('only the procedure layer writes the store', () => {
  const root = new URL('../src/', import.meta.url).pathname.replace(/\/$/, '');
  const writers = walk(root).filter((p) => /publishProcedure\(/.test(readFileSync(p, 'utf8'))).map((p) => p.slice(root.length));
  assert.deepEqual(writers.sort(), ['/scene/procedures/layer.ts', '/shared/procedure-state.ts']);
});
