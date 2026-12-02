// The one button a card offers as its action (Show answer, and any later "do this"): a role of its own, not the compare-choice chip (.pz-abb, which is an option the room picks between).
// It is the card's one primary Button (surface/Button.tsx, docs/approved/buttons.md: a slide card's action stands under the words after the choices, centred at its natural width on
// a Mac and an iPad, across the card on a phone); `.pz-act` (styles/app-04-presenter.css) only places it, and names it for the audit's capture.
import type { ReactNode } from 'react';
import { Button } from '../surface/Button.tsx';

export function CardAction({ children, onClick, label }: { children: ReactNode; onClick(): void; label?: string }) {
  return <Button kind="primary" className="pz-act" aria-label={label} onClick={onClick}>{children}</Button>;
}
