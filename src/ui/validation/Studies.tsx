// The model against published studies. Read in only when its dialog opens: the ledger is not boot weight.
import { useState } from 'react';
import { Seg } from '../surface/Seg.tsx';
import { ViewSwap } from '../surface/ViewSwap.tsx';
import { AREAS, ROWS, WAYS, WRONG } from './data.ts';
import {
  EXPECT, inGroup, num, publishedWords, scale, tally, toneOf, verdict, withUnit, type Group, type Row, type StudyRef, type Way,
} from './words.ts';
import './studies.css';

const Study = ({ s }: { s: StudyRef }) => (s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a> : <>{s.name}</>);

/** The published band, its average and the model's mark on one line. The words beside it say the same, so it is hidden from a screen reader. */
function Bar({ r }: { r: Row }) {
  const s = scale(r);
  if (!s) return null;
  const at = (v: number) => `${v}%`;
  return (
    <svg className="st-bar" aria-hidden="true" focusable="false">
      <line className="st-axis" x1="0" x2="100%" y1="50%" y2="50%" />
      <rect className="st-band" x={at(s.lo)} width={at(Math.max(s.hi - s.lo, 0.6))} y="20%" height="60%" rx="3" />
      {s.zero != null && <line className="st-zero" x1={at(s.zero)} x2={at(s.zero)} y1="10%" y2="90%" />}
      {s.mean != null && <line className="st-mean" x1={at(s.mean)} x2={at(s.mean)} y1="15%" y2="85%" />}
      <circle className={`st-model ${toneOf(r.status)}`} cx={at(s.model)} cy="50%" r="6" />
    </svg>
  );
}

function Comparison({ r }: { r: Row }) {
  const who = [r.patient, r.how, r.note].filter(Boolean).join(' · ');
  return (
    <li className="st-row">
      <div className="st-what">
        <b>{r.reading}</b>
        <span className="st-small">{who}</span>
      </div>
      <span className={`st-verdict ${toneOf(r.status)}`}>{verdict(r)}</span>
      <div className="st-nums">
        <Bar r={r} />
        <div className="st-pair">
          <span>Model <b>{r.model == null ? 'no reading' : withUnit(num(r.model, r.change), r.unit)}</b></span>
          <span>Published {publishedWords(r)}</span>
        </div>
      </div>
      <span className="st-small st-study"><Study s={r.study} />{r.fit ? `, ${r.fit}` : ''}{r.accepted ? ', a known gap' : ''}</span>
    </li>
  );
}

function Ways() {
  return (
    <section data-sec="ways">
      <h3>Which way things move</h3>
      <p>{WAYS.total.toLocaleString('en-US')} checks that a change moves a reading the right way. {WAYS.ok} do, {WAYS.wrong} move the wrong way
        and {WAYS.unjudged} have no agreed direction.</p>
      <ul className="st-list">
        {WRONG.map((w) => (
          <li className="st-row st-way" key={w.id}>
            <div className="st-what"><b>{w.reading}</b><span className="st-small">{w.how} · {w.patient}</span></div>
            <span className="st-verdict out">{EXPECT[w.expect]}</span>
            <span className="st-nums">Model <b>{w.delta == null ? 'no reading' : withUnit(num(w.delta, true), w.unit)}</b></span>
            <span className="st-small st-study">
              {[...new Map(w.studies.map((s) => [s.name, s])).values()].map((s, i) => <span key={s.name}>{i ? ', ' : ''}<Study s={s} /></span>)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Studies() {
  const [group, setGroup] = useState<Group>('outside');
  const t = tally(ROWS);
  const shown = ROWS.filter((r) => inGroup(r, group));
  return (
    <div className="st">
      <p>{ROWS.length} comparisons with published human studies. {t.ok} fall inside the published range, {t.near} are near it, {t.out} are outside
        and {t.none} are not judged.</p>
      <p className="sub">The model is one typical patient. Some of these studies were also used to fit it, so these counts are not a measure of accuracy.</p>
      <Seg<Group> label="Which comparisons" value={group} onChange={setGroup} className="st-seg" options={[
        { value: 'outside', label: `Outside ${t.out}` }, { value: 'near', label: `Near ${t.near}` },
        { value: 'inside', label: `Inside ${t.ok}` }, { value: 'all', label: `All ${ROWS.length}` },
      ]} />
      <p className="sub">Gray band: where the model should fall. Black line: the published average. Colored mark: the model. A dashed line is no change.</p>
      <ViewSwap view={group}>
        <div>
          {AREAS.map((a) => {
            const rows = shown.filter((r) => r.area === a);
            return rows.length ? <section key={a}><h3>{a}</h3><ul className="st-list">{rows.map((r) => <Comparison key={r.id} r={r} />)}</ul></section> : null;
          })}
        </div>
      </ViewSwap>
      <Ways />
    </div>
  );
}
