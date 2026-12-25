// Labels keep clear of the settled Doppler probe (owner, 23 Nov 2026: "labels should be clear of it if possible"): its footprint (body, line of sight, gate) is a blocker for the label solver and the figure's cards,
// stable under the view's small drift so it does not ask the solver again each frame, and gone as soon as the probe leaves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { createShared } from '../src/scene/materials/cel.ts';
import { DopplerProbe } from '../src/scene/devices/probes/doppler-probe.ts';
import { probeClaims } from '../src/scene/labels/probe-claims.ts';
import { circleBox } from '../src/scene/labels/scope-claims.ts';
import { solve } from '../src/scene/labels/solver.ts';
import { dueRooms, DUE_MAX_MS } from '../src/scene/labels/due-rooms.ts';
import { cardsFigure, DEVICES } from './helpers-figure-cards.ts';
import { loadDecks } from './helpers-slide-labels.ts';
import type { Box, ScreenEnv } from '../src/scene/devices/probes/screen.ts';

const st = { s: 560, cx: 380, cy: 760, dx: 0, dy: 0 };
const env: ScreenEnv = {
  project: (p: Vector3, out) => { out.x = st.cx + st.dx + p.x * st.s; out.y = st.cy + st.dy - p.y * st.s; return out; },
  size: () => ({ w: 1180, h: 820 }), cards: () => [{ x0: 760, y0: 80, x1: 1170, y1: 760 }], avoid: () => [], moving: () => false, presenting: () => true,
};
function stand(d: DopplerProbe, on = true, ms = 2500, from = 0): number {
  let now = from;
  for (let t = 0; t < ms; t += 16) { now += 16; d.update(16, on, 'PV_TRUNK', null, env, now); }
  return now;
}
const foot = (d: DopplerProbe): Box[] => { const o: Box[] = []; d.footprint(o); return o; };
const hit = (a: Box, b: Box): boolean => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

test('a settled probe claims its body, its line of sight and its gate; none before it stands, none after it leaves', () => {
  const d = new DopplerProbe(createShared());
  assert.equal(foot(d).length, 0);
  let now = stand(d);
  const f = foot(d), body = d.bodyBox, g = d.gateAtScreen;
  assert.ok(f.length >= 3, `boxes: ${f.length}`);
  assert.ok(f.some((b) => hit(b, body)), 'the body is claimed');
  assert.ok(f.some((b) => g.x >= b.x0 && g.x <= b.x1 && g.y >= b.y0 && g.y <= b.y1), 'the gate is claimed');
  stand(d, false, 2500, now);
  assert.equal(foot(d).length, 0, 'gone once it has left');
  d.dispose();
});

test('the claim does not change under the view\'s small drift (it would ask the solver again every frame)', () => {
  const d = new DopplerProbe(createShared());
  let now = stand(d);
  probeClaims.set(foot(d));
  let last = probeClaims.boxes, changes = 0;
  const N = 120;
  for (let t = 0; t < N; t++) {
    st.dx = 1.2 * Math.sin(t / 9); st.dy = 1 * Math.cos(t / 7) - 1;
    now += 16; d.update(16, true, 'PV_TRUNK', null, env, now);
    probeClaims.set(foot(d));
    if (probeClaims.boxes !== last) { changes++; last = probeClaims.boxes; }
  }
  st.dx = 0; st.dy = 0;
  assert.ok(changes <= 4, `the claim changed ${changes} times in ${N} frames of a 1 px drift`);
  d.dispose();
});

