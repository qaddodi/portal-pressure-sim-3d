import { useMemo } from 'react';
import { Arrow, withArrows } from '../../cards/TableCard.tsx';
import type { Fp } from '../../talk/table-model.ts';
import { runFeature } from '../../shell/features.ts';
import { LEGEND, NOT_PINNED, PIN_WORDS, responseLine, thenNow } from './model.ts';
import '../charts.css';

/** The approved arrow table between the pinned moment and now (docs/approved/widget-cards.md, Then and now). */
export function ThenNowCard({ then, now, thenName, nowName }: { then: Fp | null; now: Fp | null; thenName: string; nowName: string }) {
  const t = useMemo(() => thenNow(then, now, thenName, nowName), [then, now, thenName, nowName]);
  const line = useMemo(() => responseLine(then, now), [then, now]);
  return (
    <div className="pz-thennow">
      <div className="pz-table">
        <table>
          <thead><tr><th scope="col"><span className="sr-only">Moment</span></th>{t.heads.map((h) => <th key={h} scope="col" className="num"><span>{h}</span></th>)}</tr></thead>
          <tbody>
            {t.model.rows.map((r) => (
              <tr key={r.key}>
                <th scope="row"><span className="tn">{r.title}</span></th>
                {r.cells.map((c) => c.kind === 'ref' || c.kind === 'blank' || c.kind === 'pend'
                  ? <td key={c.k} className="num ref" title={c.sr}>{c.kind === 'ref' || r.ref ? c.text : <span className="pz-nm" aria-hidden="true" />}<span className="sr-only">{c.sr}</span></td>
                  : <td key={c.k} className={`num dir${c.arrow === 0 ? ' zero' : ''}`} data-eff={c.eff ?? undefined} title={c.text}><Arrow n={c.arrow} /><span className="sr-only">{c.sr}</span></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* (both lines stand in one place, one of them hidden: the card is as tall as the longer, so pinning a moment never changes its height) */}
      <p className="pz-foot pz-tn-foot">
        <span data-on={t.then ? '1' : '0'} aria-hidden={!t.then}>{withArrows(LEGEND)}</span>
        <span data-on={t.then ? '0' : '1'} aria-hidden={t.then} inert={t.then || undefined}>{NOT_PINNED}{' '}
          <button type="button" className="link" onClick={() => { runFeature('compare', 'Compare'); }}>{PIN_WORDS}</button></span>
      </p>
      {/* (the room for the response line is always kept, a line high: a change that answers "did it work?" fills it and the card never grows) */}
      <p className="pz-foot pz-tn-resp" data-on={line ? '1' : '0'} aria-hidden={!line}>{line ?? '\u00a0'}</p>
    </div>
  );
}
