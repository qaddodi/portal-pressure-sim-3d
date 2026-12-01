// The Closest trial card's data (ClosestTrial.tsx): pure, so node judges it.
import { PRESETS } from '../../engine/hales/portal/scenario.js';
import type { RestList } from '../charts/trial/model.ts';
import { TRIAL_IDS, chipsOf, closestOf, historyOf, patientFacts, rowReason, sortTrials, type Placed } from '../trials/trials-model.ts';

/** The trial closest to this patient and its fit, or null when none is near; and the lines that fill the card's room under it: the trials next closest with why, or,
 *  with none near, what the trials need that this patient lacks, the most common need first (the Trials pane's own reasons, trials-model.ts rowReason and chipsOf). */
export function closestTrial(m: Record<string, unknown> | null, params: unknown, presetId: string | null | undefined): { near: Placed | null; rest: RestList | null } {
  const facts = patientFacts(m, params);
  const preset = (PRESETS as { id: string; facts?: { decompensated?: boolean } }[]).find((x) => x.id === presetId);
  const groups = sortTrials(TRIAL_IDS, m, params, facts, historyOf(preset?.facts));
  const s = closestOf(groups), near = s.closest[0] ?? null;
  const share = ({ fit }: Placed) => (fit.of ? fit.met / fit.of : 0);
  if (near) {
    const next = [...s.closest.slice(1), ...s.also, ...[...s.no].sort((a, b) => share(b) - share(a))];
    return { near, rest: { title: 'Next closest', rows: next.map((p) => ({ head: p.t.name, why: rowReason(p.t, p.fit) })) } };
  }
  const rows = chipsOf(groups.no).map((c) => ({ head: `Needs ${c.label.charAt(0).toLowerCase()}${c.label.slice(1)}`, names: c.ids.map((id) => groups.no.find((p) => p.t.id === id)!.t.name) }));
  if (groups.unknown.length) rows.push({ head: 'Needs history the model lacks', names: groups.unknown.map((p) => p.t.name) });
  return { near: null, rest: rows.length ? { title: 'What the trials need', rows } : null };
}