test('a name whose best spot is under the probe is placed clear of it; without the claim it stands there', () => {
  const d = new DopplerProbe(createShared());
  stand(d);
  const f = foot(d), b = d.bodyBox;
  // a dot just right of the probe's line of sight, whose preferred side (west) is the probe itself
  const it = { id: 'X', ax: b.x1 + 82, ay: (b.y0 + b.y1) / 2, au: 0.5, forms: [{ text: 'Portal vein', w: 90, h: 20 }], pri: 1, must: true, dirs: ['W'] as never, vw: 3 };
  assert.ok(!f.some((c) => it.ax >= c.x0 && it.ax <= c.x1 && it.ay >= c.y0 && it.ay <= c.y1), 'the dot itself is clear of the claim');
  const view = { x0: 0, y0: 0, x1: 1180, y1: 820 };
  const boxOf = (p: { dx: number; dy: number; w: number; h: number }): Box => ({ x0: it.ax + p.dx, y0: it.ay + p.dy, x1: it.ax + p.dx + p.w, y1: it.ay + p.dy + p.h });
  const free = solve({ items: [it], view, blockers: [] }).placed[0]!, claimed = solve({ items: [it], view, blockers: f }).placed[0];
  assert.ok(f.some((c) => hit(boxOf(free), c)), 'without the claim the name stands over the probe');
  assert.ok(claimed, 'with it, it still has a place');
  assert.ok(!f.some((c) => hit(boxOf(claimed!), c)), 'with the claim it stands clear of every box of the probe');
  d.dispose();
});

test('the label layer and the figure\'s cards both read the claim, and only the solve does (a label already there is eased away, not faded out whole)', () => {
  const layer = readFileSync(new URL('../src/scene/labels/LabelLayer.tsx', import.meta.url), 'utf8');
  assert.match(layer, /claims: \(\) => \[\.\.\.probeClaims\.boxes, \.\.\.scopeClaims\.boxes\]/, 'the scope ring is a room for the varices name too');
  assert.match(layer, /scopeClaims\.boxes, probeClaims\.boxes/, 'the figure\'s cards keep clear of it too');
  const ctl = readFileSync(new URL('../src/scene/labels/controller.ts', import.meta.url), 'utf8');
  assert.match(ctl, /claims = d\.claims\?\.\(\) \?\? \[\], blockers = \[\.\.\.d\.blockers\(\), \.\.\.claims\]/);
  assert.match(ctl, /const roomBlk = \[\.\.\.d\.blockers\(\)\]/, 'the fade-out-under-a-card rule does not use the probe\'s claim');
  const lay = readFileSync(new URL('../src/scene/devices/probes/layer.ts', import.meta.url), 'utf8');
  assert.match(lay, /probeClaims\.set\(this\.claim\)/);
});

// TIPS Doppler 8 on the iPhone (capture 94f3447 item 8): the probe samples the left portal vein, so that vessel's dot stands in the gate's claim. As a plain wall the claim left the dot no
// leader out and no
// box beside it, and the name the slide asks for was dropped. As a room (solver `encircled`, the controller's solve) the name stands clear of every box of the probe and its leader reaches
// in to its dot.
test('the vessel the probe samples keeps its name: its dot in the gate reaches out of the claim, its words stand clear of it', () => {
  const d = new DopplerProbe(createShared());
  stand(d);
  const f = foot(d), g = d.gateAtScreen;
  const it = { id: 'LPV', ax: g.x, ay: g.y, au: 0.5, forms: [{ text: 'Left portal vein 25.1', w: 150, h: 20 }, { text: 'LPV 25.1', w: 70, h: 20 }], pri: 1, must: true, dirs: ['N'] as never, vw: 3 };
  assert.ok(f.some((c) => it.ax >= c.x0 && it.ax <= c.x1 && it.ay >= c.y0 && it.ay <= c.y1), 'the dot stands in the claim');
  const view = { x0: 0, y0: 0, x1: 1180, y1: 820 };
  const walls = solve({ items: [it], view, blockers: f }), room = solve({ items: [it], view, blockers: [], encircled: f });
  assert.equal(walls.placed.length, 0, 'as a wall the claim drops the name (the old cause)');
  const p = room.placed[0];
  assert.ok(p, 'as a room the name has a place');
  const box: Box = { x0: it.ax + p!.dx, y0: it.ay + p!.dy, x1: it.ax + p!.dx + p!.w, y1: it.ay + p!.dy + p!.h };
  assert.ok(!f.some((c) => hit(box, c)), 'its words stand clear of every box of the probe');
  d.dispose();
});

