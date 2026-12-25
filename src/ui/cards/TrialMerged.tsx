import type { Trial, Fit } from '../charts/trial/model.ts';
import { fitWords } from '../charts/trial/model.ts';
import { armRows, sourceLine } from './trial-merge.ts';
import { ICON_STROKE } from '../shell/icon-paths.ts';

/** The trial inside its question card (mock 45): the paper, each arm's share at full size over its bar, the people behind it, what was counted and the result. Plain boxes, no canvas. */
export function TrialTop({ t }: { t: Trial }) {
  return (
    <div className="pz-tm">
      <p className="pz-tm-head"><b>{t.name}</b><span>{sourceLine(t)}</span></p>
      <div className="pz-tm-arms">
        {armRows(t).map((a) => (
          <div key={a.label} className="pz-tm-arm" data-side={a.side}>
            <span className="pz-tm-lab">{a.label}</span>
            <b className="pz-tm-pct">{a.rate}</b>
            <i className="pz-tm-bar" style={{ ['--w' as string]: `${a.w}%` }} />
            {a.of ? <small className="pz-tm-of">{a.of}</small> : null}
          </div>
        ))}
      </div>
      <p className="pz-tm-out">{t.card.outcome}</p>
      <p className="pz-tm-res">{t.card.result}</p>
    </div>
  );
}

/** The line about the slide's patient, with its ring (the data card's own words). */
export function TrialFit({ fit }: { fit: Fit | null }) {
  const w = fitWords(fit);
  if (!w) return null;
  return (
    <p className="pz-tm-fit" data-verdict={fit!.verdict}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" />
        <path d={fit!.verdict === 'no' ? 'M9 9l6 6M15 9l-6 6' : 'M8 12.4l2.6 2.6L16 9.4'} />
      </svg>
      <span>{w}</span>
    </p>
  );
}
