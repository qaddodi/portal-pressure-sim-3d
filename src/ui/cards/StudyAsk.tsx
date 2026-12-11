// The paper on the question's card (docs/approved/study-card.md): who was studied and what was counted, as one quiet paragraph over the question, so the room has the paper in front of it
// when it answers. The finding, the limit and the place are not here: the finding is what the reveal says (StudyResult below), the rest is on the data card of the slide that follows.
import type { Study } from '../../decks/study.ts';

export function StudyAsk({ study }: { study: Study }) {
  return (
    <p className="pz-study-ask" aria-label={`${study.authors} ${study.year}, ${study.journal}`}>
      {study.who} <span className="pz-study-counted">Counted: {lcFirst(study.counted)}</span>
    </p>
  );
}

const lcFirst = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);

/** What the reveal says of a paper that gives its finding as numbers: what was counted, then the numbers large, the first in the accent (the same look as the data card's, ui/charts/study). */
export function StudyResult({ study }: { study: Study }) {
  const r = study.result;
  if (!r) return null;
  return (
    <div className="pz-study-result" data-n={r.numbers.length}>
      <p className="pz-study-what">{r.what}</p>
      <ul className="pz-study-nums">
        {r.numbers.map((m, i) => <li key={i} data-lead={i === 0 ? '' : undefined}><b>{m.value}</b><span>{m.label}</span></li>)}
      </ul>
    </div>
  );
}
