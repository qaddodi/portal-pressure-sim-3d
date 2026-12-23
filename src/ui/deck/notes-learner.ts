// What the printed notes do for the reader: the speaker's cues left out, a note's paragraphs set apart, and the patient put over the key line (decks/say/learner.ts).
import type { NoteBlock } from './notes-model.ts';
import { PARA, patientFirst } from '../../decks/say/learner.ts';

/** A note's sentence that tells the speaker what to press ("Step through it with Next.", "Press Next to step through it: ..."): left off the learner's page. */
const forSpeaker = (t: string): boolean => /\bNext\b/.test(t) || /^Press\b/.test(t);
const forLearner = (t: string): string => t.split(/(?<=[.?!])\s+/).filter((x) => !forSpeaker(x)).join(' ');

/** The background as the paragraphs it prints. */
export const parasOf = (background: readonly string[]): string[] => background.flatMap((t) => t.split(PARA)).map((t) => forLearner(t.trim())).filter(Boolean);

/** The case taken out of what is on screen, to print over the key line, and the rest: only for a slide written for the reader; any other keeps its case where it was. */
export function patientOver(deckId: string, b: NoteBlock, screen: string): { patient: string; screen: string } {
  const p = patientFirst(deckId, b.parts[0]!.id) ? /<p class="case"[^>]*>[\s\S]*?<\/p>/.exec(screen)?.[0] : undefined;
  return p ? { patient: `<div class="screen">${p}</div>`, screen: screen.replace(p, '').replace('<div class="screen"></div>', '') } : { patient: '', screen };
}
