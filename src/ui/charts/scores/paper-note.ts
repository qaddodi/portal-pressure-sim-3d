// The Child-Pugh card's guideline footnote prints once in a talk's notes, under the first card that has it (17 Dec review, kind I: ten-years, bleed-72h and tips-candidacy printed the same
// five grey lines under every score block). deckCharts opens a talk's pass; the slide whose card asks first keeps the note.
let owner: Map<string, string> | null = null;

/** Opens (a Map) or closes (null) the once-a-talk pass of the notes' charts. */
export const passOfNotes = (on: boolean): void => { owner = on ? new Map() : null; };

/** Whether the card of the slide with this page prefix (idPrefix, `pn3x`) prints the note: always outside a notes pass, in one only for the first slide that asked. */
export function printsNote(prefix: string): boolean {
  if (!owner) return true;
  const slide = /pn\d+x/.exec(prefix)?.[0] ?? prefix;
  const first = owner.get('scores') ?? slide;
  owner.set('scores', first);
  return first === slide;
}
