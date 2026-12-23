// The figure's vessels as screen segments: what a name, a mark or a split reading keeps its words off
// ("names clear the tube edge", docs/HUMANIZED-DESIGN.md section 6). One reading of the scene's courses,
// for the label solver and for the figure's cards. Pure but for the projection it is given.
import { Vector3 } from 'three';
import { figureCourses, figureCoursesSteps, type Station } from './stations.ts';
import { MAPPED, type NetVessel } from '../vessels/network.ts';

export type ScreenLine = [number, number, number, number];

/** Every vessel `drawn` says is on the figure (all of them when it is not given: collaterals and shunts only when it is), as segments of the course's sampled points. */
export function vesselLines(project: (p: Vector3, out: { x: number; y: number }) => { x: number; y: number }, drawn?: (v: NetVessel) => boolean): ScreenLine[] {
  const job = vesselLinesSteps(project, drawn);
  for (;;) { const r = job.next(); if (r.done) return r.value; }
}

/** `vesselLines` in steps: one per vessel's course. The placement's first step held the main thread 56 to 87 ms on an iPhone in the Sinusoid view
 *  (?perf at 058a1e1d): every course was projected before its first yield. */
export function* vesselLinesSteps(project: (p: Vector3, out: { x: number; y: number }) => { x: number; y: number }, drawn?: (v: NetVessel) => boolean): Generator<void, ScreenLine[], void> {
  const lines: ScreenLine[] = [];
  // (the courses themselves are made a vessel a step the first time they are asked for)
  for (const c of yield* figureCoursesSteps()) {
    if (drawn ? !drawn(c.v) : c.v.kind === 'collateral' || c.v.kind === 'shunt') continue;
    yield;
    let prev: { x: number; y: number } | null = null;
    for (const q of c.pts) {
      const a = project(q, { x: 0, y: 0 });
      const ok = Number.isFinite(a.x) && Number.isFinite(a.y);
      if (prev && ok) lines.push([prev.x, prev.y, a.x, a.y]);
      prev = ok ? { x: a.x, y: a.y } : null;
    }
  }
  return lines;
}

/** The same segments with each vessel's half width on the canvas (its drawn radius times the
 *  pixels one scene unit covers at the middle of its course), for what must keep clear of the
 *  vessel's WALL and not only its centreline: a reading tag that stood beside a vein's course
 *  still lay over its body (capture 94f3447 S1). x0, y0, x1, y1, half. */
export function vesselBands(project: (p: Vector3, out: { x: number; y: number }) => { x: number; y: number }, drawn?: (v: NetVessel) => boolean): [number, number, number, number, number][] {
  const bands: [number, number, number, number, number][] = [];
  const a = new Vector3(), b = new Vector3(), o1 = { x: 0, y: 0 }, o2 = { x: 0, y: 0 };
  for (const c of figureCourses()) {
    if (drawn ? !drawn(c.v) : c.v.kind === 'collateral' || c.v.kind === 'shunt') continue;
    const mid = c.pts[Math.floor(c.pts.length / 2)];
    let half = 2;
    if (mid) {
      a.copy(mid); b.copy(mid); b.x += 0.1;
      const p = project(a, o1), px = p.x, py = p.y, q = project(b, o2);
      const perUnit = Math.hypot(q.x - px, q.y - py) / 0.1;
      half = Math.max(2, (c.v.radius ?? 0.06) * perUnit);
    }
    let prev: { x: number; y: number } | null = null;
    for (const q of c.pts) {
      const r = project(q, { x: 0, y: 0 });
      const ok = Number.isFinite(r.x) && Number.isFinite(r.y);
      if (prev && ok) bands.push([prev.x, prev.y, r.x, r.y, half]);
      prev = ok ? { x: r.x, y: r.y } : null;
    }
  }
  return bands;
}

const VESSEL_RADIUS = new Map(MAPPED.map((v) => [v.id, v.radius]));
/** A station's vessel's half width on the canvas at its middle: its drawn radius times the pixels one scene unit covers there. */
export function vesselHalfWidthPx(s: Station, project: (p: Vector3, out: { x: number; y: number }) => { x: number; y: number }, a: Vector3, b: Vector3): number {
  if (!s.vessel) return 3;
  s.at(s.u0, a); b.copy(a); b.x += 0.1;
  const p = project(a, { x: 0, y: 0 }), q = project(b, { x: 0, y: 0 });
  const perUnit = Math.hypot(q.x - p.x, q.y - p.y) / 0.1;
  return Math.max(2, (VESSEL_RADIUS.get(s.vessel) ?? 0.06) * perUnit);
}
