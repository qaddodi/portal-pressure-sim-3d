// The study card as a printed table (the Lecture notes): the paper's facts as rows, the finding's numbers at the right of their words, not set large over a bar (the card's own drawing).
// The same table as a trial's (trial/paper.ts), so a paper beside a trial reads as one family. Pure.
import { placeStated, type Study } from '../../../decks/study.ts';
import { tableLayout, type Row } from '../trial/paper.ts';
import type { TrialLayout } from '../trial/model.ts';
import type { Measure } from '../flows/layout.ts';

/** The rows of a paper's table: who, the finding (its numbers at the right), the limit, and where when the paper says. */
export function studyPaperRows(s: Study): Row[] {
  const r = s.result;
  const rows: Row[] = r
    ? [{ label: 'Who', lines: [{ t: s.who }] }, { label: 'Found', lines: [{ t: r.what }, ...r.numbers.map((m) => ({ t: m.label, fig: m.value }))] }]
    : [{ label: 'Who', lines: [{ t: s.who }] }, { label: 'Counted', lines: [{ t: s.counted }] }, { label: 'Found', lines: [{ t: s.found }] }];
  rows.push({ label: 'Limit', lines: [{ t: s.limit }] });
  if (placeStated(s.where)) rows.push({ label: 'Where', lines: [{ t: s.where }] });
  return rows;
}

export const studyPaperLayout = (s: Study, W: number, f: number, meas: Measure): TrialLayout => tableLayout(s.authors, `${s.journal} ${s.year}`, studyPaperRows(s), W, f, meas);
