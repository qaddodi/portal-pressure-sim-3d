// @ts-check
import { TILE } from '../../deck/kit/table-marks.js';
import { wallShare, WALL_MEANING } from '../../../engine/hales/portal/wall-read.js';
import { FLOW_CUTS } from '../../../engine/hales/portal/flow-cuts.js';
import { factValue } from '../../../clinical/facts.ts';
import { HVPG_CUTS, PPG_CUTS, PV_CUTS, hvpgSev, ppgSev, pvSev, HVPG_WORDS, PPG_WORDS, PV_WORDS } from '../../../engine/hales/portal/pressure-cuts.js';
// (dock.js read the measured HVPG from its store; here the tile reads the app's own record itself, so its value never depends on which module was imported first: review 3 Dec, CH-15)
import { useMeasured } from '../hidden.ts';
import { ascitesTrace } from '../abdomen/shown.ts';
/** @typedef {import('./dock-tiles-types').TileMetrics} TileMetrics */
/** @typedef {import('./dock-tiles-types').DockTile} DockTile */
const store = { get: () => ({ lastHVPG: useMeasured.getState().lastHVPG }) };
const vel = (/** @type {TileMetrics} */ m) => m.pvVelMean ?? m.pvVel;
const PV_SLOW = factValue('velocity.ge-16-cms');   // (the main portal vein's Slow cut, the talks' normal floor: his OK, 20 Dec 2026)
const ASCITES_WORDS = ['None', 'Small', 'Moderate', 'Large'];
const fromTile = (/** @type {string} */ k) => ({ u: TILE[k].u, d: TILE[k].d ?? 1, title: TILE[k].long });
export const TILES = /** @type {DockTile[]} */ ([
  { id: 'hvpg', ...fromTile('hvpg'), group: 'pressure', k: 'HVPG', why: 'hvpg', v: (m) => m.hvpg, hideKey: 'trueHVPG', measured: () => store.get().lastHVPG,
    scale: [0, 25], ticks: [HVPG_CUTS.amber, HVPG_CUTS.red],
    st: hvpgSev,
    s: (v) => HVPG_WORDS[hvpgSev(v)][0] },
  { id: 'ppg', ...fromTile('ppg'), group: 'pressure', k: 'PPG', why: 'ppg', hideKey: 'pv', v: (m) => m.ppg,
    scale: [0, 25], ticks: [PPG_CUTS.amber, PPG_CUTS.red],
    st: ppgSev, s: (v) => PPG_WORDS[ppgSev(v)][0] },
  { id: 'pv', ...fromTile('pv'), group: 'pressure', k: 'Portal pressure', ks: 'Portal P', why: 'pv', v: (m) => m.pv, hideKey: 'pv',
    scale: [0, 35], ticks: [PV_CUTS.amber, PV_CUTS.red],
    st: pvSev, s: (v) => PV_WORDS[pvSev(v)] },
  // (MAP − IAP, the abdominal perfusion pressure: a number only. No guideline gives it a cut-off, so it has no tick, no colour and no verdict, and its sub-label is the formula: kidney-cuts.js.)
  { id: 'rpp', ...fromTile('rpp'), group: 'pressure', hideKey: 'model', k: 'Abdominal perfusion pressure', ks: 'APP', why: 'rpp', v: (m) => m.rpp,
    scale: [30, 100], ticks: [],
    st: () => 'none', s: () => 'MAP − IAP' },
  // Flow and velocity averaged over a few breaths (pvFlowMean, pvVelMean): breathing swings the
  // instantaneous velocity across the 16 cm/s cut-off even in a healthy patient.
  { id: 'pvflow', ...fromTile('pvFlow'), group: 'flow', k: 'Portal flow', ks: 'PV flow', why: 'pvFlow', v: (m) => m.pvFlowMean ?? m.pvFlow,
    scale: [-0.6, 2], ticks: [0, 0.9],
    st: (v, /** @type {TileMetrics} */ m) => (v < -0.02 ? 'critical' : Math.abs(vel(m)) < FLOW_CUTS.stasis ? 'danger' : v < 0.9 || Math.abs(vel(m)) < PV_SLOW ? 'caution' : 'ok'),
    s: (v, /** @type {TileMetrics} */ m) => (v < -0.02 ? 'Reversed' : Math.abs(vel(m)) < FLOW_CUTS.stasis ? 'Stasis' : v < 0.9 ? 'Reduced' : Math.abs(vel(m)) < PV_SLOW ? 'Slow' : 'Normal') },
  { id: 'liver', ...fromTile('liver'), group: 'flow', hideKey: 'model', k: 'Liver flow vs healthy', ks: 'Liver flow', why: 'sinFlow', v: (m) => m.liverPerfPct,
    scale: [0, 150], ticks: [55, 75],
    st: (v) => (v > 75 ? 'ok' : v > 55 ? 'caution' : 'danger'), s: (v) => (v > 75 ? 'Normal' : v > 55 ? 'Low' : 'Severe') },
  { id: 'shunt', ...fromTile('shunt'), group: 'flow', k: 'Portal blood shunted', why: 'shunt', hideKey: 'model', v: (m) => m.shuntFraction * 100,
    scale: [0, 100], ticks: [10, 30, 60],
    st: (v) => (v < 10 ? 'ok' : v < 30 ? 'caution' : v < 60 ? 'danger' : 'critical'), s: (v) => (v < 10 ? 'Minimal' : v < 30 ? 'Moderate' : v < 60 ? 'Large' : 'Most') },
  { id: 'varix', group: 'effects', k: 'Varix wall stress', ks: 'Varix', why: 'varix', hideKey: 'model', v: (m) => wallShare(m.varix) * 100, d: 0, u: '%', ux: ' of tear stress', title: 'Modeled esophageal variceal wall stress (Laplace: pressure × radius ÷ wall thickness; an educational index, not a measured quantity), as a % of the stress at which the model can tear the varix (its tear stress). ' + WALL_MEANING,
    scale: [0, 100], ticks: [40, 70, 90],
    st: (v, /** @type {TileMetrics} */ m) => (wallShare(m.varix) >= 0.9 ? 'critical' : wallShare(m.varix) >= 0.7 ? 'danger' : wallShare(m.varix) >= 0.4 || m.varix.d >= 5 ? 'caution' : 'ok'),
    // (past 100% the wall is past the model's tear stress: said as that, a risk and never a bleed; WALL_MEANING)
    s: (v, /** @type {TileMetrics} */ m) => (!m.varix.present ? 'None' : wallShare(m.varix) > 1 ? 'Past tear stress' : m.varix.redWale ? 'Red wale marks' : m.varix.grade.label),
    ss: (v, /** @type {TileMetrics} */ m) => (!m.varix.present ? 'None' : wallShare(m.varix) > 1 ? 'Past tear stress' : m.varix.redWale ? 'Red wale' : m.varix.grade.label) },
  { id: 'ascites', ...fromTile('asc'), group: 'effects', pane: 'abdomen', k: 'Ascites', why: 'ascites', v: (m) => m.ascites.volume / 1000,
    scale: [0, 8], ticks: [0.15, 1.5, 5],
    st: (v, /** @type {TileMetrics} */ m) => (m.ascites.grade === 0 ? 'ok' : m.ascites.grade === 1 ? 'caution' : 'danger'),
    s: (v, /** @type {TileMetrics} */ m) => (ascitesTrace(m.ascites) ? 'Trace' : ASCITES_WORDS[m.ascites.grade]) },
  { id: 'spleen', ...fromTile('spleen'), group: 'effects', k: 'Spleen', why: 'spleen', v: (m) => m.spleen.length,
    scale: [8, 22], ticks: [13],
    st: (v) => (v <= 13 ? 'ok' : v <= 16 ? 'caution' : 'danger'), s: (v) => (v <= 13 ? 'Normal' : 'Large') },
]);
export const GROUPS = [['pressure', 'Pressure'], ['flow', 'Flow'], ['effects', 'Consequences']];
