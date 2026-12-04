// Holding Play opens the speed menu (PlayBar.tsx). Only a finger or a pen's press arms the hold, and only the main button: a slow mouse click (or a right or middle press) is a click, never
// a held press, so it never opens the menu (4 Dec 2026 UI review K-22). A mouse has the speed word beside Play for that.
/** Whether a press on Play arms the hold for the speed menu. */
export const holdArms = (e: { pointerType: string; button: number }): boolean => e.pointerType !== 'mouse' && e.button === 0;
