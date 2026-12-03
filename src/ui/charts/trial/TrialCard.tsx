import { Chart } from '../Chart.tsx';
import { trialOf, fitWords, type Fit, type TrialPressure } from './model.ts';
import { trialFrame, pressureFrame } from './frame.ts';
import { useUi } from '../../ui-store.ts';
import '../charts.css';

/** One landmark trial (tool kind 'trial', id): arms and their shares, the trial's own effect, and (on a slide) whether the slide's patient fits it. */
export function TrialCard({ id, fit = null, head = true, pressure = null }: { id: string; fit?: Fit | null; head?: boolean; pressure?: TrialPressure | null }) {
  const t = trialOf(id);
  const phoneNow = useUi((s) => s.device === 'phone-portrait' || s.device === 'phone-landscape');
  // (the trial's name is the card's own header on every size, talk/tool-title.ts, so the drawing never repeats it; the phone's short layout also drops the bars)
  const phone = head && phoneNow;
  const deps = [id, fitWords(fit), head, phone, pressure?.from ?? null, pressure?.to ?? null];
  if (!t) return null;
  return (
    <div className="pz-trial">
      <Chart tag="chart:trial" deps={deps} label={t.name} build={(c) => trialFrame(t, fit, c, { head, compact: phone, pressure, name: false })} />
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
