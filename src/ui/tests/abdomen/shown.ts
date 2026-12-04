/** Trace ascites: under the Grade 1 cut yet printing at least 0.1 L (a volume rounded to a tenth of a litre). The Ascites card then says "Trace fluid" and the
 *  Readouts tile and deck tables "Trace", never "No free fluid" or "None" beside a volume (Mohammad, 4 Dec 2026: "why would it say no free fluid when it's 0.1L";
 *  his pick 2 on the card, "Keep 0.1 L, say Trace fluid"). One source for the card, the tile and the tables; tests/ascites-trace-words.test.ts. */
export const printsLitres = (ml: number): boolean => Math.round(ml / 100) >= 1;
/** The engine's frame (metrics.js ascitesGrade, graded on the volume to a tenth of a litre against 150 mL). */
export const ascitesTrace = (a: { volume: number; grade: number } | null | undefined): boolean => !!a && a.grade === 0 && printsLitres(a.volume);
