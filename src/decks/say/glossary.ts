// The printed notes spell an abbreviation out where a talk first uses it, as a textbook chapter does (owner, 15 Dec 2026: "fix every word, sentence and comma"; the prose audit found HVPG
// first used undefined in 25 of 43 talks, TIPS in 24, IVC in 19, CSPH, NSBB, LSM, SAAG and more, while the author of another talk had spelled the same abbreviation out in passing).
// One table of the long forms, one pass over a talk's words in the order they print (textbookDeck calls spellOut), so a talk's own wording never decides it.
//   - The cover (summary and aims) is its own scope, as a journal's abstract is: it spells out what it uses. The chapter (the slides, then the quick check) is the second scope.
//   - A use that already stands in a definition ("long (ABBR)", "(ABBR, ...", "ABBR (long)", or the long form just before it) is left as it is, and counts as the first use.
//   - Once an abbreviation is spelled out in a scope, a later "long (ABBR)" of the same words in that scope is shortened to the abbreviation ("the hepatic venous pressure gradient (HVPG)" the
//     second time reads "the HVPG"), so no talk defines a term twice.
//   - A title, a kicker, a source line, a brace token and a link's label are never changed; a compound ("HVPG-guided", "HRS-AKI" against "HRS") is its own word.
// A long form is typed here once, in the words the talks use. tests/notes-glossary.test.ts holds the rules and the table.
import type { Deck, Slide } from '../schema.ts';

/** Abbreviation to its long form. `a` is the article an abbreviation takes when it is said as a word ("a TIPS", "a SAAG");
 *  a spelled-out one takes "an" before a vowel letter's name (an HVPG, an LSM). */
export const GLOSSARY: Readonly<Record<string, { long: string; a?: 'a' | 'an'; the?: boolean }>> = {
  HVPG: { long: 'hepatic venous pressure gradient', the: true },
  PPG: { long: 'portal pressure gradient', the: true },
  WHVP: { long: 'wedged hepatic venous pressure', the: true },
  FHVP: { long: 'free hepatic venous pressure', the: true },
  CSPH: { long: 'clinically significant portal hypertension' },
  TIPS: { long: 'transjugular intrahepatic portosystemic shunt', a: 'a' },
  DIPS: { long: 'direct intrahepatic portosystemic shunt', a: 'a' },
  NSBB: { long: 'nonselective beta-blocker' },
  LSM: { long: 'liver stiffness measurement', the: true },
  SSM: { long: 'spleen stiffness measurement', the: true },
  VCTE: { long: 'vibration-controlled transient elastography' },
  EVL: { long: 'endoscopic variceal ligation' },
  EGD: { long: 'upper endoscopy' },
  EUS: { long: 'endoscopic ultrasound' },
  SAAG: { long: 'serum–ascites albumin gradient', a: 'a', the: true },
  SBP: { long: 'spontaneous bacterial peritonitis' },
  LVP: { long: 'large-volume paracentesis' },
  'HRS-AKI': { long: 'hepatorenal syndrome with acute kidney injury' },
  AKI: { long: 'acute kidney injury' },
  HE: { long: 'hepatic encephalopathy' },
  OHE: { long: 'overt hepatic encephalopathy' },
  HCC: { long: 'hepatocellular carcinoma' },
  PVT: { long: 'portal vein thrombosis', a: 'a' },
  IVC: { long: 'inferior vena cava', the: true },
  SVC: { long: 'superior vena cava', the: true },
  MASLD: { long: 'metabolic dysfunction–associated steatotic liver disease', a: 'a' },
  MASH: { long: 'metabolic dysfunction–associated steatohepatitis', a: 'a' },
  BMI: { long: 'body mass index', the: true },
  MAP: { long: 'mean arterial pressure', a: 'a', the: true },
  IAP: { long: 'intra-abdominal pressure', a: 'an', the: true },
  APP: { long: 'abdominal perfusion pressure', a: 'an', the: true },
  JVP: { long: 'jugular venous pressure', a: 'a', the: true },
  DOAC: { long: 'direct oral anticoagulant', a: 'a' },
  LMWH: { long: 'low-molecular-weight heparin', a: 'an' },
  PMN: { long: 'polymorphonuclear neutrophil', a: 'a' },
  SOS: { long: 'sinusoidal obstruction syndrome', a: 'an' },
  PSVD: { long: 'porto-sinusoidal vascular disorder', a: 'a' },
  NCPH: { long: 'noncirrhotic portal hypertension', a: 'an' },
  INR: { long: 'international normalized ratio', a: 'an', the: true },
};

