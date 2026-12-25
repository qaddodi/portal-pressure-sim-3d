// What the IR view's parts read of a stent's state and of a metrics record (engine.js stentState). Types only.
type Stent = { d: number; s: number; dWaist: number; site?: string; geom?: { waist?: number; trans?: number }; flow?: number | null; dp?: number | null; vPeak?: number | null };
/** A record has both narrowings, or (one made before 17 Nov 2026) neither. */
export type StentRead = Stent & ({ red: number; end: number } | { red?: null; end?: null });
export type PpgRead = { ppg?: number | null };
