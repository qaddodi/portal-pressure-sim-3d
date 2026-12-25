// @ts-check

// The guideline path card's algorithms (the first two; since 7 Nov 2026 every one is a module in path-algos/, this file is their registry) and the patient's place on them (7 Nov 2026, Mohammad's pick: the whole chart on a Mac or
// an iPad held sideways, the map and a reading on a phone; mocks at artifact QxXCFjXnD8dSki5UWgYWxG and G8n2ujW8wXL8sVxXpmygqx).
// Plain data and plain functions, no page: tool-path.js draws them, tests/path-card.test.js holds them.
// A module's kind is 'tree' (a flowchart: tree, lit, mapWords) or, since 7 Nov 2026, 'score' (a score card or a checklist), 'grid' or 'ladder'
// (path-cards.js); those have no tree, and lit(p) gives the ids of the answers lit (a 'root' and, e.g., 'sg:1', 'z2', 'cell:yes|abs', 's:2').
//
// Checked on the PDFs in guidelines/ (Baveno VIII, J Hepatol 2026):
//   first visit  Fig. 1 and 1.3, 1.14 to 1.17, 1.19: LSM <10 kPa rules cACLD out; LSM ≤15 kPa with platelets ≥150K rules CSPH out;
//                LSM ≥25 kPa rules CSPH in (viral, alcohol, non-obese MASLD); between, or with platelets <150, is the indeterminate zone, where an
//                ANTICIPATE (ANTICIPATE-NASH at a BMI ≥30) or NICER probability ≥75%, or an SSM >55 kPa rules CSPH in (the figure prints
//                ≥55; the statement, 1.16c, and SSM_CUTS use >55). With nothing ruling it in: repeat the tests at 12 months or add SSM, and
//                a patient who cannot take a beta-blocker has the screening scope unless LSM <20 kPa with platelets ≥150, or SSM <40 kPa.
//   acute bleed  Fig. 3 and 5.4, 5.16, 5.18, 5.20, 5.31, 5.35 to 5.37, 5.39 to 5.41: a bleed from an oesophageal varix or GOV1 is banded;
//                controlled, a preemptive TIPS within 72 h (ideally 24) for Child–Pugh C 10–13, or B 8–9 with active bleeding at endoscopy,
//                or HVPG ≥20 mmHg, with age <75, creatinine <3 mg/dL and no heart failure; otherwise carvedilol with banding every 2–4
//                weeks. Not controlled: a covered stent as a bridge, then salvage TIPS. GOV2 or IGV1: two phases in parallel, the acute one
//                (EUS-guided coil with cyanoacrylate, else cyanoacrylate) and the definitive one, TIPS ± embolisation as soon as possible
//                for Child–Pugh C <14 with the same age, creatinine and heart conditions, else other options after a team discussion.
// Not in the model, so a slide states them as the case's own facts: the ANTICIPATE probability, a BMI, the Child–Pugh score, active
// bleeding at endoscopy, whether banding controlled the bleed, and fitness for TIPS.

import first from './algos/first-visit.generated.js';
import bleed from './algos/bleed.generated.js';
import gastric from './algos/gastric.generated.js';
import ascites from './algos/ascites.generated.js';
import stopcarv from './algos/stopcarv.generated.js';
import holdcarv from './algos/holdcarv.generated.js';
import secprop from './algos/secprop.generated.js';
import psvdscope from './algos/psvdscope.generated.js';
import pvtocc from './algos/pvtocc.generated.js';
import pvtdur from './algos/pvtdur.generated.js';
import psvdscore from './algos/psvdscore.generated.js';
import recomp from './algos/recomp.generated.js';
import pvtgrid from './algos/pvtgrid.generated.js';
import ladder from './algos/ladder.generated.js';
import { leavesOf, cpClass } from './algos/helpers.generated.js';

/** @import { Algo, Patient, Tiled, Tool, Fp, Shown } from './types.d.ts' */

