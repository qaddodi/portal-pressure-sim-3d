// The one raised control of two to four parts (docs/HUMANIZED-DESIGN.md section 3, "A choice has two allowed looks"; the button system review, 2 Dec 2026): a recessed track and the chosen
// part lifted on it, at the button's height (--ui-b-h) and the card's radius. The Chart's Story | What to graph is the first; the other copies (.seg, .ac-seg, .sr-seg, .cmp-seg, .dop-seg)
// move onto it as their surfaces are touched (docs/approved/buttons.md).
import './button.css';

export interface SegOption<T extends string> { value: T; label: string; title?: string }

export function Seg<T extends string>({ options, value, onChange, label, className }: { options: readonly SegOption<T>[]; value: T; onChange(v: T): void; label: string; className?: string }) {
  return (
    <div className={`ui-seg${className ? ` ${className}` : ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} title={o.title} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}
