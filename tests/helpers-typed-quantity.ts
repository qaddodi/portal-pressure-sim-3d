// What a typed quantity in a deck's words is: one rule for the notes (tests/notes-live-numbers.test.ts) and for everything else a slide prints (tests/words-read-model.test.ts).
// A number with a model reading's unit is the model's unless the words around it make it a threshold ("under 12 mmHg", "1 to 5 mmHg", "≥25 kPa", "an 8 mm stent").

/** What stands before a threshold: a comparison, "from", "above", "up to", the first of a range, "between 5 and", "the line at". */
export const BEFORE = /(?:under|below|above|over|from|beyond|exceed(?:s|ed)?|reach(?:es|ed)?|crosses?|passes|at or above|at least|more than|less than|up to|than|[<>≥≤]|\d(?:[\d.,]*) (?:to|and|or)|between [\d.,]+|(?:line|threshold|cut-?offs?|reference|rule|limit|criterion|criteria) (?:at|of)|exactly|within)\s+(?:about |around |roughly |near )?$|[<>≥≤]$/i;
/** What follows one: "or more", the start of a range, a rule word, a device size ("an 8 mm stent"). */
export const AFTER = /^\s?(?:or more|or less|or higher|or lower|or above|or below|to [−-]?\d|rule|line|reference|threshold|cut-?offs?|mark|stents?|conduit|waist|variceal reference|–|per )/i;
/** A threshold by the words around the quantity at `at` (its length `len`) in `t`. */
export const isThreshold = (t: string, at: number, len: number): boolean =>
  BEFORE.test(t.slice(Math.max(0, at - 28), at)) || AFTER.test(t.slice(at + len, at + len + 24));

/** A quantity a model reading prints: a number with a reading's unit, or a platelet count ("90K", "138,000"). */
export const READING_QUANTITY = /(?<![\w.,{§])(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s?(mmHg|kPa|g\/dL|L\/min|cm\/s|cm|mm|beats\/min|\/min|L(?![\w/])|K(?![\w/])|\/µL)?(?![\w/])/g;

/** The reading a quantity names, by the last reading's name in the words before it (and its unit agreeing): null when the words name none. */
const NAMES: readonly [RegExp, string, RegExp][] = [
  [/\bHVPG\b/g, 'hvpg', /mmHg/], [/\bEUS-PPG\b/g, 'eus', /mmHg/], [/\bPPG\b|portal pressure gradient|portosystemic (?:pressure )?gradient/gi, 'ppg', /mmHg/], [/\bPSG\b/g, 'tipsDp', /mmHg/],
  [/platelet/gi, 'plt', /K|,|µL/], [/(?<!ascitic )(?<!ascitic fluid )\balbumin\b/gi, 'salb', /g\/dL/], [/ascitic albumin/gi, 'aalb', /g\/dL/], [/total protein|\bprotein\b/gi, 'tp', /g\/dL/],
  [/\bSAAG\b/g, 'saag', /g\/dL/], [/\bLSM\b|liver stiffness/gi, 'lsm', /kPa/], [/\bSSM\b|spleen stiffness/gi, 'ssm', /kPa/],
  [/right atri\w*|\bRA\b/g, 'ra', /mmHg/], [/\bWHVP\b|wedged (?:hepatic )?(?:venous )?pressure/gi, 'whvp', /mmHg/], [/\bFHVP\b|free hepatic (?:venous )?pressure/gi, 'fhvp', /mmHg/],
  [/\bIVC\b/g, 'ivc', /mmHg/], [/portal (?:vein )?pressure|\bPV\b/gi, 'pv', /mmHg/], [/\bspleen\b(?! stiffness)/gi, 'spleen', /cm/], [/\bMAP\b|mean arterial/g, 'map', /mmHg/], [/heart rate|\bHR\b|pulse/gi, 'hr', /\/min/],
  [/\bAPP\b|abdominal perfusion/gi, 'rpp', /mmHg/], [/\bIAP\b|intra-abdominal pressure|bladder pressure/gi, 'iap', /mmHg/],
  [/hemoglobin|\bHb\b/g, 'hb', /g\/dL/], [/\bascites\b/gi, 'asc', /\bL\b/], [/esophageal varix|esophageal varices/gi, 'varix', /mm/], [/fundal varix|gastric varix|fundal varices/gi, 'gv', /mm/],
  [/portal (?:vein )?velocity|portal vein flow velocity/gi, 'pvVel', /cm\/s/], [/portal (?:vein )?flow/gi, 'pvFlow', /L\/min/],
];
export function readingNamed(before: string, unit: string): string | null {
  let best = -1, key: string | null = null;
  for (const [re, k, u] of NAMES) {
    if (!u.test(unit)) continue;
    for (const m of before.matchAll(re)) if (m.index! >= best) { best = m.index!; key = k; }
  }
  return key;
}

/** Every quantity in `text` (its braces taken out first) that names a model reading and is not a threshold: the number as typed and the reading it names. */
export function typedReadings(text: string): { typed: string; key: string }[] {
  const t = text.replace(/\{[^}]*\}/g, '§');
  const out: { typed: string; key: string }[] = [];
  for (const m of t.matchAll(READING_QUANTITY)) {
    // (a bare number is a quantity only as a count in thousands, "138,000")
    if (!m[2] && !m[1]!.includes(',')) continue;
    if (isThreshold(t, m.index!, m[0].length)) continue;
    const key = readingNamed(t.slice(Math.max(0, m.index! - 70), m.index!), m[2] ?? ',');
    if (key) out.push({ typed: m[0].trim(), key });
  }
  return out;
}