/** Every algorithm by the name a slide gives (tool { kind: 'path', of }): its module (path-algos/<id>.js, the contract in each file's shape). */
const MODULES = [first, bleed, gastric, ascites, stopcarv, holdcarv, secprop, psvdscope, pvtocc, pvtdur, psvdscore, recomp, pvtgrid, ladder];
export const ALGOS = /** @type {Record<string, Algo>} */ (Object.fromEntries(MODULES.map((a) => [a.id, a])));
export const DEFAULT_OF = 'first-visit';
/** The algorithm a tool names (an unknown name is the first-visit chart). */
export const algoOf = (/** @type {string | undefined} */ of) => ALGOS[/** @type {string} */ (of)] || ALGOS[DEFAULT_OF];
export const knownOf = (/** @type {string | undefined} */ of) => (ALGOS[/** @type {string} */ (of)] ? /** @type {string} */ (of) : DEFAULT_OF);

export const BLEED = bleed.tree;
export { leavesOf, cpClass };
/** The short name in a slide's tab. */
const SHORT = /** @type {Record<string, string>} */ ({
  'first-visit': 'First-visit path', bleed: 'Bleed path', gastric: 'Gastric bleed path', ascites: 'Ascites path',
  stopcarv: 'Stop carvedilol?', holdcarv: 'Hold carvedilol?', secprop: 'Rebleeding path',
  psvdscope: 'PSVD endoscopy?', pvtocc: 'PVT occlusion', pvtdur: 'PVT duration', psvdscore: 'PSVD score', recomp: 'Recompensated?', pvtgrid: 'PVT anticoagulation', ladder: 'Cirrhosis stages' });
/** What the card needs of an algorithm by name: its tree, the pill's words, the foot, the screen-reader name. A kind that is not a tree ('score' | 'grid' | 'ladder')
 *  has no tree: the card draws its own rows, zones, cells or steps (algo, path-cards.js). */
export const PATHS = Object.fromEntries(Object.values(ALGOS).map((a) => [a.id, { tree: a.tree, algo: a, kick: a.source, foot: a.cite, label: a.label, short: SHORT[a.id] || a.label, kind: a.kind }]));
/** Whether an algorithm is a chart of nodes (kind 'tree'); the other kinds are drawn by path-cards.js. */
/** Whether the patient moves with the live model (a slider, a button) while the card is up: the card then keeps room for every outcome; else it is sized for the slide's own. */
export const isLive = (/** @type {string | undefined} */ of, /** @type {{ live?: unknown } | null | undefined} */ patient) =>
  algoOf(of).live === true || patient?.live === true;   // (a patient that reads the model, the gallery's ascites and clot paths, is live: its card keeps room for every outcome)
/** The words under each node of the phone's map (one or two short lines). */
export const mapWordsOf = (/** @type {string} */ of, /** @type {string} */ id) => algoOf(of).mapWords?.[id] || null;

export const litOf = (/** @type {string} */ of, /** @type {Patient} */ p) => algoOf(of).lit?.(p) ?? new Set(['root']);
export const litBleed = bleed.lit;
/** The outcome a lit set ends in: the leaf the phone's reading is written for. */
export const outcomeOf = (/** @type {string} */ of, /** @type {Set<string>} */ L) => algoOf(of).outcomeOf?.(L) ?? null;
export const OUTCOMES = Object.fromEntries(Object.values(ALGOS).map((a) => [a.id, a.outcomes || []]));
/** The phone's reading for one outcome: { head, tone, stmt, why, next }, in words, from the patient's own numbers. */
export const readingFor = (/** @type {string} */ of, /** @type {string} */ key, /** @type {Patient} */ p) => algoOf(of).reading?.(key, p) ?? null;
/** The patient's numbers as a short list of words ('LSM 31 kPa', 'Child–Pugh C11'), for the card's header (tiled: the tile keys the card's header row already shows, whose readings the list leaves out). */
/** @type {(of: string, p: Patient, tiled?: Tiled) => string[]} */
export const chipsOf = (of, p, tiled) => algoOf(of).chips?.(p, tiled) || [];
/** The patient a slide's tool names: the slide's own facts (tool.patient), over which the live model's readings go where it has them. */
export const patientFor = (/** @type {{ of?: string, patient?: unknown } | null | undefined} */ t, /** @type {Fp | null | undefined} */ fp,
  /** @type {Shown} */ shown = (k, v) => v) => algoOf(t?.of).patientFor(/** @type {Tool<Patient>} */ (t), fp, shown);
/** The longest patient each algorithm can print (every chip, the widest numbers), so a card reserves room for any patient: it never changes size. */
export const WORST = Object.fromEntries(Object.values(ALGOS).map((a) => [a.id, a.worst]));