/** The article before a spelled-out long form: "an" before a vowel letter ("an upper endoscopy"), else "a". */
const articleOfLong = (long: string): 'a' | 'an' => (/^[aeiou]/i.test(long) ? 'an' : 'a');
/** The article before the abbreviation itself. */
const articleOfAbbr = (k: string): 'a' | 'an' => GLOSSARY[k]!.a ?? (/^[AEFHILMNORSX]/.test(k) ? 'an' : 'a');

const KEYS = Object.keys(GLOSSARY).sort((x, y) => y.length - x.length);
const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** An abbreviation as a word of its own: not inside a compound, a name or a hyphenated run ("HVPG-guided", "ANTICIPATE-NASH"), a plural s allowed. */
const WORD = new RegExp(`(?<![\\w‑\\-/])(${KEYS.map(esc).join('|')})(s?)(?![\\w‑\\-/])`, 'g');
/** What a text is not changed in: a brace token and a link ("[label](term)"). */
const PROTECT = /(\{[^}]*\}|\[[^\]]*\]\([^)]*\))/;

const lc = (s: string): string => s.toLowerCase();
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** The article just before `at` in `t`, when there is one ("a ", "an ", "A ", "An "): its start and its words. */
function articleBefore(t: string, at: number): { from: number; word: string } | null {
  const m = /\b(a|an|A|An) $/.exec(t.slice(Math.max(0, at - 4), at));
  return m ? { from: at - m[0].length, word: m[1]! } : null;
}
/** A sentence opens here (the start, or after a full stop, a question mark or a colon and a space, or a learner's paragraph mark). */
const opensSentence = (t: string, at: number): boolean => /(?:^|[.?!:¶] |\n)$/.test(t.slice(Math.max(0, at - 3), at));

