// A paper on a slide: the study card (tool kind 'study', docs/approved/study-card.md). One record of seven plain facts (the year, the journal, who was studied, what was counted, what was found,
// the limit, where), written once on the slide's `tool`, and read from there by every place that shows the paper: the data card (ui/charts/study), the question card's lead-in (ui/cards/StudyAsk.tsx)
// and the room's reveal (ui/cards/InteractControls.tsx). Nothing about the paper is typed twice.
//
//   tool: { kind: 'study', authors, year, journal, who, counted, found, limit, where, pmid? }
//     authors  the first author's name as the card is titled ("Garcia-Tsao")
//     who      the people (or animals) studied, as the paper counted them
//     counted  what was measured or counted, and for how long
//     found    what it found, with its number
//     limit    what the paper cannot tell you
//     where    the country and centre(s) it was done in
//     pmid     the PubMed id the facts were read against (kept for the next reader; not drawn)
export interface Study { authors: string; year: number; journal: string; who: string; counted: string; found: string; limit: string; where: string; pmid?: string }

/** The facts in the order the card prints them, with the words that label each. */
export const STUDY_ROWS = [['who', 'Who'], ['counted', 'Counted'], ['found', 'Found'], ['limit', 'Limit'], ['where', 'Where']] as const;
export type StudyRow = (typeof STUDY_ROWS)[number][0];

/** The least and most a fact may run to, in characters: a card holds a line or two of each, never a paragraph. */
export const STUDY_WORDS = { min: 3, max: 260 } as const;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim();

/** What is wrong with a study in plain words (empty: the card can be drawn). */
export function studyProblems(x: unknown): string[] {
  if (!isObj(x)) return ['a study is { authors, year, journal, who, counted, found, limit, where }'];
  const bad: string[] = [];
  if (!text(x.authors)) bad.push('“authors” (the first author) is empty');
  if (!text(x.journal)) bad.push('“journal” is empty');
  if (!(typeof x.year === 'number' && Number.isInteger(x.year) && x.year >= 1800 && x.year <= 2100)) bad.push('“year” is a whole year such as 1985');
  for (const [k, name] of STUDY_ROWS) {
    const v = x[k];
    if (!text(v)) bad.push(`“${k}” (${name.toLowerCase()}) is empty`);
    else if (v.trim().length > STUDY_WORDS.max) bad.push(`“${k}” runs to ${v.trim().length} characters; the card holds ${STUDY_WORDS.max}`);
  }
  if (x.pmid != null && !/^\d{4,9}$/.test(String(x.pmid))) bad.push('“pmid” is the PubMed number, digits only');
  return bad;
}

/** The slide's study, or null (no study on the tool, or one the card cannot draw). */
export function studyOf(tool: unknown): Study | null {
  if (!isObj(tool) || tool.kind !== 'study' || studyProblems(tool).length) return null;
  // (studyProblems has just held every field to its type)
  const str = (k: string): string => String(tool[k]).trim();
  const s: Study = {
    authors: str('authors'), year: Number(tool.year), journal: str('journal'),
    who: str('who'), counted: str('counted'), found: str('found'), limit: str('limit'), where: str('where'),
  };
  return tool.pmid != null ? { ...s, pmid: String(tool.pmid) } : s;
}

/** The card's title: who, and when ("Garcia-Tsao 1985"). */
export const studyTitle = (s: Pick<Study, 'authors' | 'year'>): string => `${s.authors} ${s.year}`;
/** The question card's kicker, where a case card says "Case": the year and the journal. */
export const studyKicker = (s: Pick<Study, 'year' | 'journal'>): string => `${s.year} · ${s.journal}`;

/** The card in a sentence for a screen reader and the printed notes. */
export function studyWords(s: Study): string {
  return `${studyTitle(s)}, ${s.journal}. ${STUDY_ROWS.map(([k, name]) => `${name}: ${s[k].replace(/[.!?]+$/, '')}.`).join(' ')}`;
}
