// The registry entry of the ranked chart (visual: 'ranked'): the treatments' before and after, lowest first. Specimens are made-up readings, not patients.
import type { ChartKind } from '../registry.ts';
import { rankedFrame } from './frame.ts';
import { rankedRows } from './model.ts';
import type { PlanePoint } from '../plane/model.ts';

const pt = (name: string, from: number, to: number): PlanePoint => ({ name, f: { ppg: to }, from: { ppg: from } });
const SPECIMEN = rankedRows([pt('Drug A', 18, 15.5), pt('Drug B', 18, 14.3), pt('Shunt', 18, 8.2)]);

export const rankedEntry: ChartKind = {
  kind: 'ranked', what: 'Treatments ranked: a ring where the patient started, a dot where it is now, the lowest first (visual: ranked)', slides: 1, status: 'done',
  specimens: [{ id: 'three', label: 'Two drugs and a shunt', build: (c) => rankedFrame(SPECIMEN, c) }],
};
