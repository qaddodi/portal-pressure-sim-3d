// The button's five kinds as a list (docs/approved/buttons.md; Button.tsx says what each is for), for node tests that cannot load the component.
// The type checker holds the list equal to Button.tsx's ButtonKind both ways, so the two never drift.
import type { ButtonKind } from './Button.tsx';

export const BUTTON_KINDS = ['primary', 'secondary', 'text', 'icon', 'danger'] as const satisfies readonly ButtonKind[];
// (every kind is listed: a kind added to ButtonKind and not here fails the type check)
type Missing = Exclude<ButtonKind, typeof BUTTON_KINDS[number]>;
export const KINDS_COMPLETE: [Missing] extends [never] ? true : never = true;
