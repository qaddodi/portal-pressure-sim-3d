// The Sinusoid's frames build nothing they need not (iPhone ?perf at 6425ffe6, 10 Dec: "camera: scene micro sinusoid 3d update 20 ms").
// Two root causes, each pinned here and each failing on the code before it:
//  1. every pressure step moved the blood's colour, and the wall's 58 000 vertex colours were rewritten and sent for it (0.4 ms a step in node, 4.6 ms cold): the blood's colour
//     is now the wall shader's own uniform (cel3d.ts LUMEN), and only the lining's own colours repaint the wall.
//  2. what went stale while the sinusoid was away (its shapes' key, the stellate cell, the colours, the pores, the Kupffer cell) was all rebuilt in the first shown frame of a dive
//     (11.5 ms in node): while the dive's first part keeps the sinusoid wholly faded it is caught up in the background slot, a piece a step (Sinusoid3D.catchUpStep).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createShared } from '../src/scene/materials/cel.ts';
import { SinusoidView } from '../src/scene/sinusoid/view.ts';
import { Sinusoid3D } from '../src/scene/micro3d/sinusoid3d.ts';
import type { LobuleModel } from '../src/scene/lobule/model.ts';
import type { LensId } from '../src/scene/lenses/model.ts';

const lane = (a: number[], b: number[]): [number[], number[]] => [a, b];
const model = (P2: number): LobuleModel => ({
  zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 12, post: 18 }, oxy: [0.85, 0.78, 0.7], P1: 20, P2, P3: 6, P4: 4,
  flow: 1, portal: 1, art: 1, rev: { pre: false, sin: false, post: false },
  lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0, fibSin: 0.6, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0, septU: 0, act: 0,
  lanes: {
    origin: { pre: lane([0.5, 0.1, 0.2, 0.2], [0.5, 0.1, 0.2, 0.2]), sin: lane([0.4, 0.1, 0.2, 0.3], [0.4, 0.1, 0.2, 0.3]), post: lane([0.4, 0.1, 0.2, 0.3], [0.4, 0.1, 0.2, 0.3]) },
    pass: { pre: lane([0.8, 0, 0, 0.2], [0.8, 0, 0, 0.2]), sin: lane([0.8, 0, 0, 0.2], [0, 0.8, 0, 0.2]), post: lane([0, 0.8, 0, 0.2], [0, 0.8, 0, 0.2]) },
  },
} as LobuleModel);
const ink = (P2: number) => ({ lens: 'pressure' as LensId, look: 'light' as const, model: model(P2), ref: new Float32Array(200).fill(5), fibSin: 0.6 });

/* eslint-disable @typescript-eslint/no-explicit-any */
function primed(): { flat: any; s3: any; n: Record<string, number>; now: () => number } {
  const shared = createShared(), flat: any = new SinusoidView(shared, { look: 'light' }), s3: any = new Sinusoid3D(flat, shared);
  flat.group.add(s3.group);
  flat.setInk(ink(14));
  while (!s3.shapeReady) s3.prepareShapeStep();
  for (let up = 1; up <= 4; up++) s3.update(true, 1, true, up);   // (the idle priming, a piece a step: micro.ts)
  flat.setVisible(true);
  let t = 1000;
  flat.update(t); s3.update(true, 1);
  const n: Record<string, number> = { tail: 0, wall: 0, colour: 0, bores: 0, life: 0 };
  // (a tail built whole in a frame, or a step at a time by the catch-up: each counted once, as it begins)
  const ts = s3.tailSteps.bind(s3); s3.tailSteps = function* () { n.tail!++; yield* ts(); };
  for (const [m, k] of [['paintWall', 'wall'], ['colour', 'colour']] as const) {
    const f = s3[m].bind(s3); s3[m] = (...a: unknown[]) => { n[k]!++; return f(...a); };
  }
  const bores = s3.bores.geometry;
  // (the pores bored whole in a frame (stepPores) or a part a step by the catch-up: both run poreSteps)
  const sp = s3.poreSteps.bind(s3);
  s3.poreSteps = function* (p: number) { const a = bores.getAttribute('position'), v = a?.version; yield* sp(p); const b = bores.getAttribute('position'); if (b !== a || b?.version !== v) n.bores!++; };
  const sl = s3.stepLife.bind(s3); s3.stepLife = (force?: boolean) => { if (force) n.life!++; sl(force); };
  return { flat, s3, n, now: () => (t += 16) };
}
const zero = (n: Record<string, number>) => { for (const k of Object.keys(n)) n[k] = 0; };

