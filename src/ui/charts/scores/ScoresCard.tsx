import { useContext, useId } from 'react';
import { Chart, ChartEnv } from '../Chart.tsx';
import { printsNote } from './paper-note.ts';
import { scoresFrame } from './frame.ts';
import { scoresOf, scoresWords, type ScoresIn } from './model.ts';
import '../charts.css';

/** Child–Pugh and MELD from a slide's case facts and the model's albumin (tool kind 'scores', or under a criteria card where the slide asks for it). */
export function ScoresCard({ facts, albumin = null, note: asked = true }: { facts: ScoresIn; albumin?: number | null; note?: boolean }) {
  let note = asked;
  const s = scoresOf(facts, albumin);
  const id = useId(), paper = !!useContext(ChartEnv)?.print;
  // (on paper the guideline footnote is told once in a talk: paper-note.ts)
  if (paper && note && !printsNote(id)) note = false;
  return (
    <div className="pz-stiff pz-scores">
      <Chart tag="chart:scores" deps={[JSON.stringify(facts), albumin, note]} label={scoresWords(s)} build={(c) => scoresFrame(s, c, { note })} />
    </div>
  );
}
