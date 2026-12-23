// How the talks sound (owner, 7 Dec 2026: the question slide "Which lever does carvedilol pull?" "doesn't make any sense and it's so much AI"). Every question a card asks, and every
// line a talk says, is what an attending would ask on rounds: plain words for the clinical thing, no figure of speech. One list, read by tests/deck-voice.test.ts over every field of
// every talk (cards, notes, quick checks, say lines) and by tests/say-lines.test.ts. A new phrase that sounds written by a machine is added here, with the sentence that showed it.
// A rule here is about the words only; the clinical substance of an answer is never judged by it.

export interface VoiceRule { id: string; why: string; re: RegExp }

/** Words a model reaches for and a person teaching fellows does not (human-writer list). */
export const AI_WORDS = new RegExp('\\b(' + [
  'delve', 'crucial', 'pivotal', 'robust', 'leverage[sd]?', 'landscape', 'tapestry', 'navigate', 'realm', 'multifaceted', 'seamless(ly)?', 'underscores?', 'showcases?',
  "let's dive", 'let us', 'key takeaways?', 'in conclusion', 'unpack(ing)?', 'deep dive', 'dive into', 'game.?changers?', 'sweet spot', 'journey', 'toolbox', 'playbook',
  'north star', "here's the thing", 'worth noting', "it's important to note", 'holistic', 'synergy', 'myriad',
].join('|') + ')\\b', 'i');

/** British spellings a US reader would not write (the stems; a rule below reads them). */
const BRITISH = 'centre|colour|tumour|litre|fibre|behaviour|neighbour|favour|labour|oestrogen|oesophag|aetiolog|haemo|haema|oedema|anaemi|diarrhoea|ischaemi'
  + '|caesarean|paediatric|foetal|commoner|commonest|whilst|programme|judgement';
export const VOICE: readonly VoiceRule[] = [
  { id: 'voice-ai-words', why: 'A word a model writes and an attending does not (the human-writer list)', re: AI_WORDS },
  // ("Which lever does carvedilol pull?" asked what the slide teaches in a figure of speech; the plain question is how the drug lowers portal pressure.)
  { id: 'voice-lever', why: 'A "lever" is a metaphor: name the thing (portal inflow, intrahepatic resistance, the drug) and ask how or why', re: /\blevers?\b/i },
  { id: 'voice-pull', why: 'Nothing "pulls" a lever or a drug effect: ask how the drug lowers, raises or acts on the reading', re: /\bpull(s|ed|ing)?\b/i },
  { id: 'voice-what-moved', why: '"What moved?" does not say what: ask what raised, lowered or explains the reading', re: /\bwhat moved\b|\bwhich (way|direction) do[^.?]{0,60}\bmove\b/i },
  { id: 'voice-trade', why: '"What does it trade?" is a riddle: ask for the trade-off or what the liver loses', re: /\bwhat (does|do|is) [^.?]{0,60}\btrades?\?/i },
  { id: 'voice-give-up', why: '"What does it give up?" is cute: say what the liver loses or what the downside is', re: /\bgives? up\b[^.?]*\?/i },
  { id: 'voice-cost', why: '"What does it cost?" in a clinical question: ask for the downside or the risk', re: /\bwhat (does|do|is|are) [^.?]{0,80}\bcosts?\b[^.?]*\?/i },
  { id: 'voice-first-move', why: '"The wrong first move" is chess: ask why it is not the right first treatment or step', re: /\b(first|wrong|right|next) move\b/i },
  // (owner, 15 Dec 2026, on the notes' "the decompensation it makes possible includes variceal bleeding and encephalopathy as well as ascites": "This kind of language is stupid and AI.
  //  Please humanize the language in ALL THE CONTENT." What a clinician says has the patient, the organ or the drug as its subject and a plain verb: "From there a patient can
  //  decompensate with ascites, variceal bleeding or encephalopathy." Each rule below is one construction that sentence, or one found beside it in the same pass over every talk, was
  //  built from. A rule is a net for the worst of it, never the standard: the standard is reading the line aloud as if on rounds.)
  { id: 'voice-makes-possible', why: 'An abstraction that "makes possible" or "becomes possible": say who can develop what ("from 10 mmHg a patient can develop varices")',
    re: /\b(?:makes?|made|making) (?:it |them |this )?possible\b|\bbecomes? possible\b/i },
  { id: 'voice-as-well-as', why: '"X as well as Y" is a list written backwards: say "X and Y", or "both X and Y"', re: /\bas well as\b/i },
  { id: 'voice-that-of', why: '"is that of" or "are those of" stands in for a noun: name it ("Resistance here means the whole portal circuit")', re: /\b(?:is|are|was|were) (?:that|those) of\b/i },
  { id: 'voice-written-connective', why: 'A connective nobody says at the bedside: use so, but, and, also',
    re: /\b(?:thereby|thus|hence|whereas|moreover|furthermore|additionally|notably|importantly|whilst|amongst)\b/i },
  { id: 'voice-hedge-stack', why: 'Two hedges on one verb ("may potentially help"): say what the study found, then its limit',
    re: /\b(?:may|might|could|can) (?:potentially|possibly|perhaps)\b|\b(?:potentially|possibly) (?:may|might|could)\b/i },
  { id: 'voice-officialese', why: 'Committee wording for a plain verb: "is shown by" (is diagnosed from), "serves as" (is), "in order to" (to), "prior to" (before), "utilize" (use), "resides" (sits)',
    re: /\bis shown by\b|\bserves? (?:as|to)\b|\bin order to\b|\bprior to\b|\butili[sz]\w*\b|\bresides?\b|\boriginat(?:es?|ing) (?:here|there|in|from)\b/i },
  { id: 'voice-figure-of-speech', why: 'A figure of speech where the physiology has a plain verb: a kidney does not "answer", filtration does not "outrun", an abdomen does not "stay dry" or "fill"',
    re: /\boutruns?\b|\bw[io]ns? back\b|\bstays? dry\b|\ba dry abdomen\b|\bfills? with ascites\b|\b(?:smaller|kidney['’]s) answer\b/i },
  { id: 'voice-lay', why: 'A lay word for a clinical one (docs/HUMANIZED-DESIGN.md section 4): the abdomen, a paracentesis',
    re: /\bbelly\b|\b(?:first|every|each|next|last|after the|of the|large-volume) tap\b/i },
  { id: 'voice-us-spelling', why: 'British spelling: the learners are US physicians, and the words are fixed in the talk, never by a print-only replacement',
    re: new RegExp(`\\b(?!haemophilus)(?:${BRITISH})\\w*`, 'i') },
];
