// A choice between words, told by weight (UI production audit, 2 Dec 2026, cause 1; docs/HUMANIZED-DESIGN.md section 3: "a choice between words is told by weight,
// never a pill, thumb or underline"). The chosen word is heavier and darker; the others are quiet. No fill, no ring, no underline, no ink chip.
// A choice of two to four parts that wants a raised control is the button system's Seg, the other approved look; nothing else draws a choice.
// The width each word takes is its chosen width from the first frame (a hidden heavy copy holds it), so a pick never moves its neighbours.
import type { ReactNode } from 'react';
import './choice.css';

export interface ChoiceItem<T extends string> {
  id: T;
  /** what the word says (also the width it is held at) */
  words: string;
  /** an extra after the words, in the same weight (Trials' count) */
  more?: ReactNode;
  title?: string;
}

export interface ChoiceProps<T extends string> {
  label: string;
  items: readonly ChoiceItem<T>[];
  /** the chosen id, or null when none is (a filter that can be cleared) */
  value: T | null;
  onPick: (id: T) => void;
  /** a class the feature's layout or a test finds the group by; it never paints the chosen state */
  className?: string;
  /** a class for each word, for the same reason */
  itemClass?: string;
}

export function Choice<T extends string>({ label, items, value, onPick, className, itemClass }: ChoiceProps<T>) {
  return (
    <div className={`chc${className ? ` ${className}` : ''}`} role="group" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} type="button" className={`chc-w${itemClass ? ` ${itemClass}` : ''}`} data-id={it.id} aria-pressed={value === it.id} title={it.title}
          data-w={it.words} onClick={() => onPick(it.id)}>
          <span className="chc-t">{it.words}{it.more}</span>
        </button>
      ))}
    </div>
  );
}
