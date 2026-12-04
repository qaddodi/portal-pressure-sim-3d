// Copied from src/ui/card-tiles.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// @ts-nocheck (the 2D app's own file, kept character for character)
// What a slide's data card holds beside its instrument: the tiles it shows, and whether the card is the instrument alone.
// These are the pure parts, so a test can run them over every talk (presenter.js dataIn builds the card from them).

// (A chart over the days already draws its two lines from where they started to where they are, numbers and all: on a laptop
// or tablet, where the chart is always in view beside the tiles, tiles for those two would repeat it. A ladder already brackets the
// HVPG and PPG: tiles there would repeat them, rounded differently.)
// (An instrument that already shows a number large, in its own picture, never has that number again in its card's header row (Mohammad, 7 Nov 2026:
// "for fibroscan instrument cards, no need to remention the stiffness in the numbers above; redundant"): the FibroScan its stiffness (the liver's
// lsm, or on the spleen probe the spleen's ssm), the bedside monitor each of the vitals it shows. On a phone too: there the number is as big.)
/** The varix and wall-stress charts by HVPG (a curve with HVPG on x and the esophageal varix or its wall stress as a line): the lines whose case value the chart calls out at its marker, with the HVPG
 *  on the axis, so the card's header never says them again (Mohammad, 3 Dec 2026: "you could just call out the numbers on the chart and remove the redundant header"). [] for any other curve. */
export const caseCallouts = (t) => (t?.kind === 'curve' && t.x === 'hvpg' && Array.isArray(t.lines) ? t.lines.filter((k) => k === 'varix' || k === 'wall') : []);
// (the readings at the Gut to Heart chart's stations: charts/profile layout AT_FP)
const PROFILE_STATIONS = ['int', 'pv', 'whvp', 'cv', 'fhvp', 'ivc', 'ra'];
import { toolPlane, readKeys } from '../../charts/plane/model.ts';
import { eventLines } from '../../charts/evgraph/model.ts';
export const shownBy = (s) => {
  const t = s?.tool;
  if (!t) return [];
  if (t.kind === 'fibroscan') return [t.organ === 'spleen' ? 'ssm' : 'lsm'];
  if (t.kind === 'vitals') return Array.isArray(t.show) ? t.show : [];
  // The Gut to Heart chart prints its brackets (HVPG 10.2, PPG 12.4, the EUS-PPG) and the pressure at each of its eight stations as numbers of its own, so its card's header row never says them
  // again (Mohammad, 3 Dec 2026, Sites and causes 7/14: "this data card on top does not really require PPG and HVPG, it's redundant and makes the card crammed"; then the station readings too:
  // the chart's value is the one source). The brackets are the slide's `spans` (charts/profile layout spansOf: any of hvpg, eus, ppg; [] for none; absent, or none of those, HVPG and PPG).
  // A stent, or a blocked hepatic vein, changes a bracket's words (PSG, "Not measurable") on the chart and the header reading alike, so the rule needs no state.
  if (t.kind === 'profile') {
    const want = Array.isArray(t.spans) ? ['hvpg', 'eus', 'ppg'].filter((k) => t.spans.includes(k)) : [];
    const brackets = Array.isArray(t.spans) && !t.spans.length ? [] : want.length ? want : ['hvpg', 'ppg'];
    return [...brackets, ...PROFILE_STATIONS];
  }
  // The varix and wall-stress chart calls out the HVPG on its axis and the varix on its own line at the case's marker (charts/curve/frame.ts, caseCallouts); the wall stress has no tile.
  if (t.kind === 'curve' && caseCallouts(t).length) return ['hvpg', ...(t.lines.includes('varix') ? ['varix'] : [])];
  // A landmark-trial card with the HVPG scale (`pressure`) prints the fall as "−23%" beside its bar (charts/trial pressureLayout), so its header never says "HVPG fall 23 %" as well.
  if (t.kind === 'trial' && t.pressure) return ['hvpgFall'];
  // The HVPG tracing prints its HVPG when its script reaches the sum (a finished tracing at once), and the talk-long trace prints the HVPG of every state in its readings row.
  if (t.kind === 'hvpg') return ['hvpg'];
  // The beat-by-beat record prints the HVPG as its own big reading (beat-hero.ts) and the PV, wedged and free pressures and the heart rate in its key (beat-frame.ts), so its header says none
  // of them again (Mohammad, 4 Dec 2026, Portal day 5: "HVPG 10.8" twice over the record; "I thought we agreed no redundant headers and wasted space"; "ALL CARDS get this").
  if (t.kind === 'trace' && t.range === 'beats') return ['hvpg', 'pv', 'whvp', 'fhvp', 'hr'];
  if (t.kind === 'trace') return ['hvpg'];
  // A two-line chart over time prints each line's first value at its start and its value at the head ("1.4 L/min", "19.7 mmHg", charts/flowtime/frame.ts), so its header never says them
  // (4 Dec, Portal day 3: Portal flow and PV pressure stood in the header over the chart's own 1.4 L/min and 19.7 mmHg). A slide's `keepTiles` no longer keeps them: the chart's is the one source.
  if (t.kind === 'flowtime' && Array.isArray(t.lines)) return [...t.lines];
  // (4 Dec, the same rule on every card that prints its readings itself, his "ALL CARDS get this"): a plane prints its two readings under its plot (planeReading); the first-visit
  // path prints the LSM and platelets on its chips, the stop-carvedilol path the LSM and SSM (path/algos); a procedure's graph prints both its lines' values at their heads
  // (charts/evgraph/frame.ts); a slide's belly prints its litres (AbdomenPane, the slide's screen).
  if (t.kind === 'plane') { const p = toolPlane(t); return p ? readKeys(p).filter((k) => k === p.x.key || k === p.y.key) : []; }
  if (t.kind === 'path') return t.of === 'first-visit' ? ['lsm', 'plt'] : t.of === 'stopcarv' ? ['lsm', 'ssm'] : [];
  if (t.kind === 'evgraph') return eventLines(s) ?? [];
  if (t.kind === 'abdomen') return ['asc'];
  return [];
};
// (onPhone is kept for the callers: the rule no longer differs on a phone)
export const ownKeys = (s, onPhone) => { void onPhone; return (s.tiles || []).filter((k) => !shownBy(s).includes(k)); };
export const tileKeys = (s, onPhone) => [...ownKeys(s, onPhone), ...(s.scopeTile ? ['scope'] : []), ...(s.hvpgResp && !s.tiles?.includes('hvpgFall') && !shownBy(s).includes('hvpgFall') ? ['hvpgFall'] : [])];

// An instrument card is one card, one fixed size, whatever readings go with it (Mohammad, 7 Nov 2026: "get rid of tucking untucking card").
// Its readings are numbers only in the card's header row, beside its name (headKeys, bigTiles' head); no readings card stands behind it,
// there is no handle, and nothing slides out or away. So every slide with an instrument is an instrument card.
export const toolOnly = (s) => !!s?.tool;
/** The readings that stand in an instrument card's header row: its tiles but for the endoscopic view, a picture (the scope ring gives that). */
export const headKeys = (s, onPhone) => (s?.tool && s.data ? tileKeys(s, onPhone).filter((k) => k !== 'scope') : []);
