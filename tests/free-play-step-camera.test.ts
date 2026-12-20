// Free play's procedures frame each step's own subject, clear of every panel (Mohammad, 4 Dec: "the camera panning/zooming on figure in BRTO BATO and TIPS in free play is NOT correct").
// Root cause: the Tests' Watch row (and the PPG by IR) read every step's shot name off the HVPG catheter's table, so a BRTO in the gastrorenal shunt and a BATO in the splenic vein were framed on the
// right hepatic vein's wedge close-up,
// and the shot was fitted to the figure's full-size room panned into the gap over the sheet, so on a phone the lower part of the frame stood under the Tests sheet.
// They now take the talk's step camera (ui/deck/step-camera.ts: tipShot, the step's stretch of its own route) in the part of the screen every panel leaves (surface/room.ts clearFigureRoom).
// Swept: every step of every Watch row procedure and of the PPG by IR, the tip sampled across the whole step, on iPhone 18 Pro and Pro Max upright and sideways, iPad upright and sideways and a Mac,
// with the Tests card shut and open (a phone's sheet at its Half and at the tallest Half its panes may grow it to).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { route3d } from '../src/scene/procedures/route3d.ts';
import { procFrame, specOf, PROC_KINDS } from '../src/scene/procedures/kit/proc-anim.js';
import { stepFrame } from '../src/ui/deck/step-camera.ts';
import { FOV, viewOffsetOf, type Shot } from '../src/scene/camera/shots.ts';
import { effectiveDistance, type Room } from '../src/scene/camera/room.ts';
import { freeRoom } from '../src/ui/shell/room.ts';
import { testsPlace } from '../src/ui/tests/place.ts';
import { FULL_CLEAR } from '../src/ui/surface/sheet-stops.ts';
import { clearFigureRoom, figureRoom, panelFree, type PanelBox } from '../src/ui/surface/room.ts';
import { deviceClass, type Viewport } from '../src/ui/layout/device.ts';
import { BEHIND_RADII, AHEAD_RADII } from '../src/ui/deck/cath-shot.ts';
import { UNITS_PER_SCENE } from '../src/scene/figure-frame.ts';

const S = (top: number, right: number, bottom: number, left: number) => ({ top, right, bottom, left });
export const SCREENS: { name: string; vp: Viewport }[] = [
  { name: 'iPhone 18 Pro upright', vp: { w: 402, h: 874, safe: S(62, 0, 34, 0) } },
  { name: 'iPhone 18 Pro Max upright', vp: { w: 440, h: 956, safe: S(62, 0, 34, 0) } },
  { name: 'iPhone 18 Pro sideways', vp: { w: 874, h: 402, safe: S(0, 62, 21, 62) } },
  { name: 'iPhone 18 Pro Max sideways', vp: { w: 956, h: 440, safe: S(0, 62, 21, 62) } },
  { name: 'iPad upright', vp: { w: 820, h: 1180, safe: S(24, 0, 20, 0) } },
  { name: 'iPad sideways', vp: { w: 1180, h: 820, safe: S(24, 0, 20, 0) } },
  { name: 'Mac', vp: { w: 1440, h: 900, safe: S(0, 0, 0, 0) } },
];
/** The panel states the Watch row can be pressed in, and the run then watched in: the Tests card shut, and up at its stops. */
export function panelStates(vp: Viewport): { name: string; boxes: PanelBox[] }[] {
  const d = deviceClass(vp.w, vp.h), out: { name: string; boxes: PanelBox[] }[] = [{ name: 'Tests shut', boxes: [] }];
  const p = testsPlace(vp, d, { sheetSize: 0 });
  if (p.kind === 'side') { out.push({ name: 'Tests open', boxes: [{ rect: p.rect, side: 'right' }] }); return out; }
  out.push({ name: 'Tests at Half', boxes: [{ rect: p.rect, side: 'foot' }] });
  const tall = Math.max(p.rect.h, p.stops![1] - FULL_CLEAR), y = p.rect.y + p.rect.h - tall;
  if (tall > p.rect.h) out.push({ name: 'Tests at its tallest Half', boxes: [{ rect: { ...p.rect, y, h: tall }, side: 'foot' }] });
  return out;
}

const TAN = Math.tan((FOV * Math.PI) / 360);
/** Where scene point p lands on screen (px) with `shot` fitted into `room` as the rig fits it: the aim at the room's middle, at the distance the room needs. */
function onScreen(shot: Shot, room: Room, vp: Viewport, p: readonly number[]): { x: number; y: number } {
  const d = effectiveDistance(shot, room, vp.h, vp.w), perPx = vp.h / (2 * TAN) / d, [ox, oy] = viewOffsetOf(p, shot);
  return { x: room.x + room.w / 2 + ox * perPx, y: room.y + room.h / 2 - oy * perPx };
}
const inside = (q: { x: number; y: number }, r: Room, m = 0) => q.x >= r.x + m - 0.5 && q.x <= r.x + r.w - m + 0.5 && q.y >= r.y + m - 0.5 && q.y <= r.y + r.h - m + 0.5;

