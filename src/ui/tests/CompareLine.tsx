// The comparison line under the Tests head while a moment is pinned (2D dock.js updateHeader, .workspace-comparison): "Since <when>", then the HVPG, the liver flow and the shunt as their change
// since then. Folded away (hidden) when nothing is pinned. Its own component, so a model frame re-renders only this line, only while a moment is pinned, and only when a printed number changes.
import { useEffect, useRef } from 'react';
import { useCompare } from '../compare/store.ts';
import { latest } from '../../engine/index.ts';
import { Live, LiveRoot, useLiveSel, useLiveStore } from '../live/live.tsx';
import { hiddenNow } from './hidden.ts';
import { compareRows } from './copied/idle-keys.copied.js';
import { fmt } from './copied/num.copied.js';
import { fadeAttrs } from '../fade.tsx';

type Row = readonly [string, string];
const K = Live<Row[]>;

function Rows({ when, a }: { when: string; a: Record<string, number> }) {
  // (the rows as printed, read when the engine says: the labels are the layout, each figure a slot written in place)
  const mine = useRef(a);
  mine.current = a;
  const store = useLiveStore<Row[]>(() => {
    const b = latest.frame?.metrics as Record<string, number> | undefined;
    return b ? (compareRows(mine.current, b, !hiddenNow()?.has('trueHVPG'), true, fmt) as Row[]) : null;
  });
  useEffect(() => { store.refresh(); }, [store, a]);
  return <LiveRoot store={store}><Line when={when} /></LiveRoot>;
}

function Line({ when }: { when: string }) {
  const labels = useLiveSel<Row[], string>((rows) => (rows ? rows.map((r) => r[0]).join('|') : ''));
  if (!labels) return null;
  return (
    <>
      <span className="comparison-label">{`Since ${when}`}</span>
      {labels.split('|').map((label, i) => <span key={label}>{label}<K as="b" text={(rows) => rows[i]?.[1] ?? ''} /></span>)}
    </>
  );
}

export function CompareLine({ active }: { active: boolean }) {
  const snap = useCompare((s) => s.snap);
  const on = active && !!snap;
  return <div className="workspace-comparison" {...fadeAttrs(on)} aria-live="off">{on && snap && <Rows when={snap.when} a={snap.metrics as unknown as Record<string, number>} />}</div>;
}
