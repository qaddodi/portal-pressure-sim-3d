// A chart's caption in a textbook's words, from the sentence the card builds for it (its aria-label). The builders write that sentence for a screen reader, so it carries what a caption must not
// (units, ranges, formulas in brackets, "this case at 60 %", "(model)", the lower-case names of a series): this module reads the kinds of sentence the builders write and gives back the one
// phrase a journal would print under the figure (owner's art-direction review of the printed notes, 14 Dec 2026, items B1 and B2: about 30 charts printed with no number or caption, and
// "Wedged pressure, mmHg against Portal vein pressure, mmHg", "ppg", "hvpg (wedged − free)", "he risk (model)" were set as they were built). Pure; nothing here is a clinical claim.
import { ABBREVIATIONS } from '../../../decks/names.ts';
import { lcFirst } from '../../../engine/hales/portal/lc-first.js';

/** Words that are abbreviations wherever a name carries them: set in capitals, whatever case the builder wrote. */
const MORE = ['MAP', 'SVR', 'LSM', 'SSM', 'HV', 'PSG', 'EUS', 'TIPS', 'DIPS', 'MELD', 'HRS', 'AKI', 'PVT', 'SOS', 'NSBB', 'EVL', 'CSPH', 'GRS', 'BRTO'];
const ACRONYMS = new Set([...Object.keys(ABBREVIATIONS), ...MORE].map((a) => a.toUpperCase()));
/** Units a name carries after a comma ("Platelets, K/µL"), left off a caption: the axis says them. */
const UNIT = /,\s*(?:mmHg|kPa|L\/min|K\/µL|g\/dL|mL\/day|cm\/s|mm|%|L|kg|\/min)(?=[\s,;:)]|$)/g;

const capital = (t: string): string => (t ? t[0]!.toUpperCase() + t.slice(1) : t);
/** A name as a caption writes it: no formula in brackets, no "(model)", no unit after a comma, abbreviations in capitals. */
export function tidyName(t: string): string {
  // (the path chart's label says how it is drawn, "..., the patient's path lit": a how-it-is-drawn phrase is not a name)
  const bare = t.replace(/,?\s*the patient['’]s path lit\b/i, '').replace(/\s*\([^)]*\)/g, '').replace(UNIT, '').replace(/,\s*\d+\s*s\b(?=\s+after)/, '');
  const caps = bare.replace(/\b[A-Za-z]{2,5}\b/g, (w) => (ACRONYMS.has(w.toUpperCase()) ? w.toUpperCase() : w));
  return caps.replace(/\bhe risk\b/g, 'HE risk').replace(/\s{2,}/g, ' ').trim();
}
/** The names of a chart's series in running text: the first capitalised, the rest as a sentence's middle (an abbreviation or a proper name keeps its capitals); each once. */
const seriesOf = (t: string): string => {
  const names = [...new Set(tidyName(t).split(/\s+and\s+/).map((n) => n.trim()).filter(Boolean))];
  return names.map((n, i) => (i ? lcFirst(n) : capital(n))).join(' and ');
};
const axisOf = (t: string): string => lcFirst(tidyName(t));

/** The caption a sentence of a known kind gives ('' for a kind this does not read).
 *  A trial's card: "Garcia-Tsao 1985, Hepatology. Who: 93 patients…", "Transfusion 2013 trial: patients 921…", "Timolol 2005 and PREDESCI, side by side. …".
 *  A curve or a plane: "PPG and HVPG against portal vein thrombus, 0 to 100 %; this case at 100 %: …", "PPG (PV − IVC), mmHg against HVPG (WHVP − FHVP), mmHg: Healthy, …".
 *  The Child–Pugh card: "Child–Pugh A 5: Bilirubin 1, …". */
export function captionFromLabel(label: string): string {
  const trial = /^(.+? trial): patients/.exec(label) ?? /^(.+?)\. Who:/.exec(label) ?? /^(.+?, side by side)\./.exec(label);
  // (a study's card is a table of the study: its caption is the citation and its finding, as a journal's table says what it found;
  // history printed "Lebrec 1981, N Engl J Med" and nothing more, 15 Dec 2026)
  const found = /\. Who: [\s\S]*?\bFound: (.+?)(?:\s+Limit:|\s*$)/.exec(label)?.[1];
  if (trial && found) return `${trial[1]!.trim()}. ${found.trim().replace(/\.$/, '')}`;
  if (trial) return trial[1]!.trim();
  if (/^Child–Pugh [ABC] \d+:/.test(label)) return 'Child–Pugh score';
  // (the change-from-healthy chart grows by a state a slide: its caption names the readings it draws and the last state it has reached, B5;
  // the state stands after a colon, so its own capital is right)
  const shift = /^Change from healthy: .*?;?\s*([^;]+?), CO [\d.]+%[^;]*$/.exec(label);
  if (shift) return `Change from healthy in cardiac output, resistance, pressure, volume and inflow. Last step: ${shift[1]!.trim()}`;
  // (a course: "Ascites, liters: tense ascites, 6.1 liters; after the lvp 1.1 liters, 3.9 liters at 7 days; No stent 5.9 liters at 28 days; Covered TIPS 0 liters at 28 days": what it reads,
  // after what, and the lines it follows; its caption was the axis title, "Ascites, liters.", Landmark trials 15)
  const course = /^([^,:;]+), [^:;]+: .*?; after the ([a-z]{2,12}) [^;]*? at \d+ days?; (.+)$/.exec(label);
  if (course) {
    const arms = course[3]!.split('; ').map((q) => /^(.+?) -?[\d.]+ \S+ at \d+ days?$/.exec(q)?.[1]).filter((q): q is string => !!q);
    const event = course[2]!.length <= 4 ? course[2]!.toUpperCase() : course[2]!;
    if (arms.length) return `${course[1]!.trim()} after the ${event}: ${arms.join(' and ')}`;
  }
  // (a chart's own name may stand before it, "Treatment menu: PPG against the share shunted…": the caption is what is drawn against what, not the chart's name)
  const m = /^(?:[^:.]{2,60}:\s+)?([^:.]+?) against (.+?)(?:,\s*-?[\d.−]+ to |\s*[:;]|\.\s|\s*$)/.exec(label);
  return m ? `${seriesOf(m[1]!)} against ${axisOf(m[2]!)}` : '';
}
