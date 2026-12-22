// Every view rests (review 16 Dec, GPU-01): with nobody touching it, a paused figure asks the clock for no frame in any of the four views (Anatomy, the Circuit, the Lobule, the Sinusoid), and a playing one asks only
// for ambient frames, the Lobule's and the Sinusoid's at MICRO_AMBIENT_FPS. Before, the micro views never marked their traffic ambient and asked a full-rate frame for ever (142 to 176 million shaded fragments
// a second at rest against Anatomy's 42), and a paused Sinusoid asked a frame every tick although nothing in it moved.
// Real engine state, the real scene in node; the Lobule's workers are stood in for as the page has them (node has no Worker), and the page clock is moved a frame at a time as the Circuit's eases read it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setOrganData } from '../src/scene/organs/meshes.ts';
import { setArtData } from '../src/scene/organs/organ-art.ts';
import { CelScene } from '../src/scene/scene.ts';
import { fixedSource } from '../src/scene/model-source.ts';
import { MICRO_AMBIENT_FPS } from '../src/clock/frame.ts';
import { presetState } from './b4-presets.ts';
import * as H from '../src/scene/lobule/hepatocytes.ts';
import * as F from '../src/scene/lobule/ink-fill.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { lobuleShot } from '../src/scene/lobule/shots.ts';
import { circuitShot } from '../src/scene/circuit/shots.ts';

{
  const f = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
  setArtData(JSON.parse(readFileSync(new URL('../public/anatomy/organ-art.json', import.meta.url), 'utf8')));
}
// (the Lobule's cell plate and vessel colours come from workers on a page: the stand-ins answer a turn of the event loop later, as tests/first-open-walk.ts)
H.cellWorkers.make = () => {
  const w: import('../src/scene/lobule/hepatocytes.ts').CellWorkerLike = {
    onmessage: null, onerror: null, terminate() {},
    postMessage() {
      setImmediate(() => {
        const box: { data?: import('../src/scene/lobule/hepatocytes.ts').CellData } = {};
        const g = H.cellDataSteps(buildLobule(), box, true);
        while (!g.next().done) { /* (the worker's own thread) */ }
        w.onmessage?.({ data: { data: box.data } } as MessageEvent);
      });
    },
  };
  return w;
};
F.inkWorkers.make = () => {
  let parts: import('../src/scene/lobule/ink-fill.ts').InkPart[] = [], id = -1;
  const w: import('../src/scene/lobule/ink-fill.ts').InkWorkerLike = {
    onmessage: null, onerror: null, terminate() {},
    postMessage(m: unknown) {
      const a = structuredClone(m) as import('../src/scene/lobule/ink-fill.ts').InkAsk;
      if (a.type === 'parts') { parts = a.parts; id = a.id; return; }
      setImmediate(() => w.onmessage?.({ data: { id: a.id, seq: a.seq, cols: a.id === id ? F.fillAll(parts, a.lut) : null } } as MessageEvent));
    },
  };
  return w;
};
const turn = (): Promise<void> => new Promise((r) => setImmediate(r));

/** The systems that may keep a playing, untouched figure drawing, each ambient: the flow marks, the pool's ripple, the micro views' traffic. */
const AMBIENT_SYSTEMS = new Set(['flow', 'disease', 'micro']);
const VIEWS = ['body', 'circuit', 'lobule', 'sinusoid'] as const;

test('in every view an untouched figure rests: paused it asks for no frame, playing it asks only ambient ones', async () => {
  // (the page clock is the frame time itself: the Circuit's glide aims with the frame's `now` and reads the clock, so the two start together)
  const realNow = performance.now.bind(performance); let fake = 0;
  performance.now = () => fake;
  const p = await presetState('cirr-decomp');
  const src = fixedSource({ ...p.frame, running: true } as never, p.params, { P: p.healthyP, Q: p.frame.Q as never });
  const s = new CelScene({ source: src });
  try {
    await s.organsBuilt;
    s.resize(440, 894); s.setPhone(true);
    // (the camera goes to each view's own frame, as the page's showView sends it: left at the Anatomy's, the Lobule is dissolved under the wide field and rightly moves nothing, 94f10ac8)
    const room = { x: 0, y: 0, w: 440, h: 894 };
    const shotOf = (v: typeof VIEWS[number]) => (v === 'body' ? 'play' : v === 'circuit' ? circuitShot(s.circuit.upright) : v === 'sinusoid' ? s.sinusoidShotNow(true, room) : lobuleShot('lobule'));
    let now = 0;
    const frame = async (): Promise<boolean> => { now += 16; fake += 16; const m = s.update(now); await turn(); return m; };
    s.dataChanged();
    for (let i = 0; i < 120; i++) await frame();
    const t0 = Date.now();
    while (!s.microPrimedNow && Date.now() - t0 < 120_000) if (s.microStep() && !s.microPrimedNow) await new Promise((r) => setTimeout(r, 5));
    assert.ok(s.microPrimedNow, 'the Lobule and the Sinusoid are built');
    const rest = async (running: boolean) => {
      src.set({ ...p.frame, running } as never, p.params);
      s.dataChanged();
      const out: string[] = [];
      for (const view of VIEWS) {
        s.setView(view, now); s.goTo(shotOf(view), room, now);
        // (the camera's flight, the flow's pause or play ease, the view's own fades: until 60 frames in a row have moved nothing that is not ambient, at most 3000)
        for (let calm = 0, i = 0; calm < 60 && i < 3000; i++) { const m = await frame(); calm = !m || s.ambientOnly ? calm + 1 : 0; }
        let asked = 0, ambient = 0; const named = new Set<string>(); let pace = -1;
        for (let i = 0; i < 90; i++) {
          if (await frame()) { asked++; if (s.ambientOnly) { ambient++; pace = s.ambientFps; } for (const id of s.movingSystems) named.add(id); }
        }
        const micro = view === 'lobule' || view === 'sinusoid';
        if (!running) { if (asked) out.push(`${view} paused still asks ${asked} of 90 frames: ${[...named].join(', ')}`); continue; }
        if (!asked) out.push(`${view} playing asks for nothing: the marks and the blood stand still`);
        else if (ambient !== asked) out.push(`${view} playing asks ${asked - ambient} of ${asked} frames at the full rate: ${[...named].join(', ')} (${s.microWhy})`);
        if ([...named].some((id) => !AMBIENT_SYSTEMS.has(id))) out.push(`${view} playing: an unexpected mover ${[...named].join(', ')}`);
        if (micro && pace !== MICRO_AMBIENT_FPS) out.push(`${view} playing asks at ${pace} a second, not ${MICRO_AMBIENT_FPS}`);
        if (!micro && view !== 'body' && pace > 0) out.push(`${view} names a pace of its own (${pace})`);
      }
      return out;
    };
    assert.deepEqual(await rest(true), [], 'playing');
    assert.deepEqual(await rest(false), [], 'paused');
  } finally { s.dispose(); performance.now = realNow; }
});
