// @ts-check

// Each runner's own results as a Run report (src/ui/report/run.js): one adapter per tool, so the shapes the tools keep (a Sweep's results, a Phone check's rows, a deck sweep's
// slide visits) stay theirs and the report every tool ends with is one. Pure: handed data, returns a run.
import { fromProblem, fromGroup, fromWalkFlag, finding } from './finding.js';
import { buildRun } from './run.js';

const secs = (/** @type {number} */ ms) => `${Math.round(ms / 1000)} s`;

/**
 * The Check button's problems ({ kind, text, where? }) on the screen in hand.
 * @param {Problem[]} problems
 * @param {{ size?: string, look?: string, title?: string, at?: string }} [where]
 */
export function checkRun(problems, where = {}) {
  return buildRun({ tool: 'check', device: { screen: where.size }, scope: { look: where.look, title: where.title }, started: where.at,
    findings: problems.map((p) => fromProblem(p, { look: where.look, device: where.size })) });
}

/** @typedef {{ kind: string, text: string, where?: string }} Problem */

/**
 * A gallery Sweep's results ([{ id, look, ok, lost, settled, problems, errors, error, ms }]) and its summary.
 * @param {{ results?: { id?: string, look?: string, ok?: boolean, lost?: boolean, settled?: boolean, problems?: Problem[], errors?: number, error?: string, ms?: number }[],
 *   summary?: { planned?: number, peakMB?: number, errors?: number, specimens?: number, opens?: number }, spec?: { looks?: string[], family?: string, section?: string },
 *   size?: string|null, ms?: number, stoppedEarly?: boolean, tooMany?: boolean, kills?: number, unknown?: string[], at?: string }} [parts]
 */
export function sweepRun({ results = [], summary = {}, spec = {}, size = null, ms = 0, stoppedEarly = false, tooMany = false, kills = 0, unknown = [], at = '' } = {}) {
  const f = [];
  for (const r of results) {
    const scope = { specimen: r.id, look: r.look, device: size };
    for (const p of r.problems || []) f.push(fromProblem(p, scope));
    if (r.lost) f.push(finding({ rule: 'sweep-lost', what: 'lost to a reload (the tab was ended while this was open)', scope }));
    else if (!r.ok) f.push(finding({ rule: 'sweep-open', what: `did not open: ${r.error || 'no reason given'}`, scope }));
    else if (!r.settled) f.push(finding({ rule: 'sweep-unsettled', sev: 'warn', what: `cards or camera still moving after ${secs(r.ms || 0)}`, scope }));
    if ((r.errors ?? 0) > 0) f.push(finding({ rule: 'sweep-errors', sev: 'warn', what: `${r.errors} error${r.errors === 1 ? '' : 's'} counted while open (pps.caught)`, scope }));
  }
  const notes = [];
  if (stoppedEarly) notes.push(`stopped early: ${results.length} of ${summary.planned ?? '?'} opens done`);
  if (tooMany) notes.push(`stopped after ${kills} reloads (the browser ended the tab)`);
  return buildRun({ tool: 'sweep', device: { screen: size }, scope: { looks: (spec.looks || []).join(','), family: spec.family, section: spec.section }, started: at, ms,
    findings: f, health: { peakMB: summary.peakMB, errors: summary.errors, specimens: summary.specimens, opens: summary.opens }, notes, missing: unknown.length ? [`not in the catalog: ${unknown.join(', ')}`] : [] });
}

/**
 * The Phone check: its rows (each with `flags`), its grouped fit and self-check problems, the tab kills, and what did not get walked.
 * @param {{ rows?: { journey?: string, label?: string, flags?: { kind: string, sev: string, text: string }[] }[],
 *   problems?: { kind: string, text: string, owner?: string, n: number, first?: string }[], killed?: { i: number, label: string, journey?: string }[], dropped?: string[],
 *   summary?: { peakMb?: number, envelopeMb?: number, errors?: number }, info?: { device?: string, look?: string, build?: string, rate?: number }, ms?: number, at?: string }} [parts]
 */
export function walkRun({ rows = [], problems = [], killed = [], dropped = [], summary = {}, info = {}, ms = 0, at = '' } = {}) {
  const f = [];
  const device = info.device || undefined;
  for (const g of problems) f.push(fromGroup(g, { device, look: info.look }));
  for (const r of rows) for (const fl of r.flags || []) f.push(fromWalkFlag(fl, { step: `${r.journey} > ${r.label}`, device, look: info.look }));
  for (const k of killed) f.push(finding({ rule: 'walk-tab-ended', what: `the browser ended the tab on step ${k.i + 1}: ${k.label}`, scope: { step: `${k.journey} > ${k.label}`, device, look: info.look } }));
  const notes = [];
  if (dropped.length) notes.push(`${dropped.length} path${dropped.length === 1 ? '' : 's'} not walked: ${dropped.join(', ')}`);
  return buildRun({ tool: 'phone-check', build: { commit: info.build }, device: { name: device, rate: info.rate }, scope: { look: info.look, steps: rows.length }, started: at, ms, findings: f,
    health: { peakMB: summary.peakMb, envelopeMB: summary.envelopeMb, errors: summary.errors }, notes });
}

