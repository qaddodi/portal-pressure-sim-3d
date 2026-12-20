// The Differences table (the panel that holds it is compare/DifferencesSheet.tsx, in the sheets' chunk). Its layout is built once; the model's numbers are slots written in place
// every half second while it is open (live/live.ts; 19 Dec review E-16), so a tick that moves no printed number touches nothing.
import { useEffect, useRef, useState } from 'react';
import { Button } from '../surface/Button.tsx';
import { useShell } from '../shell/store.ts';
import { useEngine, latest, patient } from '../../engine/index.ts';
import { clock } from '../../clock/frame.ts';
import { useCompare } from './store.ts';
import { CMP, comparing, thenKicker } from './words.ts';
import { describe, diffRows, GROUPS, ROWS, type DiffRow } from './model.ts';
import { activeLabels } from './labels.ts';
import { patientLabel } from '../timeline/index.ts';
import { Live, LiveRoot, useLiveSel, useLiveStore } from '../live/live.tsx';
import type { Feed } from '../live/live.ts';
import './compare.css';

interface CmpLive { rows: DiffRow[]; nowName: string; nowDetail: string }
const K = Live<CmpLive>;

/** The table follows the model while it is open and a moment is pinned: a timer (never a frame), started and stopped by the panel and the pin. */
const whileOpen: Feed = (cb) => {
  let t: ReturnType<typeof clock.every> | null = null;
  const sync = () => {
    const on = !!useCompare.getState().snap && !!useShell.getState().panels.compare;
    if (on && t == null) { t = clock.every(cb, 500, 'compare-table'); cb(); } else if (!on && t != null) { clock.cancel(t); t = null; }
  };
  const offs = [useCompare.subscribe(sync), useShell.subscribe(sync)];
  sync();
  return () => { for (const o of offs) o(); if (t != null) clock.cancel(t); };
};

function Card({ cls, letter, kicker, name, detail }: { cls: 'a' | 'b'; letter: string; kicker: string; name: string; detail: string }) {
  return <div className={`cmp-card ${cls}`}><span className="ck"><i>{letter}</i>{kicker}</span><span className="cn">{name}</span><span className="cd">{detail}</span></div>;
}

/** What the table's layout is made of: whether the model has a frame (the rows stand). */
export const differencesShape = (v: CmpLive | null): boolean => !!v && v.rows.length > 0;

/** The pinned moment against the live model: both states named, every difference tabulated. The pinned one is kept while the sheet fades out. */
export function Differences() {
  const snap = useCompare((s) => s.snap);
  const open = useShell((s) => s.panels.compare);
  const [kept, setKept] = useState(snap);
  useEffect(() => { if (snap) setKept(snap); }, [snap]);
  useEffect(() => { if (!snap && open) useShell.getState().closePanel('compare'); }, [snap, open]);
  useEngine((s) => s.status);
  const A = snap ?? kept;
  const pinned = useRef(A);
  pinned.current = A;
  const store = useLiveStore<CmpLive>(() => {
    const p = pinned.current, f = latest.frame;
    return p ? { rows: f ? diffRows(p.metrics, f.metrics) : [], nowName: patientLabel(), nowDetail: describe(activeLabels(f?.params ?? patient.params)) } : null;
  }, [whileOpen]);
  useEffect(() => { store.refresh(); }, [store, A]);
  if (!A) return null;
  return <LiveRoot store={store}><Table A={A} /></LiveRoot>;
}

function Table({ A }: { A: NonNullable<ReturnType<typeof useCompare.getState>['snap']> }) {
  const has = useLiveSel<CmpLive, boolean>(differencesShape);
  const [nA, nB] = A.names ?? [CMP.then, CMP.now];
  let at = 0;
  return (
    <>
      <div className="cmp-top"><span className="cmp-over">{comparing(A.when)}</span>
        <Button kind="secondary" className="cmp-stop" onClick={() => useCompare.getState().stop()}>{CMP.stop}</Button></div>
      <div className="cmp-states">
        <Card cls="a" letter="T" kicker={A.names ? nA : thenKicker(A.when)} name={A.label} detail={describe(A.changes)} />
        <div className="cmp-card b"><span className="ck"><i>N</i>{A.names ? nB : CMP.nowLive}</span><K className="cn" text={(v) => v.nowName} /><K className="cd" text={(v) => v.nowDetail} /></div>
      </div>
      <table className="cmp-table">
        <thead><tr><th>{CMP.metric}</th><th>{nA}</th><th>{nB}</th><th>{CMP.change}</th></tr></thead>
        {GROUPS.map(([g, n]) => {
          const first = at;
          at += n;
          return (
            <tbody key={g}>
              <tr className="cmp-g"><th colSpan={4} scope="colgroup">{g}</th></tr>
              {has && ROWS.slice(first, at).map(([label, , , unit], k) => {
                const i = first + k, row = (v: CmpLive): DiffRow | undefined => v.rows[i];
                return (
                  <tr key={label}><td><span className="cmp-n">{label}</span><span className="unit">{unit}</span></td>
                    <K as="td" className="a" text={(v) => row(v)?.a ?? ''} />
                    <K as="td" className="b" text={(v) => row(v)?.b ?? ''} />
                    <K as="td" attrs={(v) => ({ class: row(v)?.cls })}>
                      <K className="tri" aria-hidden="true" text={(v) => row(v)?.tri ?? ''} style={(v) => ({ display: row(v)?.tri ? undefined : 'none' })} />
                      <K text={(v) => row(v)?.text ?? ''} />
                    </K></tr>
                );
              })}
            </tbody>
          );
        })}
      </table>
      <p className="cmp-hint">{CMP.hint}</p>
    </>
  );
}
