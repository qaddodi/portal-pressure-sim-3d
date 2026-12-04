/** A what-if's name after the words "What if" reads in sentence case (capture 94f3447, TIPS Doppler 8: "What if Stent stenosis"):
 *  a capitalised first word is lowered, an acronym (HVPG, TIPS) is kept. */
export const midSentence = (label: string): string => (/^[A-Z][a-z]/.test(label) ? label[0]!.toLowerCase() + label.slice(1) : label);
