// The zoom's sharp window over a pan (Mohammad, 4 Dec 2026: "as im panning zoomed into the lobule during 100% cirrhosis with the fibrosis bands ... i see the fibrosis flickering or like
// fading in and out intermittently then they stop doing that and settle"; "it happens when i pan to a new location while zoomed in in the lobule; only the perisinusoidal fibrosis bands
// kinda fade out and in again").
// ROOT CAUSE (strand-detail-layer.ts): once the camera rested after a pan, a new window was painted for the new view, and the old one was faded OUT to nothing before the new one faded IN.
// In between, every spot both windows cover fell back to the plate's own picture, painted at a third of the zoom's resolution: the thin perisinusoidal strokes (the tissue window, mapD)
// and the fine fibres (the strands' window, uStrD) went soft and came back, about half a second after every pan. Measured on the old code at a spot inside both windows: the window's share
// went 1.00 -> 0.00 -> 1.00 over 31 frames (496 ms) right after the new window landed.
// FIX: the new window crosses OVER the old one (uDet0 / uStrD0 / mapD0 hold the old one whole under it until the new one is whole), in the plate's tissue, its strands and every vessel that
// shows the strands behind it (cel3d.ts RET_BEHIND_GLSL). Every look, every half and every stain is this one path.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Texture, Vector4, Object3D, PerspectiveCamera } from 'three';
import { STAIN_KINDS, type StainKind } from '../src/scene/lobule/trichrome.ts';
import { LOOK_IDS, type LookId } from '../src/looks/looks.ts';
import { LOBULE_PLATE_FS } from '../src/scene/lobule/plate.ts';
import { RET_BEHIND_GLSL } from '../src/scene/micro3d/cel3d.ts';

interface Sent { m: { id: number }; w: { onmessage: (e: { data: unknown }) => void } }
const sent: Sent[] = [];
const g = globalThis as Record<string, unknown>;
g.OffscreenCanvas ??= class {}; g.createImageBitmap ??= () => null;
g.Worker = class { onmessage: ((e: { data: unknown }) => void) | null = null; onerror: unknown = null; postMessage(m: { id: number }) { sent.push({ m, w: this as unknown as Sent['w'] }); } terminate() {} };
const { StrandDetail } = await import('../src/scene/lobule/strand-detail-layer.ts');

type V4 = { x: number; y: number; z: number; w: number };
/** A window's picture as the worker hands it over (bytes, strand-detail-worker.ts DetailReply), small: nothing here reads its pixels. */
const px = (levels: boolean) => ({ width: 4, height: 4, data: new Uint8Array(64), levels: levels ? [{ w: 2, h: 2, data: new Uint8Array(16) }, { w: 1, h: 1, data: new Uint8Array(4) }] : null });
/** A window's share at a plate point (u, v from the top), as plate.ts reads it: its fade times its soft edge. */
function share(d: V4, on: number, pu: number, pv: number): number {
  const qx = (pu - d.x) / d.z, qy = (pv - d.y) / d.z, e = Math.min(qx, 1 - qx, qy, 1 - qy);
  const t = e <= 0 ? 0 : Math.min(1, e / 0.03);
  return on > 0.5 ? d.w * t * t * (3 - 2 * t) : 0;
}

