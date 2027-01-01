// What the figure's names say after surgery: the liver is called the graft, and a ligated splenic artery has its own name and its course kept clear.
import { Vector3 } from 'three';
import { COURSE } from '../disease/splenic-course.ts';
import { STATIONS, TIE_STATION, type Station } from './stations.ts';

export interface Surgery { graft: boolean; tie: boolean }
const GRAFT_NAME: Station = { ...STATIONS.find((s) => s.id === 'organ:liver')!, word: 'Graft' };
export const organStation = (s: Station, on: Surgery | undefined): Station => (on?.graft && s.id === 'organ:liver' ? GRAFT_NAME : s);
export const tieStation = (on: Surgery | undefined): readonly Station[] => (on?.tie ? [TIE_STATION] : []);

const at = new Vector3();
/** The tied artery's course on the canvas, for the names to keep off. */
export function splenicLines(on: Surgery | undefined, project: (p: Vector3, out: { x: number; y: number }) => { x: number; y: number }): [number, number, number, number][] {
  if (!on?.tie) return [];
  const pts = COURSE.map(([x, y, z]) => { const q = project(at.set(x, y, z), { x: 0, y: 0 }); return [q.x, q.y] as const; });
  return pts.slice(1).map((b, i) => [...pts[i]!, ...b]);
}
