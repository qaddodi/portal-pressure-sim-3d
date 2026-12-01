// The two parts every card back is made of (Flip.tsx, stent.tsx): a ruled row (name left, control right) and the words control, the chosen one told by weight (HUMANIZED-DESIGN.md section 3).
import type { ReactNode } from 'react';

/** A back's ruled row: name left, control right. `wide`: words that need more room than beside the name go under it on a narrow back (the stent's View, rec 24; controls.css). */
export const row = (name: string, ctl: ReactNode, wide = false) => (
  <div className={wide ? 'wg-row wg-row-wide' : 'wg-row'}><span className="wg-rn">{name}</span><span className="wg-rc">{ctl}</span></div>
);

/** Two or more words, the chosen one told by weight. */
export function Words<T extends string>({ label, items, value, onPick }: { label: string; items: readonly (readonly [T, string])[]; value: T; onPick(v: T): void }): ReactNode {
  return (
    <span className="wg-words" role="group" aria-label={label}>
      {items.map(([v, name]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>{name}</button>)}
    </span>
  );
}
