// The measures the timeline chart can draw (docs/approved/timeline-chart.md): what each is called, its unit and lane, where the record keeps it (feed.ts `days`, day-keys.ts) and how its reading is worded.
// Pure data and words. The model makes no bilirubin, INR, creatinine or sodium: those are the case's own and appear as words only (CASE_ONLY).
import { fmt, NOT_SHOWN } from '../charts/fmt.ts';
import type { TraceKey } from './reader-types.ts';
import { PSG } from '../../engine/hv-flag.ts';
import { absentWord, varixFloorWord } from '../../shared/cuts.ts';
import { READING_COLOUR } from '../charts/plot/reading-colours.generated.js';

/** A reading's series token from the charts' one table (READING_COLOUR), without its dashes: one colour per number (L13), so a measure on the Chart wears what its number wears
 *  in the words, on the tiles and on every other chart (I-05, C-03 4 Dec). */
const rc = (k: string): { tok: string; reading: string } => ({ tok: (READING_COLOUR as Record<string, string>)[k]!.replace(/^--/, ''), reading: k });

/** the encephalopathy risk index's words (metrics.js heRisk: Low under 0.35, Moderate under 0.45, else High (Low was under 0.2 until 25 Dec, his ruling); the engine keeps the cuts inline, tests/bigtime.test.ts pins these to its label) */
export const HE_CUTS = Object.freeze({ moderate: 0.35, high: 0.45 });
export const heWord = (v: number): string => (v < HE_CUTS.moderate ? 'Low' : v < HE_CUTS.high ? 'Moderate' : 'High');

export type LaneId = 'p' | 'hvpg' | 'stiff' | 'spl' | 'plt' | 'asc' | 'shunt' | 'co' | 'bp' | 'hr' | 'vx' | 'he' | 'habr';
export type GroupId = 'pressures' | 'gradients' | 'stiffness' | 'volume' | 'shunt' | 'liverflow' | 'heart' | 'bp' | 'blood' | 'varix' | 'brain' | 'artery';

export interface Measure {
  id: string;
  /** the key of the day record (feed.ts noteDay: the trace ids of Over time, 'hvpg', and day-keys.ts) */
  key: string;
  name: string;
  /** the short name a lane's title carries ("PV 17.5") */
  short: string;
  group: GroupId;
  lane: LaneId;
  /** the chart colour token of the measure ('tr-pv'): READING_COLOUR's for its `reading`; its own only where the table has no such reading or a lane partner already wears it (LANE_OWN) */
  tok: string;
  /** the reading's key in READING_COLOUR whose colour this measure wears, where the table has one */
  reading?: string;
  /** the reading as a number the lane draws (the record's own value to the lane's unit) */
  scale: (v: number) => number;
  /** the reading in words, in the lane's unit */
  words: (v: number) => string;
  /** the reading as the list's row writes it when the group's header already names the unit ("6.7" under Volume L); `words` when absent */
  row?: (v: number) => string;
  /** the Over time pane's hide rule: a measure the learner has not yet measured is not drawn */
  hide?: 'pv' | 'trueHVPG' | 'ra';
  /** drawn when the card first opens */
  on: boolean;
}

const same = (v: number) => v;
const mm = (v: number) => fmt(v, 1);

