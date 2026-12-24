// The paper on the question's card (docs/approved/study-card.md; his pick B, 17 Dec 2026, /mnt/project-files/question-card-mocks/): the source line (who, where, when) at the head of
// the card, then who was studied.
// A paper with a `draw` (decks/study.ts) says it as one line, the total and who they were, over a split bar of its two groups, drawn once and kept in view; a paper without one keeps
// the paragraph that
// says who was studied and what was counted. The finding, the limit and the place are not here: the finding is what the reveal says, the rest is on the data card of the slide that follows.
import { drawTotal, studySource, type Study } from '../../decks/study.ts';
// (the one helper for a name dropped into a sentence: an acronym or a word with a capital inside keeps its case, "HVPG at the start" never "hVPG")
import { lcFirst } from '../shell/words.ts';

/** The source line: the first author "et al." in 600, the journal and year under it in the third ink. Set inside the case card's kicker (the one `pz-case-tag`), so a capture still finds it. */
export function StudySource({ study }: { study: Study }) {
  const s = studySource(study);
  return <><b className="pz-study-who">{s.who}</b><span className="pz-study-where">{s.where}</span></>;
}

export function StudyAsk({ study }: { study: Study }) {
  const d = study.draw;
  const label = `${study.authors} ${study.year}, ${study.journal}`;
  if (!d) {
    return (
      <p className="pz-study-ask" aria-label={label}>
        {/[.?!]$/.test(study.who) ? study.who : `${study.who}.`} <span className="pz-study-counted">Counted: {lcFirst(study.counted)}</span>
      </p>
    );
  }
  const [a, b] = d.groups;
  return (
    <div className="pz-study-ask pz-study-cohort" role="group" aria-label={`${label}. ${study.who}`}>
      <p className="pz-study-of"><b>{drawTotal(d)}</b> {d.of}</p>
      {/* (the bar is a picture of the two groups' sizes; the words under it say them, so it is hidden from a screen reader) */}
      <div className="pz-study-split" aria-hidden="true"><i style={{ flexGrow: a.n }} /><i style={{ flexGrow: b.n }} /></div>
      <p className="pz-study-groups"><span><b>{a.n}</b> {a.label}</span><span><b>{b.n}</b> {b.label}</span></p>
    </div>
  );
}

/** What the reveal says of a paper that gives its finding as numbers: what was counted, then the numbers large, the first in the accent
 *  (the same look as the data card's, ui/charts/study). A paper with
 *  a `draw` says them in its picture instead; this stays for a screen too short for the picture (`data-with-draw`, shown by the stylesheet only there). */
export function StudyResult({ study }: { study: Study }) {
  const r = study.result;
  if (!r) return null;
  return (
    <div className="pz-study-result" data-n={r.numbers.length} data-with-draw={study.draw ? '' : undefined}>
      <p className="pz-study-what">{r.what}</p>
      <ul className="pz-study-nums">
        {r.numbers.map((m, i) => <li key={i} data-lead={i === 0 ? '' : undefined}><b>{m.value}</b><span>{m.label}</span></li>)}
      </ul>
    </div>
  );
}