/** Words after which a measure needs no "the" of its own: a determiner, a possessive, a join or a list comma. */
const NO_THE = new Set([
  'the', 'a', 'an', 'his', 'her', 'its', 'their', 'our', 'this', 'that', 'these', 'those', 'each', 'any', 'no', 'every', 'both',
  'and', 'or', 'nor', 'than', 'vs', 'versus', 'plus', 'minus', 'not',
  // (an adjective or a noun that qualifies the measure: "an elevated jugular venous pressure (JVP)", never "an elevated the ...": sites 7, stiffness 11, varices 9, 17 Dec)
  'elevated', 'raised', 'high', 'higher', 'highest', 'low', 'lower', 'lowest', 'normal', 'abnormal', 'different', 'same', 'other', 'another', 'half', 'whole', 'total', 'mean',
  'patient', 'patients', 'guided', 'falling', 'rising', 'mm', 'criteria', 'new', 'similar', 'such', 'single', 'true', 'near', 'baseline', 'resting',
]);
/** A word that can only qualify a noun ("-ous", "-ic", "-al", "-ive", a possessive): the measure after it takes no "the". */
const QUALIFIES = /(?:ous|ic|al|ive|['’]s)$/;

/** One text of one scope: `done` is the set of abbreviations already spelled out in the scope, and it grows. */
export function spellText(text: string, done: Set<string>): string {
  if (!text) return text;
  return text.split(PROTECT).map((seg, n) => (n % 2 ? seg : spellSegment(seg, done))).join('');
}
function spellSegment(seg: string, done: Set<string>): string {
  // (a later definition in the same words as the table's, once the abbreviation is spelled out: "the hepatic venous pressure gradient (HVPG)" is "the HVPG")
  let t = seg;
  for (const k of done) {
    const re = new RegExp(`(?:\\b(a|an|A|An) )?(?<![\\w\u2011-])${esc(GLOSSARY[k]!.long)} \\(${esc(k)}(s?)\\)`, 'gi');
    t = t.replace(re, (_m: string, art: string | undefined, pl: string) => {
      const a2 = articleOfAbbr(k);
      return `${art ? `${art[0] === art[0]!.toUpperCase() ? cap(a2) : a2} ` : ''}${k}${pl}`;
    });
  }
  let out = '', last = 0;
  // (a line that is an equation, "HVPG = WHVP − FHVP", is read as it stands: the words around it spell the terms out)
  if (/ = /.test(t)) return t;
  for (const m of t.matchAll(WORD)) {
    const k = m[1]!, pl = m[2]!, at = m.index!;
    // (a talk's title named in quotes keeps its words: “MASLD and portal hypertension”)
    if (done.has(k) || t.lastIndexOf('“', at) > t.lastIndexOf('”', at)) continue;
    const long = GLOSSARY[k]!.long, plong = pl ? `${long}s` : long;
    const before = t.slice(Math.max(0, at - 120), at), after = t.slice(at + m[0].length, at + m[0].length + 100);
    // (already a definition: "(HVPG)" or "(CSPH, ...", "HVPG (hepatic venous pressure gradient)", or the long form just before: "the hepatic venous pressure gradient, or HVPG")
    const defined = /\($/.test(before) || new RegExp(`^ \\(${esc(lc(long))}`).test(lc(after)) || lc(before).replace(/[^a-z–-]+/g, ' ').includes(lc(long));
    done.add(k);
    if (defined) continue;
    const art = articleBefore(t, at);
    // (a measure spelled out takes its "the" where nothing stands before it: "Read the serum–ascites albumin gradient (SAAG)", "The hepatic venous pressure gradient (HVPG) falls")
    const prev = /([A-Za-z’']+)[ ]$/.exec(t.slice(Math.max(0, at - 20), at))?.[1]?.toLowerCase();
    const bare = !art && !!GLOSSARY[k]!.the && (at === 0 || !prev ? at === 0 || /[.?!:¶] $|\n$/.test(t.slice(Math.max(0, at - 3), at)) : !NO_THE.has(prev) && !QUALIFIES.test(prev));
    const lead = art ? art.from : at, said = opensSentence(t, lead) ? cap(plong) : plong;
    const article = art ? `${art.word[0] === 'A' ? cap(articleOfLong(long)) : articleOfLong(long)} ` : '';
    // (a sentence that opens with the abbreviation opens with the long form: "Hepatic venous pressure gradient (HVPG) is ...")
    const named = bare ? (opensSentence(t, lead) ? `The ${plong}` : `the ${plong}`) : art ? plong : said;
    out += t.slice(last, lead) + article + named + ` (${k}${pl})`;
    last = at + m[0].length;
  }
  return out + t.slice(last);
}

/** A talk with each abbreviation spelled out where the notes first print it. The cover (summary, aims) and the chapter (every slide's words in the order they print, then the quick check)
 *  are two scopes. Titles, kickers and sources are left as they are. */
export function spellOut(d: Deck): Deck {
  const cover = new Set<string>(), body = new Set<string>();
  const summary = spellText(d.summary, cover), objectives = d.objectives.map((o) => spellText(o, cover));
  const slides = d.slides.map((s): Slide => {
    const line = spellText(s.line ?? '', body), vignette = s.vignette ? spellText(s.vignette, body) : s.vignette, caveat = s.caveat ? spellText(s.caveat, body) : s.caveat;
    const notes = s.notes ? spellText(s.notes, body) : s.notes;
    const question = s.question ? spellText(s.question, body) : s.question, caseQ = s.caseQ ? spellText(s.caseQ, body) : s.caseQ;
    const ask: Slide['ask'] = s.ask ? [spellText(s.ask[0], body), spellText(s.ask[1], body)] : s.ask;
    return { ...s, ...(s.line ? { line } : {}), vignette, caveat, notes, question, caseQ, ask };
  });
  const checks = d.checks.map(([q, a]) => [spellText(q, body), spellText(a, body)] as [string, string]);
  return { ...d, summary, objectives, slides, checks };
}
