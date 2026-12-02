// The button's five kinds (docs/approved/buttons.md; Button.tsx says what each is for). A plain module, so a node test reads it without the component.
export const BUTTON_KINDS = ['primary', 'secondary', 'text', 'icon', 'danger'] as const;
export type ButtonKind = typeof BUTTON_KINDS[number];
