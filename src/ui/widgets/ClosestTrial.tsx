// The Closest trial card (owner's pick T1, 1 Dec 2026, docs/approved/widget-cards.md): the slide's trial card (charts/trial/TrialCard.tsx) for the one landmark trial closest to the patient on
// screen, by the Trials list's own sort (trials/trials-model.ts sortTrials and closestOf, read as the Tests Trials pane reads them: the newest frame's metrics, the patient's settings and the
// preset's history), with whether the patient fits it. Read in only when the card is first shown (instruments.tsx), as the Trials pane is.
import { useMemo, type ReactNode } from 'react';
import { latest, patient, useEngine } from '../../engine/index.ts';
import { NoTrialCard, TrialCard } from '../charts/trial/TrialCard.tsx';
import { TRIAL_IDS } from '../trials/trials-model.ts';
import { closestTrial } from './closest-trial.ts';

export default function ClosestTrial(): ReactNode {
  // (read again when the patient's numbers change, as the Trials pane does: the HVPG, the preset)
  const hvpg = useEngine((s) => s.hvpg);
  const presetId = useEngine((s) => s.presetId);
  const m = (latest.frame?.metrics ?? null) as Record<string, unknown> | null;
  const params = patient.params;
  const { near, rest } = useMemo(() => closestTrial(m, params, presetId), [hvpg, presetId, params]);  // eslint-disable-line react-hooks/exhaustive-deps
  // (the full layout on every screen: a slide's phone card drops the trial's name because the slide's title carries it, and this card's title does not)
  // (it stands at the tallest any trial can need on this screen, so it never grows when another trial becomes closest)
  // (no trial near, a healthy patient: the card says so and what would bring one near, at the same height; owner, 1 Dec 3:21 PM)
  // (the room the fixed height leaves is filled with the next closest trials, or what the trials need: never a big empty box; 1 Dec)
  return near ? <TrialCard id={near.t.id} fit={near.fit} head compact={false} tallestOf={TRIAL_IDS} rest={rest} /> : <NoTrialCard ids={TRIAL_IDS} rest={rest} />;
}
