// Words follow US and Baveno VIII usage (the 2D app's wording rules over the words on the screen). The 3D app's words come from the 2D decks (the retired copy script), so
// the same word lists judge both; here they judge the text the cards on the screen hold. Pure over the report's cards part.
import { registerRule } from '../core/rules.copied.js';

interface W { id: string; why: string; re: RegExp }
/** Subset of the 2D wording.js rules that read a screen of words (the full list stays in the 2D app; docs/debug.md lists what is carried). */
export const WORDING: readonly W[] = [
  { id: 'wording-em-dash', why: 'No em-dash in learner text (owner); a lone dash standing for an empty table value is a placeholder, not text', re: /—/ },
  { id: 'wording-older-baveno', why: 'The guideline is Baveno VIII only, never VII (owner, 18 Nov 2026)', re: /Baveno\s*(VII\b(?!I)|7\b|V\b|VI\b)/ },
  { id: 'wording-guideline-file', why: 'A remark about the authoring source files ("guideline file") is no teaching (production review 28 Nov, P-24)', re: /guideline files?\b/i },
  { id: 'wording-british', why: 'American spelling (US physicians)', re: /\b(oesophag\w*|haemorrhag\w*|anaemi\w*|oedema|colour\w*|programme)\b/i },
  // (3 Dec 2026, learner-language review: these survived in histories, tiles, Tests and notes
  // because only the talks' cards were read. tests/learner-words.test.ts reads every learner surface with this list.)
  { id: 'wording-lay-belly', why: 'Lay word: the abdomen (HUMANIZED-DESIGN section 4, no lay words)', re: /\bbelly\b/i },
  { id: 'wording-lay-tap', why: 'Lay word: say paracentesis, not "the tap"', re: /\b(first|every|each|next|last|after the|of the|large-volume) tap\b/i },
  { id: 'wording-centre', why: 'American spelling: center', re: /\bcentres?\b/i },
  { id: 'wording-preemptive', why: 'One spelling: preemptive, as in the talks', re: /pre-emptive/i },
  { id: 'wording-child-pugh', why: 'One spelling: Child–Pugh with an en dash, as in the talks', re: /Child-Pugh/ },
  { id: 'wording-could-not',
    why: 'Notes talk to "you", with contractions: "couldn\u2019t", "didn\u2019t" (HUMANIZED-DESIGN section 4)',
    re: /\b(could not|did not (load|allow|save|work|finish|start|open|copy))\b/i },
  // (owner, 3 Dec 2026, C1: one term for the red signs on a varix)
  { id: 'wording-red-wale', why: 'One term: red wale marks (owner, 3 Dec 2026)', re: /red wale signs?\b|\bred signs\b/i },
  { id: 'wording-no-number', why: 'A value that was never worked out never reaches the page (production)', re: /\b(NaN|undefined|Infinity)\b/ },
  { id: 'wording-open-token', why: 'A {token} the page did not fill never reaches the page (production)', re: /\{[a-z>=<:0-9 ]*\}/i },
];

const wordsOf = (r: Record<string, any>): string[] => (r.words?.lines ?? []) as string[];
for (const w of WORDING) {
  registerRule({ id: w.id, family: 'wording', owner: 'src/decks/', why: w.why,
    check: (r: Record<string, any>) => wordsOf(r)
      .filter((t) => w.re.test(t) && !(w.id === 'wording-em-dash' && t.trim() === '—')).map((t) => ({ what: `"${t.slice(0, 90)}"`, where: 'on a card now' })) });
}
