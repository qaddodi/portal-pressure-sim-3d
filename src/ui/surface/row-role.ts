// What a Row's end says to assistive technology (surface/Row.tsx). Pure, for node tests.
export type RowEndKind = 'check' | 'switch' | 'chevron' | 'value';
/** A check is a radio in its radiogroup and a switch a switch, each with its state; a chevron or a value is a plain button. */
export function rowRole(end: { kind: RowEndKind; on?: boolean } | undefined): { role?: 'radio' | 'switch'; checked?: boolean } {
  if (end?.kind === 'check') return { role: 'radio', checked: !!end.on };
  if (end?.kind === 'switch') return { role: 'switch', checked: !!end.on };
  return {};
}
