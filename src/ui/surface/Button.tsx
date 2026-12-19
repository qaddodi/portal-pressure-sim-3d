// The one button (owner's pick, 2 Dec 2026: the button system review, look B "Ink"; docs/approved/buttons.md). Every pressable thing that is not a choice is a Button with a kind,
// and the kind decides the look: the device decides the size (--hit: 36 px with a mouse, 44 on touch), the radius is --r-control (6 px, as the icon buttons: his pick, 4 Dec),
// the type is Inter 600 at the body size.
//   primary    the one step a surface is for (Continue, Play the case, Lock in): filled with the ink, its words in the card's colour. One per surface, or none.
//   secondary  any other action that needs a button (Cancel, Open patient): the raised fill with a hairline.
//   text       one item's action inside a row, a list or a card (Show on the figure, Update now): accent words; the box shows on hover and press and is the full tap size.
//   icon       close, previous and next, undo and redo where words do not fit: square, named by its label.
//   danger     a step that cannot be undone: the warning colour as a fill. Never beside a primary.
// Choices are not buttons: words told by weight, or the one raised control of two to four parts (Seg.tsx). A slide's compare chips stay chips (.pz-abb) and are never an action.
// An action row (ActionRow) lays a surface's buttons out by the placement rules: at the right on a wide surface, across the full width in a column 400 px or narrower.
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon } from '../shell/icons.tsx';
import './button.css';

/** The five kinds (button-kinds.ts lists them for node, held equal to this by the type checker; kept here so the boot loads no extra file). */
export type ButtonKind = 'primary' | 'secondary' | 'text' | 'icon' | 'danger';

type Base = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'children'> & {
  /** an icon of the shell's set (shell/icons.tsx), drawn before the words */
  icon?: string;
  /** an icon after the words (Continue's chevron: it goes on) */
  iconEnd?: string;
  /** take the row's width (a lone action in a narrow card, a phone's foot) */
  wide?: boolean;
  /** a text action in the second text colour (Compare with now beside Show on the figure) */
  quiet?: boolean;
};
/** An icon button has no words, so it must be named. */
export type ButtonProps = (Base & { kind: Exclude<ButtonKind, 'icon'>; children: ReactNode }) | (Base & { kind: 'icon'; icon: string; 'aria-label': string; children?: never });

/** each kind's class, written whole (scripts/dead-css.mjs reads a class as used only where its name is written) */
const LOOK: Record<ButtonKind, string> = { primary: 'ui-b-primary', secondary: 'ui-b-secondary', text: 'ui-b-text', icon: 'ui-b-icon', danger: 'ui-b-danger' };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ kind, icon, iconEnd, wide, quiet, className, children, ...rest }, ref) {
  const cls = `ui-b ${LOOK[kind]}${wide ? ' ui-b-wide' : ''}${quiet ? ' ui-b-quiet' : ''}${className ? ` ${className}` : ''}`;
  return (
    <button ref={ref} type="button" className={cls} {...rest}>
      {icon ? <Icon n={icon} className="ui-b-ic" /> : null}
      {kind === 'icon' ? null : <span className="ui-b-w">{children}</span>}
      {iconEnd && kind !== 'icon' ? <Icon n={iconEnd} className="ui-b-ic" /> : null}
    </button>
  );
});

/** A pressable whose look a sheet's class draws (a bar's key, a menu row, a tab, a pick): the one way to write a `<button>` outside this folder (lint raw-button).
 *  It draws nothing itself, so a control moved onto it renders as it did (R3, 19 Dec 2026 review). */
export const Control = forwardRef<HTMLButtonElement, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & { type?: 'button' }>(function Control(props, ref) {
  return <button ref={ref} type="button" {...props} />;
});

/** A surface's actions, in the one place the placement rules give them (the foot of a panel, a dialog or a card). */
export function ActionRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`ui-actions${className ? ` ${className}` : ''}`}>{children}</div>;
}
