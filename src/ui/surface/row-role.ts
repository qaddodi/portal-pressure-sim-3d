// What a Row's end says to assistive technology (surface/Row.tsx). Pure, for node tests.
export type RowEndKind = 'check' | 'switch' | 'chevron' | 'value';
/** A check is a radio in its radiogroup (a checkbox where several may be picked) and a switch a switch, each with its state; a chevron or a value is a plain button. */
export function rowRole(end: { kind: RowEndKind; on?: boolean; many?: boolean } | undefined): { role?: 'radio' | 'checkbox' | 'switch'; checked?: boolean } {
  if (end?.kind === 'check') return { role: end.many ? 'checkbox' : 'radio', checked: !!end.on };
  if (end?.kind === 'switch') return { role: 'switch', checked: !!end.on };
  return {};
}
