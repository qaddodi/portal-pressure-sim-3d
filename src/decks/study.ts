// A paper on a slide: the study card (tool kind 'study', docs/approved/study-card.md). One record of seven plain facts (the year, the journal, who was studied, what was counted, what was found,
// the limit, where), written once on the slide's `tool`, and read from there by every place that shows the paper: the data card (ui/charts/study), the question card's lead-in (ui/cards/StudyAsk.tsx)
// and the room's reveal (ui/cards/InteractControls.tsx). Nothing about the paper is typed twice.
//
//   tool: { kind: 'study', authors, year, journal, who, counted, found, limit, where?, result?, draw?, pmid? }
//     authors  the first author's name as the card is titled ("Garcia-Tsao")
//     who      the people (or animals) studied, as the paper counted them
//     counted  what was measured or counted, and for how long
//     found    what it found, with its number
//     limit    what the paper cannot tell you
//     where    the country and centre(s) it was done in. Optional: a paper that does not say leaves it out (a line that only says "not given" is not drawn either)
//     result   the finding as numbers the card shows large (11 Dec, his pick A): { what, numbers: [{ value, label }, two or three] }, e.g.
//              { what: 'Free of rebleeding at one year', numbers: [{ value: '96%', label: 'on propranolol (38)' }, { value: '50%', label: 'on placebo (36)' }] }.
//              The first number is the one that leads. `found` stays: it is the sentence for the reveal, the printed notes and a card with no `result`.
//     pmid     the PubMed id the facts were read against (kept for the next reader; not drawn)
export interface StudyNumber { value: string; label: string }
export interface StudyResult { what: string; numbers: StudyNumber[] }
//     draw     the paper's own numbers as a picture on the question card (17 Dec, his pick B, /mnt/project-files/question-card-mocks/): optional, and only what the paper reports:
//              { of, groups: [{ label, n }, { label, n }], scale: { kind, title, unit, min, max, ticks, mark?, rows: [{ text, label, value, spread? }, …] } }
//              `of` finishes the line that starts with the total ("patients with cirrhosis…"); the two groups are the paper's own arms or strata (their sizes add up to the total) and
//              are drawn as one split bar
//              while the room is asked. The scale is drawn empty while asked and filled once the room has answered: kind 'share' = a bar from the left edge to each group's share (rows
//              in the groups' order),
//              kind 'mean' = a tick at each group's mean with one spread either side (`spread`, in the scale's unit), `mark` = a cut-off line the paper states ("none of the 49 had less than 12").
//              A paper that has no `draw` keeps the lead-in paragraph and the large numbers.
export interface StudyGroup { label: string; n: number }
export interface StudyRow { text: string; label: string; value: number; spread?: number }
export interface StudyScale { kind: 'share' | 'mean'; title: string; unit: string; min: number; max: number; ticks: number[]; mark?: { at: number; label: string }; rows: StudyRow[] }
export interface StudyDraw { of: string; groups: [StudyGroup, StudyGroup]; scale: StudyScale }
export interface Study {
  authors: string; year: number; journal: string; who: string; counted: string; found: string; limit: string;
  where?: string; result?: StudyResult; draw?: StudyDraw; pmid?: string;
}

/** The people in the picture: the two groups added up (the line that opens the card says it once). */
export const drawTotal = (d: StudyDraw): number => d.groups[0].n + d.groups[1].n;

/** Whether a `where` line says a place (a line that only says the paper does not give one is not a place). */
export const placeStated = (w: string | undefined): w is string => !!w && !/^\s*not\s+(given|stated|reported|available)\b/i.test(w);
/** The longest a result's number and its label may run to, in characters: the number is set large, in a column of its own. */
export const RESULT_WORDS = { value: 8, label: 40, what: 80 } as const;

/** The facts in the order the card prints them, with the words that label each. */
export const STUDY_ROWS = [['who', 'Who'], ['counted', 'Counted'], ['found', 'Found'], ['limit', 'Limit'], ['where', 'Where']] as const;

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
    if (k === 'where' && v == null) continue;
    if (!text(v)) bad.push(`“${k}” (${name.toLowerCase()}) is empty`);
    else if (v.trim().length > STUDY_WORDS.max) bad.push(`“${k}” runs to ${v.trim().length} characters; the card holds ${STUDY_WORDS.max}`);
  }
  if (x.result != null) bad.push(...resultProblems(x.result));
  if (x.draw != null) bad.push(...drawProblems(x.draw));
  if (x.pmid != null && !/^\d{4,9}$/.test(String(x.pmid))) bad.push('“pmid” is the PubMed number, digits only');
  return bad;
}

