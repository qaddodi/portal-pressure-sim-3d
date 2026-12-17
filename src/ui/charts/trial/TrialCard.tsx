import { Chart } from '../Chart.tsx';
import { trialOf, fitWords, type Fit, type TrialPressure } from './model.ts';
import { trialFrame, pressureFrame, pairFrame } from './frame.ts';
import { pairOf, pairWords, type PairOpts } from './pair.ts';
import '../charts.css';

/** One landmark trial (tool kind 'trial', id), D1 (docs/approved/trial-card.md): Patients, Treatment, Outcome, each arm's share giant over its bar, the result,
 *  and (on a slide) whether the slide's patient would have qualified. The same drawing on every size; the trial's name is the card's own header (talk/tool-title.ts). */
export function TrialCard({ id, fit = null, head = true, only }: { id: string; fit?: Fit | null; head?: boolean; only?: 'who' | 'result' }) {
  const t = trialOf(id);
  const deps = [id, fitWords(fit), head, only];
  if (!t) return null;
  return (
    <div className="pz-trial">
      <Chart tag="chart:trial" deps={deps} label={t.name} build={(c) => trialFrame(t, fit, c, { head, only })} />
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

/** Two trials side by side in the same rows (tool kind 'trialpair', ids): who, what was given, what was counted, what was found, and any rows the slide adds. The card's header names both. */
export function TrialPairCard({ ids, ask, rows }: { ids: unknown } & PairOpts) {
  const p = pairOf(ids);
  if (!p) return null;
  const opts: PairOpts = { ask, rows };
  return (
    <div className="pz-trial">
      <Chart tag="chart:trial" deps={[p[0].id, p[1].id, ask, JSON.stringify(rows ?? [])]} label={pairWords(p[0], p[1], opts)} build={(c) => pairFrame(p[0], p[1], c, opts)} />
    </div>
  );
}