function rig(half: 'look' | 'stain', stain: StainKind, look: LookId) {
  const blank = new Texture();
  const u = {
    uStrD: { value: blank }, uDet: { value: new Vector4() }, uDetHalf: { value: 0 }, mapD: { value: blank }, uDetT: { value: 0 },
    uStrD0: { value: blank }, uDet0: { value: new Vector4() }, mapD0: { value: blank }, uDetT0: { value: 0 },
  };
  const d = new StrandDetail(u, blank, () => undefined);
  const cam = new PerspectiveCamera(40, 1.4, 0.01, 100), plate = new Object3D();
  let x = 0, t = 1000, plateKey = 'p';
  const frame = (moving: boolean, calm = true): void => {
    t += 16; cam.position.set(x, 0, 0.35); cam.lookAt(x, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    d.step({ camera: cam, plate, side: 1, devW: 2510, moving, calm, shown: true, now: t, look, half, stain, plateKey, tissue: { s: {} as never, zones: false, stain: half === 'stain' ? stain : null }, ahead: null });
  };
  const land = (): boolean => { const a = sent.pop(); if (!a) return false; a.w.onmessage({ data: { id: a.m.id, pic: px(false), tpic: px(true) } }); return true; };
  /** What the shader lays at the point: the share of either window (the one on top over the one under), the plate's own picture the rest. */
  const at = (pu: number, pv = 0.5): number => { const a = share(u.uDet0.value, u.uDetT0.value, pu, pv), b = share(u.uDet.value, u.uDetT.value, pu, pv); return a + (1 - a) * b; };
  return { u, frame, land, at, pan: (dx: number) => { x += dx; }, key: (k: string) => { plateKey = k; } };
}

const settle = (r: ReturnType<typeof rig>): void => { for (let i = 0; i < 40; i++) r.frame(false); assert.ok(r.land(), 'a window was asked'); for (let i = 0; i < 40; i++) r.frame(false); };

test('after a pan the new window crosses over the old one: a spot both cover never goes soft, in every look, half and stain', () => {
  for (const look of LOOK_IDS) for (const half of ['look', 'stain'] as const) for (const stain of STAIN_KINDS) {
    sent.length = 0;
    const r = rig(half, stain, look), tag = `${look} ${half} ${stain}`;
    settle(r);
    assert.equal(r.at(0.5), 1, `${tag}: settled, the window shows whole`);
    // a pan of a third of the screen, over 300 ms; the spot watched is in the old view and the new one
    for (let i = 0; i < 19; i++) { r.pan(0.06 / 19); r.frame(true); }
    const spot = 0.53, fresh = 0.5 + 0.06 + 0.075;   // (fresh: near the new view's right edge, outside the old window)
    let lo = 1, landed = false, prevFresh = r.at(fresh);
    for (let i = 0; i < 80; i++) {
      r.frame(false);
      if (!landed && sent.length) landed = r.land();
      lo = Math.min(lo, r.at(spot));
      const f = r.at(fresh); assert.ok(f >= prevFresh - 1e-9, `${tag}: a newly covered spot sharpens once, never back (${prevFresh} -> ${f})`); prevFresh = f;
    }
    assert.ok(landed, `${tag}: the new view's window was painted`);
    assert.ok(lo >= 0.999, `${tag}: a spot both windows cover dipped to ${lo.toFixed(3)} (the old code: 0.00)`);
    assert.equal(r.at(fresh), 1, `${tag}: the new view is sharp at the end`);
    // the window under is let go once the new one is whole
    assert.equal(r.u.uDet0.value.w, 0, `${tag}: the old window is let go`);
    assert.equal(r.u.uDetT0.value, 0);
  }
});

test('a second pan while the first window is still crossing: still no dip, and one crossing at a time', () => {
  sent.length = 0;
  const r = rig('stain', 'reticulin', 'light');
  settle(r);
  let lo = 1;
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < 10; i++) { r.pan(0.02 / 10); r.frame(true); lo = Math.min(lo, r.at(0.5 + 0.02 * round + 0.01)); }
    // (rest just long enough for a window to be asked and land, then pan again while it crosses)
    for (let i = 0; i < 30; i++) { r.frame(false); if (sent.length) r.land(); lo = Math.min(lo, r.at(0.5 + 0.02 * round + 0.01)); if (r.u.uDet0.value.w > 0 && r.u.uDet.value.w > 0.3) break; }
  }
  for (let i = 0; i < 60; i++) { r.frame(false); if (sent.length) r.land(); lo = Math.min(lo, r.at(0.55)); }
  assert.ok(lo >= 0.999, `dipped to ${lo.toFixed(3)}`);
  assert.equal(r.u.uDet.value.w, 1);
  assert.equal(r.u.uDet0.value.w, 0);
});

test('a change of what the screen wears (a stain or look) still takes both windows away together, on the window\'s own fade', () => {
  sent.length = 0;
  const r = rig('stain', 'trichrome', 'dark');
  settle(r);
  for (let i = 0; i < 19; i++) { r.pan(0.06 / 19); r.frame(true); }
  for (let i = 0; i < 30; i++) { r.frame(false); if (sent.length) r.land(); if (r.u.uDet0.value.w > 0) break; }
  assert.ok(r.u.uDet0.value.w > 0, 'mid-crossing');
  for (let i = 0; i < 40; i++) r.frame(false, false);
  assert.equal(r.u.uDet.value.w, 0); assert.equal(r.u.uDet0.value.w, 0);
});

