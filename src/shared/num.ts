// The one `clamp` (x held between lo and hi). A file that needs it imports it here instead of defining its own.
export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
