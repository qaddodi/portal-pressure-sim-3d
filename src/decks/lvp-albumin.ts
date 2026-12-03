// The albumin that goes with a paracentesis, as ONE rule: every place that states a dose reads it from here. The Tests card's Paracentesis row and its switch tip
// (ui/tests/abdomen/model.ts), a slide's "L removed" lines on that card, and the words of a deck slide whose model drains the belly (decks/ag/albumin-amend.ts).
// Albumin after a large-volume paracentesis, and its dose, 6 to 8 g per liter removed once more than 5 L is removed and optional under that, are AASLD 2021 and
// EASL 2018 (named in the speaker notes only; fact albumin.lvp.dose). Baveno VIII gives no dose (6.10 is long-term albumin). tests/lvp-albumin.test.ts holds the rule and every deck's paracentesis to it.

/** More than this many liters taken off at one tap is a large-volume paracentesis. */
export const LVP_OVER_L = 5;
/** Grams of albumin for each liter removed, the low and the high end. */
export const ALBUMIN_PER_L = [6, 8] as const;

/** The litres as the cards print them (one decimal), so the dose is worked from the very number written beside it. */
export const litres1 = (L: number): number => Math.max(0, Math.round(L * 10) / 10);

/** The albumin for a tap of `removedL` liters, in whole grams [low, high]; null at 5 L or less (optional). */
export function lvpAlbumin(removedL: number): readonly [number, number] | null {
  const r = litres1(removedL);
  return r > LVP_OVER_L ? [Math.round(r * ALBUMIN_PER_L[0]), Math.round(r * ALBUMIN_PER_L[1])] : null;
}

/** "36 to 48 g" for a 6 L tap; null when albumin is optional. */
export function lvpAlbuminText(removedL: number): string | null {
  const d = lvpAlbumin(removedL);
  return d ? `${d[0]} to ${d[1]} g` : null;
}

/** The rule in words, as a slide outlines it: "6 to 8 g". */
export const PER_L_TEXT = `${ALBUMIN_PER_L[0]} to ${ALBUMIN_PER_L[1]} g`;

/** The diuretic ladder for ascites (the ascites talk: spironolactone 100 mg/day with furosemide 40 mg/day, both raised in a 100:40 ratio to 400 and 160 mg/day) and what "refractory" means
 *  (the talk's own definition: it recurs within 4 weeks of a large-volume paracentesis despite MAXIMUM diuretic doses, or diuretics cannot be given). The engine's diuretic switch is the
 *  titrated, full effect (hales-engine PERIT.waterMax), so a history that says "refractory" climbs the rungs in words, on the engine's steady belly, before its first tap. */
export const DIURETICS = Object.freeze({
  ratio: '100:40',
  /** Spironolactone and furosemide, mg a day, rung by rung (the dose doubles, the ratio holds). */
  ladder: Object.freeze([
    Object.freeze({ spironolactone: 100, furosemide: 40 }),
    Object.freeze({ spironolactone: 200, furosemide: 80 }),
    Object.freeze({ spironolactone: 400, furosemide: 160 }),
  ]),
  /** The refractory test's window after a tap, in weeks. */
  refractoryWeeks: 4,
});
/** One rung as a card says it. */
export const diureticRung = (i: number): string => {
  const r = DIURETICS.ladder[i]!;
  return `spironolactone ${r.spironolactone} mg + furosemide ${r.furosemide} mg a day`;
};
const top = DIURETICS.ladder[DIURETICS.ladder.length - 1]!;
const start = DIURETICS.ladder[0]!;
/** The Ascites pane's diuretic switch: one switch for the whole ladder, so it names the range, never one dose. */
export const DIURETICS_PANE = Object.freeze({
  sub: `Spironolactone ${start.spironolactone}–${top.spironolactone} mg + furosemide ${start.furosemide}–${top.furosemide} mg`,
  tip: `Spironolactone + furosemide: natriuresis mobilizes ascites. The doses rise together in a ${DIURETICS.ratio} mg ratio, to ${top.spironolactone} mg and ${top.furosemide} mg a day.`,
});
