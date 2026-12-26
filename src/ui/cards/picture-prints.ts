// What each data card's picture prints and whether it names itself: ONE table, read by the header row (card-tiles.js shownBy: a reading the picture prints is never also a header
// reading) and by its class (head-class.ts: a picture that names what it shows has no title row). Mohammad, 4 Dec 2026: "I thought we agreed no redundant headers and wasted space";
// "ALL CARDS get this"; docs/approved/card-headers.md. Every tool kind a slide can name has an entry (tests/picture-prints.test.ts walks every slide of every talk and fails on a kind
// with none), so a new card cannot drift: it says what it prints and whether it names itself before it ships.
import { toolPlane, readKeys } from '../charts/plane/model.ts';
import { eventLines, type EvSlide } from '../charts/evgraph/model.ts';
import { criteriaRows } from '../charts/criteria/rows.ts';

type Tool = Record<string, unknown> & { kind?: string };
type Slide = { tool?: Tool | null } & Record<string, unknown>;
interface Picture {
  /** the readings (tile keys) the picture prints as numbers of its own, for this slide */
  prints(t: Tool, s: Slide): readonly string[];
  /** the picture names what it shows (a legend, axis names, its big reading's name, the vessel in it): the card has no title row */
  namesItself: boolean;
}

/** The varix and wall-stress charts by HVPG (a curve with HVPG on x and the esophageal varix or its wall stress as a line): the lines whose case value the chart calls out at its marker, with the HVPG
 *  on the axis, so the card's header never says them again (Mohammad, 3 Dec 2026: "you could just call out the numbers on the chart and remove the redundant header"). [] for any other curve. */
export const caseCallouts = (t: Tool | null | undefined): string[] =>
  (t?.kind === 'curve' && t.x === 'hvpg' && Array.isArray(t.lines) ? (t.lines as string[]).filter((k) => k === 'varix' || k === 'wall') : []);
// (the readings at the Gut to Heart chart's stations: charts/profile layout AT_FP)
const PROFILE_STATIONS = ['int', 'pv', 'whvp', 'cv', 'fhvp', 'ivc', 'ra'];
const NONE = (): readonly string[] => [];
const arr = (x: unknown): string[] => (Array.isArray(x) ? (x as string[]) : []);
/** The Doppler monitor's strip prints the probed vessel's velocity (DopplerPane rep.vel, pinned to the slide's own state): the tile that names it. */
const STRIP_TILE: Readonly<Record<string, string>> = { PV_TRUNK: 'pvVel', TIPS: 'tipsVel' };