/** The subject a step must keep in view, from the step's own geometry (never the shot's): the tip wherever it is across the step, the balloon behind it, the vein just ahead,
 *  and where the step works on its legs (the sclerosant's fill, the closed shunt and varices; the TIPS's tract and the veins it joins) all of them. */
export function subjectOf(kind: string, step: number): { shot: string; samples: { tip: Vector3; pts: Vector3[] }[] } {
  const sp = specOf(kind) as { route?: string; stops: number[]; steps: unknown[][]; T: { back: number } }, route = sp.route ?? kind, r3 = route3d(route)!, r = r3.route;
  const shot = String(sp.steps[step]![4]);
  const t0 = step === 0 ? 0 : sp.stops[step - 1]!, t1 = Math.min(sp.stops[step]!, sp.T.back);
  const samples: { tip: Vector3; pts: Vector3[] }[] = [];
  for (let k = 0; k <= 8; k++) {
    const t = t0 + ((t1 - t0) * k) / 8, f = procFrame(kind, t) as { u: number; opacity: number };
    if (!(f.u > 0.001)) continue;
    const d = r3.tipD(f.u), R = Math.max(r3.lumen(Math.min(r.total, d)) * UNITS_PER_SCENE, r3.rc * UNITS_PER_SCENE * 2);
    const tip = r3.point(d, new Vector3()), pts = [tip];
    if (shot !== 'way') {
      // (the balloon behind the tip and the vein just ahead: the original's own reach, cath-shot.ts)
      pts.push(r3.point(Math.max(0, d - R * BEHIND_RADII), new Vector3()), r3.point(Math.min(r.total, d + R * Math.min(AHEAD_RADII, 2)), new Vector3()));
      const legs: [number, number][] = [];
      if (shot === 'fill' || shot === 'work') legs.push(r.focus as [number, number]);
      if (r.spans.tract) legs.push(r.spans.tract as [number, number]);
      for (const [a, b] of legs) for (let s = a; s <= b; s += (b - a) / 12) pts.push(r3.point(s, new Vector3()));
    }
    samples.push({ tip, pts });
  }
  return { shot, samples };
}

/** The frame free play asks for at the step's first frame: the one step camera's (ir/run.ts procCamera calls stepCamera, which frames stepFrame), the tip there. */
const freePlayShot = (kind: string, shot: string, tip: Vector3): Shot => stepFrame(shot, kind, tip)!;

const KINDS = [...(PROC_KINDS as string[]), 'irivc', 'irpv'];
for (const kind of KINDS) {
  test(`${kind}: free play frames every step's subject inside the part of the screen no panel covers, on every screen`, () => {
    const sp = specOf(kind) as { steps: unknown[][] }, bad: string[] = [];
    for (const { name, vp } of SCREENS) {
      const base = freeRoom(vp, deviceClass(vp.w, vp.h));
      for (const ps of panelStates(vp)) {
        const room = clearFigureRoom(base, ps.boxes), clear = panelFree(base, ps.boxes);
        // (a sheet grown so tall that less than CLEAR_MIN of the figure is left shows nothing to frame: the subject keeps the figure's room there, the next test)
        if (room.w !== clear.w || room.h !== clear.h) continue;
        for (let i = 0; i < sp.steps.length; i++) {
          const { shot, samples } = subjectOf(kind, i);
          if (!samples.length) continue;
          const first = samples[0]!.tip;
          if (shot === 'way') {
            // (the way in is followed: the aim is the tip, at the room's middle, which must be clear of every panel)
            const sh = freePlayShot(kind, shot, first), q = onScreen(sh, room, vp, [first.x, first.y, first.z]);
            if (!inside(q, clear, 0)) bad.push(`${name}, ${ps.name}, step ${i + 1} (way): tip at ${q.x.toFixed(0)},${q.y.toFixed(0)} outside ${JSON.stringify(clear)}`);
            continue;
          }
          const sh = freePlayShot(kind, shot, first);
          for (const s of samples) for (const p of s.pts) {
            const q = onScreen(sh, room, vp, [p.x, p.y, p.z]);
            const where = `x ${clear.x.toFixed(0)}..${(clear.x + clear.w).toFixed(0)}, y ${clear.y.toFixed(0)}..${(clear.y + clear.h).toFixed(0)}`;
            if (!inside(q, clear)) { bad.push(`${name}, ${ps.name}, step ${i + 1} (${shot}): subject at ${q.x.toFixed(0)},${q.y.toFixed(0)} outside the clear part ${where}`); break; }
          }
        }
      }
    }
    assert.deepEqual(bad.slice(0, 12), [], `${bad.length} misses`);
  });
}

test('a clear part too small to frame in (a sheet at Full) keeps the figure room', () => {
  const vp = SCREENS[0]!.vp, base = freeRoom(vp, deviceClass(vp.w, vp.h)), p = testsPlace(vp, deviceClass(vp.w, vp.h), { sheetSize: 1 });
  const boxes: PanelBox[] = [{ rect: p.rect, side: 'foot' }];
  assert.deepEqual(clearFigureRoom(base, boxes), figureRoom(base, boxes));
});
