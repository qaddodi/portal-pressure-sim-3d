// How far from a drawn vessel a tap still picks it, CSS px (a pointer target is twice that: WCAG 2.5.8 asks 24 px). One table, so the Anatomy and the Circuit cannot differ.
export const PICK_REACH = { body: { mouse: 12, touch: 18 }, circuit: { mouse: 12, phone: 16 } } as const;
export const MIN_TARGET_PX = 24;
