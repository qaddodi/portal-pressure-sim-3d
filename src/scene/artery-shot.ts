// Whether a picture of the figure shows the hepatic artery (owner, 14 Dec 2026, his pick "Keep red, name it": a printed figure whose lens has a colour scale names the artery that keeps
// its own red beside the scale, so its red is never read as the scale's top). The scene says it, never a slide: the courses of the arteries it draws now, on the canvas (CSS px), in the
// view on show (the body's courses as the names keep off them, labels/stations.ts figureCourses; the Circuit's map courses where the map stands, circuit/course.ts mapCourse; the lobule's
// arteriole in each portal tract), and the pure measure of how much of them lies in the room a picture is cut to. The sinusoid draws no arteriole.
import type { Vector3 } from 'three';
import { MAPPED } from './vessels/network.ts';
import { figureCourses } from './labels/stations.ts';
import { mapCourse } from './circuit/course.ts';
import { DISC_R, HA_K } from './lobule/widths.ts';

export type ArteryKind = 'artery' | 'arteriole';
type Pt = readonly [number, number];
export interface ArteryCourses { kind: ArteryKind; lines: Pt[][] }
export interface RoomBox { x: number; y: number; w: number; h: number }

/** The least length of artery course (CSS px) inside the room that counts as drawn in the picture: a stub at the room's edge is not a vessel the reader sees. */
export const ARTERY_MIN_PX = 6;

/** The length of one segment inside a box (Liang-Barsky clip), px. */
function segIn(a: Pt, b: Pt, r: RoomBox): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, a[0] - r.x], [dx, r.x + r.w - a[0]], [-dy, a[1] - r.y], [dy, r.y + r.h - a[1]]] as const) {
    if (p === 0) { if (q < 0) return 0; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return 0; if (t > t0) t0 = t; } else { if (t < t0) return 0; if (t < t1) t1 = t; }
  }
  return Math.hypot(dx, dy) * Math.max(0, t1 - t0);
}
/** The length of the polylines inside the box, px. Points that are not finite (behind the camera) break a line. */
export function lengthIn(lines: readonly (readonly Pt[])[], r: RoomBox): number {
  let n = 0;
  for (const l of lines) for (let i = 1; i < l.length; i++) {
    const a = l[i - 1]!, b = l[i]!;
    if (Number.isFinite(a[0] + a[1] + b[0] + b[1])) n += segIn(a, b, r);
  }
  return n;
}
/** Which artery the picture cut to `room` shows (its kind), or null when none of it stands there. */
export const arteryInRoom = (c: ArteryCourses | null, room: RoomBox): ArteryKind | null => (c && lengthIn(c.lines, room) >= ARTERY_MIN_PX ? c.kind : null);

/** What of the scene this reads (CelScene's own members; a type of its own so this file does not import the scene). */
export interface ArteryScene {
  view: string;
  rig: { project(p: Vector3, out?: { x: number; y: number }): { x: number; y: number } };
  vesselDrawn(id: string): boolean;
  mapPoint(x: number, y: number, out?: { x: number; y: number }): { x: number; y: number };
  lobule?: { net: { triads: readonly { ha: readonly [number, number] }[] }; anchorAt(x: number, y: number, out?: [number, number, number]): [number, number, number] } | null;
}

const ARTERIES = (): typeof MAPPED => MAPPED.filter((v) => v.tone === 'artery');

/** The arteries the scene draws now, as lines on the canvas (CSS px), or null in a view that draws none. */
export function arteryCourses(s: ArteryScene, mkV: () => Vector3): ArteryCourses | null {
  const o = { x: 0, y: 0 }, at = (r: { x: number; y: number }): Pt => [r.x, r.y];
  if (s.view === 'body') {
    const lines = figureCourses().filter((c) => c.v.tone === 'artery' && s.vesselDrawn(c.v.id)).map((c) => c.pts.map((p) => at(s.rig.project(p as Vector3, o))));
    return { kind: 'artery', lines };
  }
  if (s.view === 'circuit') {
    const lines = ARTERIES().filter((v) => s.vesselDrawn(v.id)).map((v) => (mapCourse(v.id) ?? []).map(([x, y]) => at(s.mapPoint(x, y, o))));
    return { kind: 'artery', lines };
  }
  if (s.view === 'lobule' && s.lobule) {
    // (the arteriole of each tract, as a line across its mouth as drawn: lobule3d.ts draws it HA_K wider than its disc)
    const r = DISC_R.ha * HA_K, v = mkV(), w: [number, number, number] = [0, 0, 0], lob = s.lobule;
    const pt = (x: number, y: number): Pt => { lob.anchorAt(x, y, w); return at(s.rig.project(v.set(w[0], w[1], w[2]), o)); };
    return { kind: 'arteriole', lines: lob.net.triads.map((t) => [pt(t.ha[0] - r, t.ha[1]), pt(t.ha[0] + r, t.ha[1])]) };
  }
  return null;
}
