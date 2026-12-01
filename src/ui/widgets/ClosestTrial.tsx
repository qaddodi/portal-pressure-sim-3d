// The Closest trial card (owner's pick T1, 1 Dec 2026, docs/approved/widget-cards.md): the slide's trial card (charts/trial/TrialCard.tsx) for the one landmark trial closest to the patient on
// screen, by the Trials list's own sort (trials/trials-model.ts sortTrials and closestOf, read as the Tests Trials pane reads them: the newest frame's metrics, the patient's settings and the
// preset's history), with whether the patient fits it. Read in only when the card is first shown (instruments.tsx), as the Trials pane is.
import { useMemo, type ReactNode } from 'react';
import { latest, patient, useEngine } from '../../engine/index.ts';
import { PRESETS } from '../../engine/hales/portal/scenario.js';
import { TrialCard } from '../charts/trial/TrialCard.tsx';
import { TRIAL_IDS, closestOf, historyOf, patientFacts, sortTrials } from '../trials/trials-model.ts';

/** The trial closest to this patient and its fit, or null when no trial is near (every trial needs history the model lacks, or none fits). */
export function closestTrial(m: Record<string, unknown> | null, params: unknown, presetId: string | null | undefined) {
  const facts = patientFacts(m, params);
  const preset = (PRESETS as { id: string; facts?: { decompensated?: boolean } }[]).find((x) => x.id === presetId);
  return closestOf(sortTrials(TRIAL_IDS, m, params, facts, historyOf(preset?.facts))).closest[0] ?? null;
}

/** What the card says when no landmark trial is near the patient on screen. */
export const NO_TRIAL = 'No landmark trial enrolled a patient like this one. The trials studied cirrhosis with portal hypertension; pick such a patient to see the closest.';

export default function ClosestTrial(): ReactNode {
  // (read again when the patient's numbers change, as the Trials pane does: the HVPG, the preset)
  const hvpg = useEngine((s) => s.hvpg);
  const presetId = useEngine((s) => s.presetId);
  const m = (latest.frame?.metrics ?? null) as Record<string, unknown> | null;
  const params = patient.params;
  const near = useMemo(() => closestTrial(m, params, presetId), [hvpg, presetId, params]);  // eslint-disable-line react-hooks/exhaustive-deps
  // (the full layout on every screen: a slide's phone card drops the trial's name because the slide's title carries it, and this card's title does not)
  // (no trial near this patient, a healthy liver for one: a plain line says so, never an empty card; owner, 1 Dec 3:21 PM: "closest trial is just empty; shouldn't be")
  return near ? <TrialCard id={near.t.id} fit={near.fit} head compact={false} /> : <p className="wg-none">{NO_TRIAL}</p>;
}
