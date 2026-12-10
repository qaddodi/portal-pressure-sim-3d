// The comparison line under the Tests head while a moment is pinned (2D dock.js updateHeader, .workspace-comparison): "Since <when>", then the HVPG, the liver flow and the shunt as their change
// since then. Folded away (hidden) when nothing is pinned. Its own component, so a model frame re-renders only this line, only while a moment is pinned, and only when a printed number changes.
import { useCompare } from '../compare/store.ts';
import { useEngine, latest } from '../../engine/index.ts';
import { hiddenNow } from './hidden.ts';
import { compareRows } from './copied/idle-keys.copied.js';
import { fmt } from './copied/num.copied.js';
import { fadeAttrs } from '../fade.tsx';

function Rows({ when, a }: { when: string; a: Record<string, number> }) {
  // (the rows as printed, read in the engine's selector: a frame whose printed numbers are the same re-renders nothing; the line is built once and only its figures change)
  const printed = useEngine((s) => {
    void s.frames;
    const b = latest.frame?.metrics as Record<string, number> | undefined;
    return b ? JSON.stringify(compareRows(a, b, !hiddenNow()?.has('trueHVPG'), true, fmt)) : '';
  });
  if (!printed) return null;
  const rows = JSON.parse(printed) as ReadonlyArray<readonly [string, string]>;
  return (
    <>
      <span className="comparison-label">{`Since ${when}`}</span>
      {rows.map(([label, txt]) => <span key={label}>{label}<b>{txt}</b></span>)}
    </>
  );
}

export function CompareLine({ active }: { active: boolean }) {
  const snap = useCompare((s) => s.snap);
  const on = active && !!snap;
  return <div className="workspace-comparison" {...fadeAttrs(on)} aria-live="off">{on && snap && <Rows when={snap.when} a={snap.metrics as unknown as Record<string, number>} />}</div>;
}
