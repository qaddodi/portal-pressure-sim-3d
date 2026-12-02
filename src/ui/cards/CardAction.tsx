// The one button a card offers as its action (Show answer, and any later "do this"): a role of its own, not the compare-choice chip (.pz-abb, which is an option the room picks between).
// It stands centred under the card's words at the card's own text size, so a restyle of every card action is the one `.pz-act` rule (styles/app-04-presenter.css).
import type { ReactNode } from 'react';

export function CardAction({ children, onClick, label }: { children: ReactNode; onClick(): void; label?: string }) {
  return <button type="button" className="pz-act" aria-label={label} onClick={onClick}>{children}</button>;
}