export const MEASURES: readonly Measure[] = [
  { id: 'pv', key: 'CONF', name: 'Portal vein', short: 'PV', group: 'pressures', lane: 'p', ...rc('pv'), scale: same, words: mm, hide: 'pv', on: true },
  { id: 'wedge', key: 'whvp', name: 'Wedged hepatic', short: 'WHVP', group: 'pressures', lane: 'p', ...rc('whvp'), scale: same, words: mm, hide: 'trueHVPG', on: true },
  { id: 'hv', key: 'RHV', name: 'Free hepatic', short: 'FHVP', group: 'pressures', lane: 'p', ...rc('fhvp'), scale: same, words: mm, hide: 'trueHVPG', on: true },
  { id: 'ivc', key: 'IVCS', name: 'IVC', short: 'IVC', group: 'pressures', lane: 'p', ...rc('ivc'), scale: same, words: mm, hide: 'ra', on: true },
  { id: 'ra', key: 'RA', name: 'Right atrium', short: 'RA', group: 'pressures', lane: 'p', ...rc('ra'), scale: same, words: mm, hide: 'ra', on: false },
  { id: 'var', key: 'var', name: 'Esophageal varix', short: 'Varix', group: 'pressures', lane: 'p', ...rc('varix'), scale: same, words: mm, hide: 'pv', on: false },
  { id: 'sv', key: 'SV', name: 'Splenic', short: 'SV', group: 'pressures', lane: 'p', tok: 'tr-sv', scale: same, words: mm, hide: 'pv', on: false },
  { id: 'smv', key: 'smv', name: 'SMV', short: 'SMV', group: 'pressures', lane: 'p', tok: 'tr-smv', scale: same, words: mm, hide: 'pv', on: false },
  // the gradients (one lane, the headline: the HVPG's zones when it is on): each its own series, read from the same shown pressures as the HVPG deck's catheter and needle (reads.ts)
  { id: 'hvpg', key: 'hvpg', name: 'HVPG', short: 'HVPG', group: 'gradients', lane: 'hvpg', ...rc('hvpg'), scale: same, words: mm, hide: 'trueHVPG', on: true },
  { id: 'ppg', key: 'ppg', name: 'PPG', short: 'PPG', group: 'gradients', lane: 'hvpg', ...rc('ppg'), scale: same, words: mm, hide: 'pv', on: false },
  { id: 'eus', key: 'eus', name: 'EUS-PPG', short: 'EUS-PPG', group: 'gradients', lane: 'hvpg', tok: 'tr-hv', scale: same, words: mm, hide: 'pv', on: false },
  // the elastography readings (the model's metrics.lsm and metrics.ssm, kPa): one lane, the same unit; off until chosen
  { id: 'lsm', key: 'lsm', name: 'Liver stiffness', short: 'LSM', group: 'stiffness', lane: 'stiff', tok: 'lsm', scale: same, words: (v) => `${fmt(v, 1)} kPa`, row: (v) => fmt(v, 1), on: false },
  { id: 'ssm', key: 'ssm', name: 'Spleen stiffness', short: 'SSM', group: 'stiffness', lane: 'stiff', tok: 'tr-sv', scale: same, words: (v) => `${fmt(v, 1)} kPa`, row: (v) => fmt(v, 1), on: false },
  { id: 'asc', key: 'asc', name: 'Ascites volume', short: 'Ascites', group: 'volume', lane: 'asc', ...rc('asc'), scale: same, words: (v) => `${fmt(v, 1)} L`, row: (v) => fmt(v, 1), on: true },
  { id: 'shunt', key: 'shunt', name: 'Shunt fraction', short: 'Shunt fraction', group: 'shunt', lane: 'shunt', ...rc('shunt'), scale: (v) => v * 100,
    words: (v) => `${Math.round(v * 100)}%`, on: true },
  { id: 'co', key: 'co', name: 'Cardiac output', short: 'Cardiac output', group: 'heart', lane: 'co', tok: 'tr-ra', scale: same, words: (v) => `${fmt(v, 1)} L/min`, row: (v) => fmt(v, 1), on: false },
  // what the model also computes (metrics.js): the spleen and platelets, the liver's blood flow, the pressure and pulse, the varix, the encephalopathy risk and the hepatic artery's response; all off until chosen
  { id: 'spl', key: 'spl', name: 'Spleen size', short: 'Spleen', group: 'blood', lane: 'spl', ...rc('spleen'), scale: same, words: (v) => absentWord('spleen', v) ?? `${fmt(v, 1)} cm`,
    row: (v) => (absentWord('spleen', v) ? NOT_SHOWN : fmt(v, 1)), on: false },
  { id: 'plt', key: 'plt', name: 'Platelets', short: 'Platelets', group: 'blood', lane: 'plt', ...rc('plt'), scale: same,
    words: (v) => `${Math.round(v)}`, row: (v) => String(Math.round(v)), on: false },
  { id: 'pflow', key: 'pflow', name: 'Portal flow', short: 'Portal flow', group: 'liverflow', lane: 'co', ...rc('pvFlow'), scale: same, words: (v) => `${fmt(v, 2)} L/min`, row: (v) => fmt(v, 2), on: false },
  { id: 'perf', key: 'perf', name: 'Liver perfusion', short: 'Liver perfusion', group: 'liverflow', lane: 'shunt', ...rc('liver'), scale: same, words: (v) => `${Math.round(v)}%`, row: (v) => `${Math.round(v)}%`, on: false },
  { id: 'map', key: 'map', name: 'Arterial pressure', short: 'MAP', group: 'bp', lane: 'bp', ...rc('map'), scale: same, words: (v) => `${Math.round(v)} mmHg`, row: (v) => String(Math.round(v)), on: false },
  { id: 'app', key: 'app', name: 'Perfusion pressure', short: 'APP', group: 'bp', lane: 'bp', tok: 'tr-ra', scale: same, words: (v) => `${Math.round(v)} mmHg`, row: (v) => String(Math.round(v)), on: false },
  { id: 'hr', key: 'hr', name: 'Heart rate', short: 'Heart rate', group: 'bp', lane: 'hr', tok: 'tr-var', scale: same, words: (v) => `${Math.round(v)} bpm`, row: (v) => String(Math.round(v)), on: false },
  { id: 'vx', key: 'vx', name: 'Varix size', short: 'Varix', group: 'varix', lane: 'vx', ...rc('varix'), scale: same,
    words: (v) => varixFloorWord('vx', v) ?? `${fmt(v, 1)} mm`, row: (v) => varixFloorWord('vx', v) ?? fmt(v, 1), on: false },
  { id: 'he', key: 'he', name: 'HE risk (model)', short: 'HE risk (model)', group: 'brain', lane: 'he', ...rc('he'), scale: same, words: (v) => `${fmt(v, 2)} ${heWord(v)}`, row: (v) => heWord(v), on: false },
  { id: 'habr', key: 'habr', name: 'Artery response', short: 'Artery', group: 'artery', lane: 'habr', tok: 'tr-wedge', scale: same, words: (v) => `${fmt(v, 2)}×`, row: (v) => `${fmt(v, 2)}×`, on: false },
];
/** The measures that keep a colour of their own although READING_COLOUR has their reading, each with its reason (the test holds this list; it may only shrink):
 *  the cardiac output shares its lane with the portal flow, and the table gives both the flows' blue, so it keeps the right atrium's grey there (as the change chart gives a partner a free token);
 *  the two stiffnesses share one lane, the table gives both the sclerosant brown, and the approved sheet names their colours (timeline-chart.md, Stiffness rows: SSM the spleen violet, LSM the FibroScan liver's brown). */
