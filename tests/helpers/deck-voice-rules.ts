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
];