export const PICTURES: Readonly<Record<string, Picture>> = {
  // The Gut to Heart chart prints its brackets (HVPG, PPG, the EUS-PPG: the slide's `spans`; absent, or none of those, HVPG and PPG) and the pressure at each station (3 Dec, Sites and causes 7/14),
  // and its zone words say what it is (24 Nov: "GUT TO HEART title can drop").
  profile: {
    prints: (t) => {
      const spans = t.spans, want = Array.isArray(spans) ? ['hvpg', 'eus', 'ppg'].filter((k) => (spans as string[]).includes(k)) : [];
      const brackets = Array.isArray(spans) && !spans.length ? [] : want.length ? want : ['hvpg', 'ppg'];
      return [...brackets, ...PROFILE_STATIONS];
    },
    namesItself: true,
  },
  // The FibroScan screen prints its stiffness large and names the exam in its corner; the bar under it is named (7 Nov: "no need to remention the stiffness"; 4 Dec, W3).
  // Its liver bar says the platelets too when the slide's tiles name them (ToolCardBody: FibroPane platelets; StiffCard "Platelets N …") (4 Dec UI review, I-12).
  fibroscan: {
    prints: (t, s) => (t.organ === 'spleen' ? ['ssm'] : ['lsm', ...(t.bar !== false && arr(s.tiles).includes('plt') ? ['plt'] : [])]),
    namesItself: true,
  },
  // The bedside monitor prints each vital it shows; with rail 'hb' its Hb plot prints where the hemoglobin settles too (owner, 4 Dec 2026, pick 1a: docs/approved/vitals-hb.md).
  // (the flowsheet prints heart rate with blood pressure and hemoglobin, or with the portal pressures: vitals/flowsheet.ts)
  vitals: {
    prints: (t) => (t.course ? (t.pressures ? ['hr', 'pv', 'whvp', 'fhvp', 'hvpg'] : ['hr', 'map', 'hb', 'hbTo'])
      : [...arr(t.show), ...(t.rail === 'hb' && t.hold !== true ? ['hbTo'] : [])]),
    namesItself: false,
  },
  // A curve's key row and x-axis name are its title's words ("{lines} by {axis}", tool-title.ts); the varix and wall-stress chart calls out the HVPG and the varix at the case's marker,
  // and a one-line chart prints the case's reading large with where it is read (22 Dec, look A; curve/solo.ts).
  curve: {
    prints: (t) => {
      // (`ring: false` draws no case on the chart, so the header keeps its readings)
      if (arr(t.lines).length === 1 && !t.against && t.ring !== false) return [...arr(t.lines), ...(typeof t.x === 'string' ? [t.x] : [])];
      return caseCallouts(t).length ? ['hvpg', ...(arr(t.lines).includes('varix') ? ['varix'] : [])] : [];
    },
    namesItself: true,
  },
  course: { prints: NONE, namesItself: false },
  // A landmark-trial card with the HVPG scale prints the fall beside its bar ("−23%").
  trial: { prints: (t) => (t.pressure ? ['hvpgFall'] : []), namesItself: false },
  // The HVPG tracing prints its HVPG when its script reaches the sum; the talk-long trace prints every state's HVPG under its plot; the beat-by-beat record prints the HVPG as its big
  // reading (its name with it) and the PV, wedged and free pressures and the heart rate in its key (4 Dec, Portal day 5).
  hvpg: { prints: () => ['hvpg'], namesItself: false },
  trace: { prints: (t) => (t.range === 'beats' ? ['hvpg', 'pv', 'whvp', 'fhvp', 'hr'] : ['hvpg']), namesItself: false },
  // A two-line chart over time prints each line's first value and its value at the head, and its legend names both lines (4 Dec, Portal day 3).
  flowtime: { prints: (t) => arr(t.lines), namesItself: true },
  // A plane prints its two readings under its plot and names both axes (2 Nov).
  plane: { prints: (t) => { const p = toolPlane(t as Parameters<typeof toolPlane>[0]); return p ? readKeys(p).filter((k) => k === p.x.key || k === p.y.key) : []; }, namesItself: true },
  // The first-visit path prints the LSM and platelets on its chips, the stop-carvedilol path the LSM and SSM.
  path: { prints: (t) => (t.of === 'first-visit' ? ['lsm', 'plt'] : t.of === 'stopcarv' ? ['lsm', 'ssm'] : []), namesItself: false },
  // A procedure's graph prints both lines' values at their heads and names them in its legend (evgraph/frame.ts).
  evgraph: { prints: (_t, s) => eventLines(s as EvSlide) ?? [], namesItself: true },
  // A slide's belly prints its litres.
  abdomen: { prints: () => ['asc'], namesItself: false },
  // The criteria card's live rows print each keyed reading with its gauge; its zones graph prints the case's LSM and platelets (CriteriaCard End, zones) (4 Dec, W1).
  criteria: { prints: (t) => [...criteriaRows(t as { rows?: unknown }).flatMap((r) => (r.key ? [r.key] : [])), ...(t.zones && t.patient !== false ? ['lsm', 'plt'] : [])], namesItself: false },
  // The Doppler's strip prints the probed vessel's velocity (4 Dec, W2); its monitor is the card (28 Nov: no title, "maximize the monitor area"). The scope as probe (EUS) prints none.
  doppler: { prints: (t) => { const k = t.probe === 'scope' ? undefined : STRIP_TILE[typeof t.vessel === 'string' && t.vessel ? t.vessel : 'PV_TRUNK']; return k ? [k] : []; }, namesItself: true },
  // The cross-section prints its vessel's name inside the circle (lumen/frame.ts) (4 Dec, W3).
  lumen: { prints: NONE, namesItself: true },
  flows: { prints: NONE, namesItself: false },
  // the day card with the forces draws the sinusoid with its two ends' pressures, Sinusoids among them (round 4 variation 4, 9 Dec 2026: docs/approved/fluid-balance-card.md)
  fluid: { prints: (t) => (t.window && t.forces ? ['sin'] : []), namesItself: false },
  forest: { prints: NONE, namesItself: false },
  trialpair: { prints: NONE, namesItself: false },
  // The paper card's top line is the paper's own name, journal and year (11 Dec, ui/charts/study), so its title row would say the same again.
  study: { prints: NONE, namesItself: true },
  lobule: { prints: NONE, namesItself: false },
  menu: { prints: NONE, namesItself: false },
  reading: { prints: NONE, namesItself: false },
  saag: { prints: NONE, namesItself: false },
  scope: { prints: NONE, namesItself: false },
  scores: { prints: NONE, namesItself: false },
  shift: { prints: NONE, namesItself: false },
  stent: { prints: NONE, namesItself: false },
  stiffness: { prints: NONE, namesItself: false },
};

/** The readings a slide's picture prints itself (never repeated in its header row). */
export function printsOf(s: Slide | null | undefined): string[] {
  const t = s?.tool;
  if (!t?.kind) return [];
  return [...(PICTURES[t.kind]?.prints(t, s!) ?? [])];
}

/** The picture names what it shows, so its card has no title row. */
export const namesItself = (kind: string | undefined): boolean => (kind === 'trace:beats' ? true : !!(kind && PICTURES[kind]?.namesItself));
