// The figure is redrawn only when it changes (review 2 Dec, F-45 / MOT-03): a frame asked only by a card, a menu, a sheet or a chart leaves the canvas's last picture up, and one stall rule (motionDt) counts a stalled frame the same everywhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createClock, DOM, MOTION_HITCH_MS, type Env } from '../src/clock/frame.ts';
import { Ease } from '../src/clock/ease.ts';
import { lintFiles } from '../scripts/lint-rules.mjs';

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

test('an earlier DOM request never postpones a camera change to the next frame', () => {
  const { f, c, draws } = rig();
  c.on('tween', () => c.invalidate('chart', DOM));
  c.on('camera', () => c.invalidate('scene'));
  c.invalidate('menu', DOM);
  f.tick();
  assert.equal(draws(), 1);
});

test('a figure request after rendering counts only on the next frame', () => {
  for (const ask of ['invalidate', 'hold']) {
    const { f, c, draws } = rig();
    const off = c.on('tags', () => {
      if (ask === 'hold') c.hold('scene');
      else c.invalidate('scene');
    });
    c.invalidate('menu', DOM);
    f.tick(); off();
    assert.equal(c.stats().figureDraws, 0, ask);
    f.tick();
    assert.equal(c.stats().figureDraws, draws());
    assert.equal(draws(), 1, ask);
  }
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
/** Modules under src/scene that move nothing: a table of names with no imports (the procedures' button labels). */
const PURE_SCENE = ['scene/procedures/kit/procedure-names.js'];
/**
 * The four word layers over the figure (10 Dec audit 2.2.1): they READ the scene every frame (project a point, ask whether the camera moves) and write only page elements, so their
 * frames are page-only. Their one write into the 3D (the sinusoid's end arrows) asks the figure for its own frame, pinned below. A new file joins only with the same proof.
 */
const SCENE_READERS = ['/scene/labels/LabelLayer.tsx', '/scene/labels/caption-layer.ts', '/scene/circuit/CircuitCaptions.tsx', '/scene/lobule/LobuleCaptions.tsx', '/scene/sinusoid/SinusoidCaptions.tsx'];
const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = `${dir}/${n}`; return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(n) ? [p] : []; });
test('no file that asks for page-only frames (DOM, draws: \'dom\') reaches the scene', () => {
  const root = new URL('../src/', import.meta.url).pathname.replace(/\/$/, '');
  const askers = walk(root).filter((p) => /\bDOM\b/.test(readFileSync(p, 'utf8')) && /clock\.(hold|invalidate|frameFor)\([^)]*(DOM|draws: 'dom')/.test(readFileSync(p, 'utf8')) && !p.endsWith('/clock/frame.ts') && !SCENE_READERS.some((r) => p.endsWith(r)));
  assert.ok(askers.length >= 15, `the page-only askers are found (${askers.length})`);
  for (const p of askers) {
    const s = readFileSync(p, 'utf8');
    const bad = [...s.matchAll(/from '([^']+)'/g)].map((m) => m[1]!).filter((m) => /(^|\/)scene\/|scene\/api|sceneApi/.test(m) && !PURE_SCENE.some((x) => m.endsWith(x)));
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

test('the frame says whether the one before drew the figure, so a judge of frame cost reads only what the figure cost', () => {
  const f = fake(), c = createClock(f.env); const seen: boolean[] = [];
  c.on('tags', (fi) => { seen.push(fi.prevFig); });
  const card = c.hold('card-rail', DOM);
  f.tick(); f.tick();
  card.release();
  const cam = c.hold('camera'); f.tick(); f.tick(); cam.release();
  assert.deepEqual(seen, [false, false, false, true]);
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

// 3 Dec (iPhone ?perf in free play with the Chart up: "2422 drew the 3D figure and 0 were asked only by cards", gaps of 90 to 136 ms waiting on the GPU or compositor):
// the scene says "I moved" from INSIDE the frame (Stage.tsx's camera system: clock.invalidate('scene') while the model plays the disease), and an ask for the figure made in a frame made that frame a
// figure frame, after the sheet's cadence had said no. So whenever the scene moved, the figure under the sheet drew at the display's rate and the sheet's blur re-blurred it every frame.
// The rule, for every ask made inside a frame (an invalidate or a hold, ordinary or ambient): under a sheet's cadence it is carried to the frame whose turn it is, never drawn early.
test('under a sheet, an ask for the figure made inside a frame (the scene\'s own "I moved") waits for the sheet\'s cadence too; the last one is still drawn', () => {
  for (const ask of ['invalidate', 'hold'] as const) {
    const { f, c, draws, frames } = rig();
    const st: { held: { release(): void } | null } = { held: null };
    // (the scene's camera system: every frame it moved, it asks for the next, from inside the frame)
    let moving = true;
    c.on('camera', () => {
      if (!moving) return;
      if (ask === 'invalidate') c.invalidate('scene');
      else { st.held?.release(); st.held = c.hold('scene-step'); }
    });
    const off = c.setFigureBehind('chart', 100);
    c.invalidate('engine-frame');
    for (let i = 0; i < 60; i++) f.tick();
    assert.equal(frames(), 60, `${ask}: the page keeps the display's rate`);
    assert.ok(draws() >= 8 && draws() <= 11, `${ask}: about ten figure draws in a second under the sheet, not sixty (${draws()})`);
    assert.equal(c.stats().figureDraws + c.stats().domFrames, 60);
    // the scene comes to rest: its last ask is drawn once its turn comes
    moving = false; st.held?.release();
    const before = draws();
    for (let i = 0; i < 12; i++) f.tick();
    assert.equal(draws(), before + 1, `${ask}: the scene's last step is drawn once`);
    off();
    // uncovered, an ask made inside a frame draws that very frame again (a figure frame's own last step, the 2 Dec rule)
    moving = true;
    c.invalidate('engine-frame'); const d0 = draws();
    for (let i = 0; i < 10; i++) f.tick();
    assert.equal(draws() - d0, 10, `${ask}: uncovered, every frame draws`);
    moving = false; st.held?.release();
  }
});

test('a sheet paces new figure requests on DOM frames, including the first promoted draw', () => {
  for (const ask of ['hold', 'invalidate']) {
    const { f, c, draws } = rig();
    c.setFigureBehind('chart', 200);
    const chart = c.hold('chart', DOM);
    const off = c.on('camera', () => {
      if (ask === 'hold') c.hold('scene').release();
      else c.invalidate('scene');
    });
    f.tick();
    assert.equal(draws(), 1, ask);
    f.tick(); off(); chart.release();
    assert.equal(draws(), 1, ask);
    f.tick(184);
    assert.equal(draws(), 2, ask);
    assert.equal(c.awake, false);
  }
});

test('a gap the clock chose itself (24 ambient frames a second) is not counted as a wait on the GPU or compositor; a longer one still is', () => {
  const { f, c } = rig();
  let on = true;
  c.on('camera', () => { if (on) c.invalidate('flow-marks', { ambient: true }); });
  c.setAmbientFps(24);
  c.invalidate('flow-marks', { ambient: true });
  for (let i = 0; i < 120; i++) f.tick(14);
  const s = c.stats();
  assert.ok(s.figureDraws >= 30, `ambient frames ran (${s.figureDraws})`);
  assert.equal(s.boundGpu, 0, `ambient pacing is the clock's own choice (${s.boundGpu} counted as GPU)`);
  // a display tick that comes 90 ms late after short work is still a wait
  f.tick(90); f.tick(90);
  assert.ok(c.stats().boundGpu >= 1, 'a late tick past the cadence still counts');
  on = false; for (let i = 0; i < 10; i++) f.tick();
});

// The inverse (12-prong review P10-02, 3 Dec): page-only motion asks for page frames only. An Ease made for the page glides without drawing the 3D; and no file under src/ui that does not reach
// the scene
// asks for the figure (lint rule page-ask-without-dom: the scope view during a bleed, the Tests swap, the HVPG tool, the readouts' rolls, the case playhead and the chart's glides each redrew the 3D).
test('an Ease for the page (a playhead, a chart glide) glides and lands without drawing the figure; one left at the default draws it', () => {
  const { f, c, draws, frames } = rig();
  const v = new Ease(0, 'case-playhead', undefined, c, DOM);
  v.to(1, { ms: 100 });
  for (let i = 0; i < 10; i++) f.tick();
  assert.equal(v.value, 1); assert.equal(v.moving, false);
  assert.ok(frames() >= 6, `it ran (${frames()} frames)`); assert.equal(draws(), 0, 'no figure frame');
  v.to(2, { ms: 0 }); f.tick();
  assert.equal(draws(), 0, 'a jump asks for the page too');
  const w = new Ease(0, 'camera-ease', undefined, c); w.to(1, { ms: 50 });
  for (let i = 0; i < 6; i++) f.tick();
  assert.ok(draws() >= 3, 'the default is the figure');
});
test('no page-only file under src/ui asks for figure frames (lint rule page-ask-without-dom finds none in the tree)', () => {
  const root = new URL('../src/ui/', import.meta.url).pathname.replace(/\/$/, '');
  const files = walk(root).map((p) => ({ path: `src/ui${p.slice(root.length)}`, text: readFileSync(p, 'utf8') }));
  const hits = (lintFiles(files) as { rule: string; path: string; line: number }[]).filter((h) => h.rule === 'page-ask-without-dom');
  assert.deepEqual(hits.map((h) => `${h.path}:${h.line}`), []);
});

test('the four word layers hold the clock for page-only frames: a caption easing in does not redraw the 3D (10 Dec audit 2.2.1)', () => {
  for (const p of SCENE_READERS) {
    const s = readFileSync(new URL(`../src${p}`, import.meta.url), 'utf8');
    const holds = [...s.matchAll(/clock\.hold\(([^)]*)\)/g)].map((m) => m[1]!);
    // (a caption layer holds through the shared core, caption-layer.ts)
    assert.ok(holds.length >= 1 || /useCaptionLayer\(/.test(s), `${p} holds the clock`);
    for (const h of holds) assert.ok(/,\s*DOM$/.test(h), `${p}: hold(${h}) is page-only`);
    // what such a layer may change in the 3D: only the sinusoid's end arrows, and that change asks the figure for its frame
    const writes = [...s.matchAll(/\bcel\.[\w.]+\.set[A-Z]\w*\(/g)].map((m) => m[0]);
    assert.deepEqual(writes, p.endsWith('SinusoidCaptions.tsx') ? ['cel.sinus.setEndShown('] : [], `${p} writes into the scene only where pinned`);
  }
  const sin = readFileSync(new URL('../src/scene/sinusoid/SinusoidCaptions.tsx', import.meta.url), 'utf8');
  assert.ok(sin.includes("if (cel.sinus.setEndShown(") && sin.includes("clock.invalidate('sinusoid-ends')"), 'the end arrows ask the figure for a frame when they change');
});