/** What is wrong with a card's picture in plain words (empty: it can be drawn). */
export function drawProblems(d: unknown): string[] {
  if (!isObj(d)) return ['“draw” is { of, groups, scale }'];
  const bad: string[] = [];
  if (!text(d.of)) bad.push('“draw.of” finishes the line after the total, such as “patients with cirrhosis”');
  const g = Array.isArray(d.groups) ? d.groups : [];
  const group = (x: unknown): boolean => isObj(x) && text(x.label) && typeof x.n === 'number' && Number.isInteger(x.n) && x.n > 0;
  if (g.length !== 2 || !g.every(group)) bad.push('“draw.groups” is two groups, each { label, n } with a whole number of people');
  const sc = d.scale;
  if (!isObj(sc)) return [...bad, '“draw.scale” is { kind, title, unit, min, max, ticks, rows }'];
  if (sc.kind !== 'share' && sc.kind !== 'mean') bad.push('“draw.scale.kind” is “share” or “mean”');
  if (!text(sc.title) || !text(sc.unit)) bad.push('“draw.scale” needs a title and a unit');
  const { min, max } = sc;
  if (typeof min !== 'number' || typeof max !== 'number' || !(max > min)) bad.push('“draw.scale” min and max are numbers, max above min');
  else {
    const inside = (v: unknown): boolean => typeof v === 'number' && v >= min && v <= max;
    if (!Array.isArray(sc.ticks) || sc.ticks.length < 2 || !sc.ticks.every(inside)) bad.push('“draw.scale.ticks” are numbers between min and max');
    if (sc.mark != null && !(isObj(sc.mark) && inside(sc.mark.at) && text(sc.mark.label))) bad.push('“draw.scale.mark” is { at, label } inside the scale');
    const rows = Array.isArray(sc.rows) ? sc.rows : [];
    const row = (r: unknown): boolean => isObj(r) && text(r.text) && text(r.label) && inside(r.value) && (r.spread == null || (typeof r.spread === 'number' && r.spread > 0));
    if (rows.length !== 2 || !rows.every(row)) bad.push('“draw.scale.rows” is two rows, each { text, label, value, spread? } with its value on the scale');
  }
  return bad;
}

function resultProblems(r: unknown): string[] {
  if (!isObj(r)) return ['“result” is { what, numbers: [{ value, label }, …] }'];
  const bad: string[] = [];
  if (!text(r.what) || r.what.trim().length > RESULT_WORDS.what) bad.push(`“result.what” is what the numbers count, up to ${RESULT_WORDS.what} characters`);
  const n = Array.isArray(r.numbers) ? r.numbers : [];
  if (n.length < 2 || n.length > 3) bad.push('“result.numbers” holds two or three numbers');
  n.forEach((m, i) => {
    if (!isObj(m) || !text(m.value) || m.value.trim().length > RESULT_WORDS.value) bad.push(`result number ${i + 1}: “value” is a short number such as 96%`);
    if (!isObj(m) || !text(m.label) || m.label.trim().length > RESULT_WORDS.label) bad.push(`result number ${i + 1}: “label” says whose number it is, up to ${RESULT_WORDS.label} characters`);
  });
  return bad;
}

/** The slide's study, or null (no study on the tool, or one the card cannot draw). */
export function studyOf(tool: unknown): Study | null {
  if (!isObj(tool) || tool.kind !== 'study' || studyProblems(tool).length) return null;
  // (studyProblems has just held every field to its type)
  const str = (k: string): string => String(tool[k]).trim();
  const s: Study = {
    authors: str('authors'), year: Number(tool.year), journal: str('journal'),
    who: str('who'), counted: str('counted'), found: str('found'), limit: str('limit'),
  };
  if (tool.where != null) s.where = str('where');
  if (isObj(tool.result)) {
    const r = tool.result, nums = r.numbers as { value: unknown; label: unknown }[];
    s.result = { what: String(r.what).trim(), numbers: nums.map((m) => ({ value: String(m.value).trim(), label: String(m.label).trim() })) };
  }
  // (drawProblems has just held the picture to its type)
  if (isObj(tool.draw)) s.draw = tool.draw as unknown as StudyDraw;   // lint-ok unsafe-cast: studyProblems above has held it to StudyDraw
  return tool.pmid != null ? { ...s, pmid: String(tool.pmid) } : s;
}

/** The card's title: who, and when ("Garcia-Tsao 1985"). */
export const studyTitle = (s: Pick<Study, 'authors' | 'year'>): string => `${s.authors} ${s.year}`;
/** The question card's source line: who, as the paper is cited ("Garcia-Tsao et al."), and where and when. */
export const studySource = (s: Pick<Study, 'authors' | 'year' | 'journal'>): { who: string; where: string } => ({ who: `${s.authors} et al.`, where: `${s.journal} · ${s.year}` });
/** The question card's kicker, where a case card says "Case": the year and the journal. */
export const studyKicker = (s: Pick<Study, 'year' | 'journal'>): string => `${s.year} · ${s.journal}`;

/** The card in a sentence for a screen reader and the printed notes. */
export function studyWords(s: Study): string {
  const rows = STUDY_ROWS.filter(([k]) => k !== 'where' || placeStated(s.where));
  return `${studyTitle(s)}, ${s.journal}. ${rows.map(([k, name]) => `${name}: ${String(s[k]).replace(/[.!?]+$/, '')}.`).join(' ')}`;
}
