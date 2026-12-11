// The paper on the question's card (docs/approved/study-card.md): who was studied and what was counted, as plain labelled lines over the question, so the room has the paper in front of it
// when it guesses. The finding, the limit and the place are not here: they are on the data card of the slide that follows, and the finding is what the room's reveal says.
import type { Study } from '../../decks/study.ts';

const ASK = [['who', 'Who'], ['counted', 'Counted']] as const;

export function StudyAsk({ study }: { study: Study }) {
  return (
    <dl className="pz-study-ask" aria-label={`${study.authors} ${study.year}, ${study.journal}`}>
      {ASK.map(([k, name]) => (
        <div key={k} className="pz-study-row"><dt>{name}</dt><dd>{study[k]}</dd></div>
      ))}
    </dl>
  );
}
