// The model patient's numbers a case card types in its words (SAAG, ascitic protein, platelets, liver stiffness): what each looks like in a sentence and how the
// model's value is printed there. One list for the check (tests/review-28nov.test.ts: a card says its patient's number) and for the re-record
// (scripts/gen-case-numbers.mjs: a pin move rewrites them from the baked slide states, never by hand).
export interface CaseNumber {
  readonly key: 'saag' | 'tp' | 'plt' | 'lsm';
  readonly what: string;
  /** The sentence around the number; group 1 is the number as typed. */
  readonly re: RegExp;
  /** The model's value as the card types it. */
  readonly print: (v: number) => string;
}
export const CASE_NUMBERS: readonly CaseNumber[] = [
  { key: 'saag', what: 'SAAG', re: /SAAG of ([\d.]+)/, print: (v) => v.toFixed(1) },
  { key: 'tp', what: 'ascitic protein', re: /total protein of ([\d.]+)/, print: (v) => v.toFixed(1) },
  { key: 'plt', what: 'platelets (K/µL)', re: /platelets? (?:of|are|count of|count is) ([\d,]+)/, print: (v) => String(Math.round(v)) },
  { key: 'lsm', what: 'LSM', re: /(?:LSM|stiffness)(?: \(LSM\))? (?:of|is) ([\d.]+) kPa/, print: (v) => v.toFixed(1) },
];
/** The typed number read back as a number ("1,200" -> 1200). */
export const typedValue = (s: string): number => +s.replace(/,/g, '');
/** Case cards that show the patient before the slide's own state, so their numbers are not the slide's (the MASLD patient before the 12% weight loss). */
export const CASE_BEFORE: ReadonlySet<string> = new Set(['cause-treated:masld']);