export const LANE_OWN: Readonly<Record<string, string>> = {
  co: 'its lane partner, the portal flow, wears the flows\' blue (READING_COLOUR co and pvFlow are one token)',
  lsm: 'shares the stiffness lane with the SSM; READING_COLOUR gives both tr-scler; timeline-chart.md names the liver brown',
  ssm: 'shares the stiffness lane with the LSM; READING_COLOUR gives both tr-scler; timeline-chart.md names the spleen violet',
};
export const MEASURE_OF: Readonly<Record<string, Measure>> = Object.fromEntries(MEASURES.map((m) => [m.id, m]));
/** the HVPG lane is always the headline (the mocks): its own key and word */
export const HVPG = { key: 'hvpg', name: 'HVPG', tok: 'tr-hvpg' } as const;

export const GROUPS: readonly { id: GroupId; name: string; unit: string }[] = [
  { id: 'pressures', name: 'Pressures', unit: 'mmHg' },
  { id: 'gradients', name: 'Gradients', unit: 'mmHg' },
  { id: 'stiffness', name: 'Stiffness', unit: 'kPa' },
  { id: 'volume', name: 'Volume', unit: 'L' },
  { id: 'shunt', name: 'Shunt', unit: '% of splanchnic inflow' },
  { id: 'liverflow', name: 'Liver blood flow', unit: 'L/min · % of healthy' },
  { id: 'heart', name: 'Heart', unit: 'L/min' },
  { id: 'bp', name: 'Pressure and pulse', unit: 'mmHg · bpm' },
  { id: 'blood', name: 'Spleen and platelets', unit: 'cm · K/µL' },
  { id: 'varix', name: 'Varices', unit: 'mm' },
  { id: 'brain', name: 'Encephalopathy', unit: 'risk index, 0 to 1' },
  { id: 'artery', name: 'Hepatic artery', unit: '× its resting flow' },
];
/** the cut-offs a lane draws, from the model's own (pressure-cuts.js: HVPG 10 and 12; flow cuts: the large shunt 0.3; ascites grades 150 mL and 1500 mL) */
export const CASE_ONLY = ['Sodium', 'Creatinine', 'Bilirubin', 'INR', 'MELD'] as const;

/** which measures the lane holds */
export const laneOf = (lane: LaneId): readonly Measure[] => MEASURES.filter((m) => m.lane === lane);

/** the record's trace key of each pressure measure (src/ui/record/types.ts TraceKey): these are read from the tiers; every other measure is a slow one (`record.slow`) */
export const TRACE_KEY_OF: Readonly<Record<string, TraceKey>> = { pv: 'CONF', wedge: 'whvp', hv: 'RHV', ra: 'RA', ivc: 'IVCS', var: 'VAR', sv: 'SV', smv: 'SMV', hvpg: 'hvpg' };

/** A measure's name at a moment, wherever it is said (a lane title, a line end, What to graph): the portal gradient is the PSG from the stent's moment on
 *  (3 Dec audit #20: the lane said PSG, its line end and the list PPG, for one number). `short` for the chart's words, else the list's name. */
export const nameAt = (m: Measure, day: number, stent: number | null | undefined, short = true): string =>
  (m.id === 'ppg' && stent != null && day >= stent ? PSG.short : short ? m.short : m.name);

/** The pieces of the run a row's spark draws, as the chart's lane draws that measure (frame.ts, F-17): with a stent in, the HVPG ends at the stent's moment and the
 *  portal gradient breaks there (before it the PPG, from it the PSG), so no segment crosses the stent (UI review I-22, 4 Dec 2026). */
export function sparkPieces(id: string, f0: number, f1: number, stent: number | null | undefined): [number, number][] {
  if (stent == null || !(stent > f0 && stent < f1)) return id === 'hvpg' && stent != null && stent <= f0 ? [] : [[f0, f1]];
  if (id === 'hvpg') return [[f0, stent]];
  return id === 'ppg' ? [[f0, stent], [stent, f1]] : [[f0, f1]];
}