test('a pressure step moves the blood\'s colour in the wall by its uniform: no wall colour is written or sent', () => {
  const { flat, s3, n, now } = primed();
  const col = s3.bead.geometry.getAttribute('color'), v0 = col.version, cut = s3.beadLine.geometry.getAttribute('color').version;
  for (const P2 of [16, 18, 21]) { flat.setInk(ink(P2)); flat.update(now()); s3.update(true, 1); }
  assert.ok(n.colour! >= 1, 'the blood\'s colour moved (the lumen\'s own tint follows it)');
  assert.equal(n.wall, 0, 'the wall is not repainted for it');
  assert.equal(col.version, v0, 'its colours are not sent again');
  assert.equal(s3.beadLine.geometry.getAttribute('color').version, cut);
  const lu = (flat.colours(false) as { cLumen: number[] }).cLumen, u = s3.lumenU.value;
  assert.ok(Math.abs(u.r - lu[0]!) < 1e-6 && Math.abs(u.g - lu[1]!) < 1e-6 && Math.abs(u.b - lu[2]!) < 1e-6, 'the shader\'s blood is the palette\'s');
  // (a new look still repaints it: the lining's own colours are the vertices')
  flat.applyLook('dark'); flat.update(now()); s3.update(true, 1);
  assert.equal(n.wall, 1, 'a new look repaints the wall once');
});

test('the wall\'s colours in the shader are the old vertex colours to a float\'s last bits', () => {
  const { flat, s3 } = primed();
  const P = flat.colours(false) as Record<string, number[]>;
  const col = s3.bead.geometry.getAttribute('color').array as Float32Array, lum = s3.bead.geometry.getAttribute('lum').array as Float32Array, w = s3.shellW;
  const f = Math.fround;
  let worst = 0;
  for (let i = 0; i < w.cell.length; i++) for (let k = 0; k < 3; k++) {
    const e = P.cEndo![k]!, es = P.cEndoS![k]!, m = e + (es - e) * w.cell[i], lu = P.cLumen![k]!;
    const before = f(m + (lu - m) * w.lum[i]);   // (what paintWall wrote before)
    const now = f(col[i * 3 + k]! + f(f(f(lu) - col[i * 3 + k]!) * lum[i]!));   // (the shader's sum, in single floats)
    worst = Math.max(worst, Math.abs(now - before));
  }
  assert.ok(w.cell.length > 20_000, 'the whole wall');
  assert.ok(worst < 1e-6, `the same colour (worst ${worst})`);
});

test('a dive into the sinusoid after the patient moved builds nothing in its shown frames: the slot caught it up while it was faded', () => {
  const { flat, s3, n, now } = primed();
  // (away: the Lobule is the view, and the patient moves on: a narrower lumen, an activated stellate cell, closing pores, a new pressure)
  flat.setVisible(false); flat.update(now());
  const c = flat.state;
  flat.snapTargets({ ...c, lum: c.lum * 0.8, act: Math.min(1, c.act + 0.4), por: c.por * 0.5, col: Math.min(1, c.col + 0.3) });
  flat.setInk(ink(19));
  zero(n);
  // the dive: its first part keeps the sinusoid wholly faded
  flat.setVisible(true); flat.setDive(0.1);
  for (let i = 0; i < 3; i++) { flat.update(now()); s3.update(true, 1); }
  assert.equal(s3.fade.value, 0, 'faded through the dive\'s first part');
  assert.deepEqual(n, { tail: 0, wall: 0, colour: 0, bores: 0, life: 0 }, 'nothing is built in a frame that cannot be seen');
  // the background slot's steps (micro.ts's tag), a piece each
  let steps = 0;
  while (s3.catchUpStep?.() === false) steps++;
  assert.ok(steps >= 4, `caught up a piece a step (${steps})`);
  assert.ok(n.tail! >= 1 && n.colour! >= 1 && n.bores! >= 1 && n.life! >= 1, `the slot built what had gone stale ${JSON.stringify(n)}`);
  zero(n);
  // the sinusoid comes in, and lands
  for (const d of [0.5, 0.8, null]) { flat.setDive(d); flat.update(now()); s3.update(true, 1); assert.ok(s3.group.visible); }
  assert.ok(s3.fade.value > 0);
  assert.deepEqual(n, { tail: 0, wall: 0, colour: 0, bores: 0, life: 0 }, 'its shown frames build nothing that was caught up');
});

test('a dive the slot has not caught up yet still shows the patient as he is (the frame builds the rest, as before)', () => {
  const { flat, s3, n, now } = primed();
  flat.setVisible(false); flat.update(now());
  const c = flat.state;
  flat.snapTargets({ ...c, lum: c.lum * 0.8, act: Math.min(1, c.act + 0.4) });
  zero(n);
  flat.setVisible(true); flat.setDive(0.1); flat.update(now()); s3.update(true, 1);
  assert.equal(n.tail, 0);
  flat.setDive(0.6); flat.update(now()); s3.update(true, 1);
  assert.ok(s3.fade.value > 0);
  assert.equal(n.tail, 1, 'seen: built now');
  assert.equal(s3.tailKey, String(Math.round(flat.state.act * 64)));
});
