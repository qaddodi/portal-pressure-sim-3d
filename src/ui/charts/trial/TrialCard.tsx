import { Chart } from '../Chart.tsx';
import { trialOf, fitWords, type Fit, type TrialPressure } from './model.ts';
import { trialFrame, pressureFrame } from './frame.ts';
import { useUi } from '../../ui-store.ts';
import '../charts.css';

/** One landmark trial (tool kind 'trial', id): arms and their shares, the trial's own effect, and (on a slide) whether the slide's patient fits it. */
export function TrialCard({ id, fit = null, head = true, pressure = null, compact }: { id: string; fit?: Fit | null; head?: boolean; pressure?: TrialPressure | null;
  /** the phone's short layout, which leaves the trial's name to the slide's title; absent: on a phone with a head.
   *  A card with no slide title (the widget's Closest trial) says false. */
  compact?: boolean;
}) {
  const t = trialOf(id);
  const phoneNow = useUi((s) => s.device === 'phone-portrait' || s.device === 'phone-landscape');
  const phone = compact ?? (head && phoneNow);
  const deps = [id, fitWords(fit), head, phone, pressure?.from ?? null, pressure?.to ?? null];
  if (!t) return null;
  return (
    <div className="pz-trial">
      <Chart tag="chart:trial" deps={deps} label={t.name} build={(c) => trialFrame(t, fit, c, { head, compact: phone, pressure })} />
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
