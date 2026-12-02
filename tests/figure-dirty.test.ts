// The figure is redrawn only when it changes (review 2 Dec, F-45 / MOT-03): a frame asked only by a card, a menu, a sheet or a chart leaves the canvas's last picture up, and one stall rule (motionDt) counts a stalled frame the same everywhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createClock, DOM, MOTION_HITCH_MS, type Env } from '../src/clock/frame.ts';

function fake() {
  let t = 1000, id = 0;
  const q = new Map<number, (t: number) => void>();
  const env: Env = { raf: (cb) => { q.set(++id, cb); return id; }, cancel: (i) => { q.delete(i); }, now: () => t };
  const tick = (ms = 16) => { t += ms; const cbs = [...q.values()]; q.clear(); cbs.forEach((cb) => cb(t)); return cbs.length; };
  return { env, tick, pending: () => q.size };
}
/** A clock with the figure's draw standing in for the R3F bridge: counts the frames it would have drawn the 3D. */
function rig() {
  const f = fake(), c = createClock(f.env); let draws = 0, frames = 0;
  c.on('render', () => { frames++; if (c.figureFrame) draws++; });
  return { f, c, draws: () => draws, frames: () => frames };
}

test('a frame asked only by the page around the figure (a card glide, a menu, a chart) does not draw the 3D', () => {
  const { f, c, draws, frames } = rig();
  const h = c.hold('card-rail', DOM);
  for (let i = 0; i < 10; i++) f.tick();
  assert.equal(frames(), 10); assert.equal(draws(), 0, 'ten frames ran for the card, none redrew the figure');
  h.release(); f.tick();
  assert.equal(c.awake, false);
  c.invalidate('chart:x', DOM); f.tick();
  assert.equal(draws(), 0); assert.equal(c.stats().domFrames, 12); assert.equal(c.stats().figureDraws, 0);
});

test('the default ask is for the figure: a new asker that does not say draws a frame it did not need, never a stale picture', () => {
  const { f, c, draws } = rig();
  c.invalidate('anything'); f.tick(); assert.equal(draws(), 1);
  const h = c.hold('camera-shot'); f.tick(); f.tick(); h.release(); assert.equal(draws(), 3);
  c.invalidate('flow', { ambient: true }); f.tick(); f.tick(); f.tick(); assert.equal(draws() >= 4, true, 'an ambient ask (the flow marks going round) is for the figure');
});

test('a card glide and the figure at the same time: the figure still draws every frame the figure asked for, and the card frames alone do not', () => {
  const { f, c, draws, frames } = rig();
  const card = c.hold('card-rail', DOM), cam = c.hold('camera-shot');
  for (let i = 0; i < 4; i++) f.tick();
  assert.equal(draws(), 4, 'a live figure hold keeps the figure drawing under a card glide');
  cam.release();
  for (let i = 0; i < 4; i++) f.tick();
  assert.equal(draws(), 4, 'the figure hold is let go: the card alone draws no more of the figure');
  card.release(); assert.equal(frames() >= 8, true);
});

test('an ask for the figure made during the frame, before its render phase (the scene saying it moved), draws that frame too', () => {
  const { f, c, draws } = rig();
  c.on('camera', () => { c.invalidate('scene'); }, 0);   // (stage.tsx: cel.update(...) true → invalidate)
  const h = c.hold('card-rail', DOM);
  f.tick(); f.tick();
  assert.equal(draws(), 2, 'each frame the scene reported movement is drawn, though a card asked for it');
  h.release();
});

test('a DOM ask made inside a frame does not make that frame a figure frame', () => {
  const { f, c, draws } = rig();
  c.on('tween', () => { c.invalidate('menu', DOM); }, 0);
  c.invalidate('menu', DOM);
  f.tick(); f.tick(); f.tick();
  assert.equal(draws(), 0);
});

test('a steady DOM hold (a running Doppler, trace, Beat card) keeps asking for frames but never for the figure', () => {
  const { f, c, draws } = rig();
  const h = c.hold('doppler', { steady: true, draws: 'dom' });
  for (let i = 0; i < 6; i++) f.tick();
  assert.equal(draws(), 0); assert.equal(c.moving, 0, 'still a steady hold: it does not park the background slot');
  h.release();
});

test('releasing a DOM hold takes it out of the DOM set (the next hold under the same tag is a figure hold again)', () => {
  const { f, c, draws } = rig();
  c.hold('card-rail', DOM).release();
  const h = c.hold('card-rail'); f.tick(); h.release();
  assert.equal(draws(), 1);
});

test('frameFor can be for the page only', () => {
  const { f, c, draws, frames } = rig();
  c.frameFor('toast', 100, DOM);
  for (let i = 0; i < 4; i++) f.tick();
  assert.equal(frames() > 0, true); assert.equal(draws(), 0);
});

