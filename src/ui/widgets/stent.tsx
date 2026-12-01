// TIPS stent test (docs/approved/card-controls.md, the cards-unify plan's step 6, 1 Dec 2026): the Tests card's TIPS view as a card. The face is the stent view you have there (the stent drawn
// to scale with its chart, Pressure or Velocity) and the T3 row as it reads; the back holds the stent, the view (Inside the stent, Tube vs patient, Compare) and what the stent shows.
// The card never changes size: the Inside view and the Compare table are laid in one room (the room is the taller of the two; the one not chosen is hidden, not removed), Tube vs patient
// is drawn into that room when chosen, and with no stent in the patient the same room says so (the figure under it eases its stent out, so nothing jumps when one is put in).
import type { ReactNode } from 'react';
import { latest } from '../../engine/index.ts';
import { useEngineAwake } from '../cards/CardBoundary.tsx';
import { useParamsTick } from '../action/params.ts';
import { StentTiles } from '../action/stent/StentPanel.tsx';
import { useMeasureLens } from '../charts/useMeasureLens.ts';
import { MEASURE_TABS } from '../../scene/lenses/measure.ts';
import { CompareView } from '../tests/ir/CompareView.tsx';
import { CurvesView } from '../tests/ir/CurvesView.tsx';
import { Figure } from '../tests/ir/TipsView.tsx';
import { stentsNow, type StentId } from '../tests/ir/store.ts';
import { DEFAULT_TUNE, useWidgets } from './store.ts';
import { Words, row } from './back-parts.tsx';
import { useTreat } from '../treat/store.ts';
import { runFeature } from '../shell/features.ts';

/** The empty card's action (rec 23): Treat opens on its procedures, where the TIPS is placed. */
function placeTips(): void {
  useTreat.getState().setTab('procs');
  if (!useTreat.getState().open) runFeature('treat', 'Treat');
}

type View = 'inside' | 'curves' | 'compare';
export const STENT_VIEWS: readonly (readonly [View, string])[] = [['inside', 'Inside the stent'], ['curves', 'Tube vs patient'], ['compare', 'Compare']];
const ROUTE: Record<StentId, string> = { TIPS: 'TIPS, RPV to RHV', DIPS: 'DIPS' };

/** The card's stent: the one its back chose while the patient has it, else the first the patient has (TIPS when none). */
function useStent(): { at: StentId; ids: StentId[]; view: View } {
  useParamsTick((s) => s.tick);
  const t = useWidgets((s) => s.tune.stent) ?? DEFAULT_TUNE.stent;
  const ids = stentsNow();
  return { at: ids.includes(t.stent) ? t.stent : ids[0] ?? 'TIPS', ids, view: t.view };
}

/** The lens tabs: what the stent and the figure show (the figure's one lens, scene/lenses/measure.ts). */
function Lens(): ReactNode {
  const [lens, setLens] = useMeasureLens();
  return (
    <div className="pressure-switch ir-lens wg-slens" role="group" aria-label="What the stent shows">
      {MEASURE_TABS.map(([k, name]) => <button key={k} type="button" className="ps-btn" data-lens={k} aria-pressed={lens === k} onClick={() => setLens(k)}>{name}</button>)}
    </div>
  );
}

export function StentPicture(): ReactNode {
  const { at, ids, view } = useStent();
  const [lens] = useMeasureLens();
  useEngineAwake((s) => {
    void s.frames;
    const m = latest.frame?.metrics as Record<string, { still?: boolean } | undefined> | undefined;
    return `${!!latest.frame}|${!!m?.[at === 'DIPS' ? 'dips' : 'tips']?.still}`;
  });
  // (before the model's first frame there is no stent to read or draw: the room says so, at its size; the gallery opens only after the boot, so this is never seen in use)
  const ready = !!latest.frame, m = latest.frame?.metrics as Record<string, { still?: boolean } | undefined> | undefined;
  const has = ready && ids.length > 0, still = !!m?.[at === 'DIPS' ? 'dips' : 'tips']?.still;
  return (
    <div className="dock-pane-host wg-stent" data-instrument="stent" data-has={has || undefined}>
      <Lens />
      <div className="wg-sroom">
        {ready ? (
          <>
            <div className="wg-slayer ir-tips" data-sub="inside" data-on={view === 'inside' || undefined} inert={view !== 'inside' || !has || undefined}>
              <div className="se-zone ir-zone"><Figure id={at} lens={lens} /><StentTiles id={at} /></div>
            </div>
            <div className="wg-slayer ir-tips" data-sub="compare" data-on={view === 'compare' || undefined} inert={view !== 'compare' || !has || undefined}>
              <CompareView which={at} />
            </div>
          </>
        ) : null}
        {view === 'curves' && has ? <div className="wg-slayer wg-sover ir-tips" data-sub="curves" data-on=""><CurvesView which={at} h={150} /></div> : null}
        <div className="wg-snone" data-on={has ? undefined : ''} inert={has || undefined}>
          <p>No TIPS in this patient.</p>
          <button type="button" className="btn primary sm" onClick={placeTips}>Place a TIPS</button>
        </div>
      </div>
      <p className="wg-sfoot">{has ? `${ROUTE[at]} · ${still ? 'no flow' : 'patent'}.` : 'No stent.'}</p>
    </div>
  );
}


/** The back (A1: a choice you set is on the card's back): the stent and the view. Pressure or Velocity is on the face only (rec 13: no choice twice). The View row's words go under its
 *  name where they do not fit beside it (rec 24: a 375 px phone), controls.css. */
export function StentBack(): ReactNode {
  const { at, ids, view } = useStent();
  const setTune = useWidgets((s) => s.setTune);
  const stents = (ids.length ? ids : ['TIPS' as StentId]).map((id) => [id, id] as const);
  return (
    <>
      {row('Stent', <Words label="Stent" items={stents} value={at} onPick={(id) => setTune('stent', { stent: id, view })} />)}
      {row('View', <Words label="View" items={STENT_VIEWS} value={view} onPick={(v) => setTune('stent', { stent: at, view: v })} />, true)}
    </>
  );
}
