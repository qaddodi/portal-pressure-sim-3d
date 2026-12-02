// The two parts every card back is made of (Flip.tsx): a ruled row (name left, control right) and the words control, the chosen one told by weight (HUMANIZED-DESIGN.md section 3).
import type { ReactNode } from 'react';

/** A back's ruled row: name left, control right. */
export const row = (name: string, ctl: ReactNode) => (
  <div className="wg-row"><span className="wg-rn">{name}</span><span className="wg-rc">{ctl}</span></div>
);

/** Two or more words, the chosen one told by weight. */
export function Words<T extends string>({ label, items, value, onPick }: { label: string; items: readonly (readonly [T, string])[]; value: T; onPick(v: T): void }): ReactNode {
  return (
    <span className="wg-words" role="group" aria-label={label}>
      {items.map(([v, name]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>{name}</button>)}
    </span>
  );
}