// Variceal bleed 15 and 16 on the Mac (capture 94f3447 item 11): the scope's ring stands on the varices, so their dot is inside its claim. As a wall it dropped the varices' name, the slide's
// subject; as a room (LabelLayer `claims`) the name stands outside the ring, and outside the open lens, with its leader reaching in to the dot.
test('the varices under the scope ring keep their name: outside the ring and the open lens, never dropped', () => {
  const ring = circleBox(600, 500, 26, 5), lens = circleBox(600, 330, 110, 9), caption = { x0: 520, y0: 446, x1: 680, y1: 470 };
  const it = { id: 'VAR', ax: 600, ay: 500, au: 0.5, forms: [{ text: 'Varices 18.2', w: 104, h: 22 }], pri: 1, must: true, dirs: ['N'] as never, vw: 3 };
  const view = { x0: 0, y0: 0, x1: 1440, y1: 900 };
  for (const room of [[ring], [ring, lens, caption]]) {
    assert.equal(solve({ items: [it], view, blockers: room }).placed.length, 0, 'as a wall the ring drops the name (the old cause)');
    const p = solve({ items: [it], view, blockers: [], encircled: room }).placed[0];
    assert.ok(p, 'as a room the name has a place');
    const box: Box = { x0: it.ax + p!.dx, y0: it.ay + p!.dy, x1: it.ax + p!.dx + p!.w, y1: it.ay + p!.dy + p!.h };
    assert.ok(!room.some((c) => hit(box, c)), 'its words stand clear of the ring and the lens');
  }
});

// Motion review fault 7 (owner, 25 Dec): the names were placed while the probe was still choosing its place, then again round it, so 39 of 502 changed sides a moment after they landed.
test('the probe says it is due until its place is chosen, and from that frame claims the room it will stand in, not the one it swings through', () => {
  const d = new DopplerProbe(createShared());
  assert.equal(d.due, false, 'not asked for');
  let now = 0, first: Box[] | null = null, waited = 0;
  for (let t = 0; t < 2500; t += 16) {
    now += 16; d.update(16, true, 'PV_TRUNK', null, env, now);
    const f = foot(d);
    assert.equal(d.due, f.length === 0, 'due exactly while it claims nothing');
    if (!f.length) { waited++; continue; }
    first ??= f;
    assert.deepEqual(f, first, 'the claim is the same from the first frame of its swing to its rest');
  }
  assert.ok(waited > 3 && first, 'it waited for the view to stand, then chose');
  stand(d, false, 2500, now);
  assert.equal(d.due, false);
  d.dispose();
});

test('no name and no callout lands while a device is due; they land once it has its place, and a device that never finds one keeps them waiting only so long', async () => {
  dueRooms.set('scope', true, 1000);
  dueRooms.set('scope', true, 1900);
  assert.equal(dueRooms.waits(1000 + DUE_MAX_MS - 1), true); assert.equal(dueRooms.waits(1000 + DUE_MAX_MS), false, 'counted from when it was first due');
  dueRooms.set('scope', false, 2000);
  assert.equal(dueRooms.waits(2000), false);
  let due = true, seen = 0;
  for (const [deck, stops] of await loadDecks()) for (let i = 0; i < stops.length && seen < 4; i++) {
    due = true;
    const f = cardsFigure(deck, stops, i, DEVICES[0]!, undefined, { roomsDue: () => due });
    if (!f?.ids.length) continue;
    assert.equal(f.ctl.out.length, 0, `${deck} ${i}: no name yet`);
    assert.ok(f.ids.every((id) => !f.fc.shownOf(id)?.a), 'and no callout');
    due = false; f.frames(60);
    assert.ok(f.ctl.out.length > 0, `${deck} ${i}: the names are in`);
    seen++;
  }
  assert.equal(seen, 4);
});
