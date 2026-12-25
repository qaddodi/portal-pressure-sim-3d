// How a vessel's name is capitalized. Abbreviations (IVC, DSRS) and proper names keep their capitals wherever the name goes (Mohammad, 21 Dec 2026).

const PROPER = new Set(['Retzius', 'Rex']);
const SMALL = new Set(['and', 'of', 'the', 'to']);

/** The name inside a sentence: "the portal vein", "the IVC". */
export const inSentence = (label: string): string => label.replace(/\p{L}+/gu, (w) => (/^\p{Lu}\p{Ll}*$/u.test(w) && !PROPER.has(w) ? w.toLowerCase() : w));

/** The name of the vessel on its card and in its cross-section, where each word takes a capital: "Portal Vein". */
export const asName = (label: string): string => label.replace(/\p{L}+/gu, (w) => (SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)));