test('the shaders lay the window under before the window on top: the plate\'s tissue, its strands, and every vessel showing the strands behind it', () => {
  for (const [name, text, pairs] of [
    ['plate tissue', LOBULE_PLATE_FS, ['texture2D(mapD0, clamp(q0, 0.0, 1.0), bias)', 'texture2D(mapD, clamp(q, 0.0, 1.0), bias)']],
    ['plate strands', LOBULE_PLATE_FS, ['kl = mix(mix(mix(sn, st, uTri), sd0, kd0), sd, kd) * vis;', 'kl = mix(mix(mix(sn, st, uTri), sd0, kd0), sd, kd) * vis;']],
    ['vessel behind', RET_BEHIND_GLSL, ['vec4 kl = mix(mix(st, sd0, kd0), sd, kd) * vis;', 'vec4 kl = mix(mix(st, sd0, kd0), sd, kd) * vis;']],
  ] as const) {
    const a = text.indexOf(pairs[0]), b = text.indexOf(pairs[1]);
    assert.ok(a >= 0 && b >= a, `${name}: the window under is laid first, then the window on top`);
  }
  for (const u of ['uniform sampler2D uStrD0;', 'uniform vec4 uDet0;']) { assert.ok(LOBULE_PLATE_FS.includes(u), u); assert.ok(RET_BEHIND_GLSL.includes(u), u); }
  assert.ok(LOBULE_PLATE_FS.includes('uniform sampler2D mapD0;') && LOBULE_PLATE_FS.includes('uniform float uDetT0;'));
});

test('landed at once (the snapshot): the frames go on while the window is painted, and it is whole the frame after it lands', () => {
  sent.length = 0;
  const blank = new Texture();
  const u = {
    uStrD: { value: blank }, uDet: { value: new Vector4() }, uDetHalf: { value: 0 }, mapD: { value: blank }, uDetT: { value: 0 },
    uStrD0: { value: blank }, uDet0: { value: new Vector4() }, mapD0: { value: blank }, uDetT0: { value: 0 },
  };
  const d = new StrandDetail(u, blank, () => undefined);
  const cam = new PerspectiveCamera(40, 1.4, 0.01, 100), plate = new Object3D();
  cam.position.set(0, 0, 0.35); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  let t = 1000, more = false;
  const frame = (): void => {
    t += 16;
    more = d.step({ camera: cam, plate, side: 1, devW: 2510, moving: false, calm: true, shown: true, now: t, look: 'light', half: 'look', stain: 'hne', plateKey: 'p', tissue: null, ahead: null, atOnce: true });
  };
  // (rested: a window is asked of the worker; while it is painted the frames go on, so the settle sees it as the picture's data, not a loop asleep)
  for (let i = 0; i < 40 && !sent.length; i++) frame();
  assert.equal(sent.length, 1, 'a window was asked');
  frame();
  assert.ok(more, 'frames are wanted while the window is painted');
  const a = sent.pop()!; a.w.onmessage({ data: { id: a.m.id, pic: px(false), tpic: px(true) } });
  frame(); frame();
  assert.equal(u.uDet.value.w, 1, 'whole within two frames of landing, not faded in over its own time');
  frame();
  assert.equal(more, false, 'and then nothing more is wanted');
});

// His 12 Dec fd652199 run: Ascites 7 (the body, after Ascites 6's sinusoid and its patient change) waited 2 x 20 s on "the lobule fine fibres window is still being painted".
// ROOT CAUSE: the coming plate's window (`ahead`) was asked with no look at whether the lobule is drawn; painted for the body's camera, it was dropped as not the plate on screen and
// asked again, for ever, a 26 MB picture a time in the background. Off the lobule nothing is asked.
test('off the lobule, the coming plate\'s window is never asked, and no frame is wanted for it', () => {
  const blank = new Texture();
  const mk = () => ({
    uStrD: { value: blank }, uDet: { value: new Vector4() }, uDetHalf: { value: 0 }, mapD: { value: blank }, uDetT: { value: 0 },
    uStrD0: { value: blank }, uDet0: { value: new Vector4() }, mapD0: { value: blank }, uDetT0: { value: 0 },
  });
  const cam = new PerspectiveCamera(40, 1.4, 0.01, 100), plate = new Object3D();
  cam.position.set(0, 0, 0.35); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const ahead = { plateKey: 'q', half: 'look' as const, stain: 'hne' as const, tissue: null };
  const run = (shown: boolean): { asked: number; more: boolean } => {
    sent.length = 0;
    const d = new StrandDetail(mk(), blank, () => undefined);
    let t = 1000, more = false;
    for (let i = 0; i < 60; i++) {
      t += 16;
      more = d.step({ camera: cam, plate, side: 1, devW: 2510, moving: false, calm: false, shown, now: t, look: 'light', half: 'look', stain: 'hne', plateKey: 'p', tissue: null, ahead, atOnce: true });
    }
    return { asked: sent.length, more };
  };
  const on = run(true);
  assert.equal(on.asked, 1, 'on the lobule, a crossing plate\'s window is painted ahead (the case this does not change)');
  const off = run(false);
  assert.equal(off.asked, 0, 'off the lobule, nothing is asked of the worker');
  assert.equal(off.more, false, 'and the settle sees nothing being painted');
});