test('one stall rule: motionDt is the frame\'s gap, never more than MOTION_HITCH_MS, 16 on the first frame after the loop woke; the audit\'s speed scales the cap', () => {
  const f = fake(), c = createClock(f.env); const seen: number[] = [];
  c.on('tween', (fi) => { seen.push(fi.motionDt); });
  const h = c.hold('x');
  f.tick(16); f.tick(16); f.tick(300); f.tick(30);
  assert.deepEqual(seen, [16, 16, MOTION_HITCH_MS, 30]);
  assert.equal(MOTION_HITCH_MS, 50);
  c.setScale(10);
  f.tick(300);
  assert.equal(seen[4], c.hitchCap(MOTION_HITCH_MS), 'at 10x a 300 ms real frame counts the cap at that speed');
  h.release();
});

test('the R3F bridge draws only on a figure frame; the rail, dock and card zoom read the clock\'s stall rule, not their own', () => {
  const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.match(read('src/clock/r3f.tsx'), /clock\.figureFrame && !glLost\(\)\) advance/);
  for (const p of ['src/ui/cards/rail.ts', 'src/ui/cards/dock.ts', 'src/ui/cards/card-zoom.ts']) {
    const s = read(p);
    assert.match(s, /f\.motionDt/, `${p} counts a stalled frame by FrameInfo.motionDt`);
    assert.ok(!/Math\.min\(f\.dt/.test(s), `${p} has no stall clamp of its own`);
  }
});

// The rule that keeps "dom" honest: a file that asks for page-only frames must not touch the scene. If it moved the figure, its frames would not be drawn and the picture would go stale.
const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = `${dir}/${n}`; return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(n) ? [p] : []; });
test('no file that asks for page-only frames (DOM, draws: \'dom\') reaches the scene', () => {
  const root = new URL('../src/', import.meta.url).pathname.replace(/\/$/, '');
  const askers = walk(root).filter((p) => /\bDOM\b/.test(readFileSync(p, 'utf8')) && /clock\.(hold|invalidate|frameFor)\([^)]*(DOM|draws: 'dom')/.test(readFileSync(p, 'utf8')) && !p.endsWith('/clock/frame.ts'));
  assert.ok(askers.length >= 15, `the page-only askers are found (${askers.length})`);
  for (const p of askers) {
    const s = readFileSync(p, 'utf8');
    const bad = [...s.matchAll(/from '([^']+)'/g)].map((m) => m[1]!).filter((m) => /(^|\/)scene\/|scene\/api|sceneApi/.test(m));
    assert.deepEqual(bad, [], `${p.slice(root.length)} asks for page-only frames but imports the scene: ${bad.join(', ')}`);
    assert.ok(!/\b(cel|sceneApi)\./.test(s), `${p.slice(root.length)} asks for page-only frames but calls the scene`);
  }
});

test('a running instrument (a steady page-only hold at the display\'s rate) does not pull the figure up to the display\'s rate: the flow marks still go round at the ambient rate, and an ordinary change draws at once', () => {
  const { f, c, draws } = rig();
  c.setAmbientFps(30);
  c.on('camera', () => { c.invalidate('scene-ambient', { ambient: true }); }, 0);   // (the scene's flow marks, asked every frame it ran)
  const h = c.hold('doppler', { steady: true, draws: 'dom' });
  let frames = 0;
  for (let i = 0; i < 60; i++) { f.tick(1000 / 60); frames++; }   // (a second at 60 Hz)
  assert.equal(frames, 60);
  assert.ok(draws() >= 28 && draws() <= 32, `about 30 figure draws in the second, not 60 (${draws()})`);
  const before = draws();
  c.invalidate('engine-frame'); f.tick(1000 / 60);
  assert.equal(draws(), before + 1, 'an ordinary ask for the figure (an engine frame) is drawn in the frame it asked for');
  h.release();
});

test('the frame says whether the one before drew the figure, so the detail governor judges only what the figure cost', () => {
  const f = fake(), c = createClock(f.env); const seen: boolean[] = [];
  c.on('tags', (fi) => { seen.push(fi.prevFig); });
  const card = c.hold('card-rail', DOM);
  f.tick(); f.tick();
  card.release();
  const cam = c.hold('camera'); f.tick(); f.tick(); cam.release();
  assert.deepEqual(seen, [false, false, false, true]);
  const stage = readFileSync(new URL('../src/scene/Stage.tsx', import.meta.url), 'utf8');
  assert.match(stage, /!f\.prevFig\) return;/);
});

test('a sheet over the figure (the Chart on a phone, 2 Dec: "gets hot"): the 3D is drawn at most once per its cadence while the engine and the page keep the display\'s rate; a last ask is never lost; release gives the rate back', () => {
  const { f, c, draws, frames } = rig();
  const off = c.setFigureBehind('chart', 100);
  const h = c.hold('engine-run');
  for (let i = 0; i < 60; i++) f.tick();
  assert.equal(frames(), 60, 'the engine runs every frame');
  assert.ok(draws() >= 8 && draws() <= 11, `about ten figure draws in a second, not sixty (${draws()})`);
  h.release();
  const before = draws();
  c.invalidate('one-change'); for (let i = 0; i < 10; i++) f.tick();
  assert.equal(draws(), before + 1, 'the last ask is drawn once its turn comes');
  off();
  const h2 = c.hold('engine-run'); const d0 = draws();
  for (let i = 0; i < 10; i++) f.tick();
  assert.equal(draws() - d0, 10, 'uncovered, the figure draws every frame again');
  h2.release();
});
