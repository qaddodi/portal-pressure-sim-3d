import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// A worker's answer for the Lobule (cells, ink, strand lines, strand detail, a neighbour tile) used to ask the clock for a frame whatever was on screen, and an ask is for the whole 3D figure by default
// (clock/frame.ts): during the boot build, with the body shown, each one drew the figure again for an unchanged picture, about 42 ms of GPU on an iPhone. The Lobule's `update` steps none of those parts while
// the view is off (awayFromView), so the frame did nothing for them. Now they ask only while the Lobule is on screen (13 Dec 2026, audit-to-app report section 3 item 2).
class FakeBitmap { width = 1; height = 1; close(): void {} }
(globalThis as { ImageBitmap?: unknown }).ImageBitmap = FakeBitmap;
const { CelScene } = await import('../src/scene/scene.ts');
const { Lobule3D } = await import('../src/scene/micro3d/lobule3d.ts');
const { clock } = await import('../src/clock/frame.ts');

const scene = new CelScene();
const lob = new Lobule3D(scene.lobule, scene.shared, true) as unknown as { askFrame(tag: string): void; hidLobule: boolean };
const asked: string[] = [];
const was = clock.invalidate;
clock.invalidate = ((tag: string) => { asked.push(tag); }) as typeof clock.invalidate;
test.after(() => { clock.invalidate = was; });

test('a landed answer asks for no frame while the Lobule is not on screen, and asks while it is', () => {
  scene.lobule.setVisible(false);
  lob.askFrame('lobule-ink'); lob.askFrame('strand-lines');
  assert.deepEqual(asked, [], 'the body is shown: nothing to draw for it');
  scene.lobule.setVisible(true);
  lob.askFrame('lobule-ink');
  assert.deepEqual(asked, ['lobule-ink'], 'the view is on: the frame is asked for');
  // (the sinusoid whole over it: the Lobule is not drawn either)
  lob.hidLobule = true; lob.askFrame('lobule-cells');
  assert.deepEqual(asked, ['lobule-ink']);
  lob.hidLobule = false;
});

test('every worker answer of the Lobule asks through it: no raw clock.invalidate is left in lobule3d.ts, and the neighbour tile asks only while the view is on', () => {
  const lob3d = readFileSync('src/scene/micro3d/lobule3d.ts', 'utf8');
  assert.equal((lob3d.match(/clock\.invalidate\(/g) ?? []).length, 1, 'only askFrame itself');
  for (const tag of ["'lobule-cells'", 'INK_TAG', "'strand-lines'", "'strand-detail'"]) assert.ok(lob3d.includes(`this.askFrame(${tag})`), tag);
  assert.ok(readFileSync('src/scene/parts/build.ts', 'utf8').includes("this.lobule.onTile = () => { if (this.lobule.isVisible) clock.invalidate('lobule-field'); };"));
});

test('?perf names who asked for the frames and which scene systems moved, since Reset', async () => {
  const { createClock } = await import('../src/clock/frame.ts');
  const { perfReport } = await import('../src/ui/perf/report.ts');
  let t = 1000, id = 0;
  const q = new Map<number, (t: number) => void>();
  const c = createClock({ raf: (cb) => { q.set(++id, cb); return id; }, cancel: (i) => { q.delete(i); }, now: () => t });
  const tick = (): void => { t += 16; const cbs = [...q.values()]; q.clear(); cbs.forEach((cb) => cb(t)); };
  for (let i = 0; i < 3; i++) { c.invalidate('lobule-ink'); c.invalidate('scene'); tick(); }
  c.invalidate('scene'); tick();
  assert.deepEqual(c.stats().askedBy, [['scene', 4], ['lobule-ink', 3]]);
  c.resetStats(); assert.deepEqual(c.stats().askedBy, []);
  const report = perfReport({ ...c.stats(), askedBy: [['scene', 4], ['lobule-ink', 3]] } as never, { ua: 'x', dpr: 1, size: '1x1', look: 'l', hash: 'h', scene: { moving: ['flow'], ambientOnly: false, frames: { flow: 9, disease: 2 }, updates: 10 } });
  assert.match(report, /who asked for the frames since Reset[^\n]*scene 4 · lobule-ink 3/);
  assert.match(report, /scene systems that moved, frames since Reset \(of 10 scene updates\): flow 9 · disease 2/);
});
