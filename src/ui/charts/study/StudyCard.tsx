import { Chart } from '../Chart.tsx';
import { studyFrame } from './frame.ts';
import { studyWords, type Study } from '../../../decks/study.ts';
import '../charts.css';

/** One paper (tool kind 'study', docs/approved/study-card.md): its year and journal, then who was studied, what was counted, what was found, the limit and where. The same drawing on every size;
 *  the paper's name is the card's own header (talk/tool-title.ts). */
export function StudyCard({ study }: { study: Study }) {
  return (
    <div className="pz-trial pz-study">
      <Chart tag="chart:study" deps={[JSON.stringify(study)]} label={studyWords(study)} build={(c) => studyFrame(study, c)} />
    </div>
  );
}
