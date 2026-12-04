// The sheet ladder's role sizes (docs/approved/type.md), one table: each role grows in a straight line from its phone size at a 390 px short side to its Mac size at 900 px
// (390 + 510), and holds outside that. tokens.css (--t-cap to --t-title) and global.css (--t-name) write the same clamps for the stylesheets; tests/type-roles.test.ts reads
// both sheets and fails when one of them, or the figure labels' fluid span (names.copied.ts FLUID_FROM, FLUID_SPAN), says another number (4 Dec review T-11).
export const ROLE_FROM = 390, ROLE_SPAN = 510;

export type TypeRole = 'cap' | 'lab' | 'body' | 'name' | 'val' | 'big' | 'title';
/** [phone px at a 390 px short side, Mac px at 900] */
export const TYPE_ROLES: Readonly<Record<TypeRole, readonly [number, number]>> = {
  cap: [12, 12], lab: [12, 14], body: [14, 16], name: [15, 17], val: [16, 22], big: [20, 32], title: [28, 44],
};

/** A role's size, px, on a screen whose short side is `vmin` px (the CSS clamp). */
export function rolePx(role: TypeRole, vmin: number): number {
  const [lo, hi] = TYPE_ROLES[role];
  return Math.min(hi, Math.max(lo, lo + (vmin - ROLE_FROM) * ((hi - lo) / ROLE_SPAN)));
}
