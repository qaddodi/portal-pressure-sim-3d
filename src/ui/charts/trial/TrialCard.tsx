import { Chart } from '../Chart.tsx';
import { trialOf, fitWords, type Fit, type RestList, type TrialPressure } from './model.ts';
import { trialFrame, trialFrameAtTallest, noTrialFrame, pressureFrame } from './frame.ts';
import { useUi } from '../../ui-store.ts';
import '../charts.css';

/** One landmark trial (tool kind 'trial', id): arms and their shares, the trial's own effect, and (on a slide) whether the slide's patient fits it. */
export function TrialCard({ id, fit = null, head = true, pressure = null, compact, tallestOf, rest = null }: { id: string; fit?: Fit | null; head?: boolean; pressure?: TrialPressure | null;
  /** stand at the tallest any of these trials can need, so the card never grows when it shows another (the widget's Closest trial); its fit line is the short one */
  tallestOf?: readonly string[];
  /** the trials next closest, filling the room the fixed height leaves */
  rest?: RestList | null;
  /** the phone's short layout, which leaves the trial's name to the slide's title; absent: on a phone with a head.
   *  A card with no slide title (the widget's Closest trial) says false. */
  compact?: boolean;
}) {
  const t = trialOf(id);
  const phoneNow = useUi((s) => s.device === 'phone-portrait' || s.device === 'phone-landscape');
  const phone = compact ?? (head && phoneNow);
  const deps = [id, fitWords(fit), head, phone, pressure?.from ?? null, pressure?.to ?? null, restKey(rest)];
  if (!t) return null;
  return (
    <div className="pz-trial">
      <Chart tag="chart:trial" deps={deps} label={t.name} build={(c) => {
        const o = { head, compact: phone, pressure };
        return tallestOf ? trialFrameAtTallest(t, fit, c, tallestOf, { ...o, shortFit: true, rest }) : trialFrame(t, fit, c, o);
      }} />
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

/** The Closest trial card when no trial is near: says so and what would bring one near, at the height a trial's card takes (`ids`: the trials it would show). */
export function NoTrialCard({ ids, rest = null }: { ids: readonly string[]; rest?: RestList | null }) {
  return (
    <div className="pz-trial">
      <Chart tag="chart:trial" deps={['none', ids.length, restKey(rest)]} label="No trial is close to this patient yet"
        build={(c) => noTrialFrame(c, ids, { head: true, compact: false, shortFit: true }, rest)} />
    </div>
  );
}

const restKey = (r: RestList | null | undefined) => (r ? `${r.title}|${r.rows.map((x) => `${x.head}:${x.why ?? ''}:${x.names?.length ?? 0}`).join('|')}` : '');
