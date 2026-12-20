// The "Smooth vessel joins" switch as the vessel code sees it (always on since 21 Nov 2026, its Settings switch removed; the scene sets it before any tube). A step beyond the figure: every new code
// path in src/scene/vessels reads this alone: off, the figure is exactly the original rule's (the older node tests run with it off, its default here). Tests still set it to see the off drawing.
let on = false;
/** Whether vessel joins are drawn as one smooth tube (the switch's present value). */
export const smoothJoinsOn = (): boolean => on;
/** The scene sets it from the settings; a test sets it to look at one mode. Returns whether it changed. */
export function setSmoothJoins(v: boolean): boolean { const was = on; on = v; return was !== v; }
