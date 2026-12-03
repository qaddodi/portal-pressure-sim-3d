import { Chart } from '../Chart.tsx';
import { trialOf, fitWords, type Fit, type TrialPressure } from './model.ts';
import { trialFrame, pressureFrame } from './frame.ts';
import '../charts.css';

/** One landmark trial (tool kind 'trial', id), D1 (docs/approved/trial-card.md): Patients, Treatment, Outcome, each arm's share giant over its bar, the result,
 *  and (on a slide) whether the slide's patient would have qualified. The same drawing on every size; the trial's name is the card's own header (talk/tool-title.ts). */
export function TrialCard({ id, fit = null, head = true }: { id: string; fit?: Fit | null; head?: boolean }) {
  const t = trialOf(id);
  const deps = [id, fitWords(fit), head];
  if (!t) return null;
  return (
    <div className="pz-trial">
      <Chart tag="chart:trial" deps={deps} label={t.name} build={(c) => trialFrame(t, fit, c, { head })} />
    </div>
  );
}

/** The HVPG scale on its own (a beta-blocker slide with no trial under it): the slide's HVPG, the one before, the CSPH line and the percent fall. */
export function PressureCard({ pressure }: { pressure: TrialPressure }) {
  return (
    <div className="pz-trial">
      <Chart tag="chart:trial" deps={[pressure.from, pressure.to]} label="HVPG" build={(c) => pressureFrame(pressure, c)} />
    </div>
  );
}
