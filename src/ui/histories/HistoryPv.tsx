// A model patient's card in the menu (look B, mock 2): what it is and how far along, the portal vein pressure over the whole course with its steps in words, what happened in a sentence, and
// the doors: Play the case (the story from the patient as they came, stop by stop: ui/case), Open patient (as they are today) and Open as a chart (the timeline chart with the whole history).
// It folds open under the row (the ⓘ) and shows beside the panel for a mouse. Its buttons follow the placement rules (docs/approved/buttons.md): Open as a chart is a text button on the
// title's row, Open patient and Play the case the foot's row, Play the case its one primary.
import { Chart } from '../charts/Chart.tsx';
import { courseScene } from './course-scene.ts';
import { useShell } from '../shell/store.ts';
import { openChart } from '../bigtime/open.ts';
import { openHistory } from './open.ts';
import { playCase } from '../case/doors.ts';
import { ActionRow, Button } from '../surface/Button.tsx';
import { STORY } from '../timeline/story-words.ts';
import { historyLimits, limitLines } from '../../clinical/model-limits.ts';
import type { HistoryMeta } from './types.ts';

/** Open the patient, then the menu goes; the chart too when asked (the chart waits for the patient's days: openHistory comes back once they are in). */
export async function openFromMenu(id: string, asChart: boolean): Promise<void> {
  if (!(await openHistory(id))) return;
  const sh = useShell.getState();
  if (asChart) openChart(); else sh.close();
}

/** Play the case, then the menu goes (it stays when the case could not start). */
export async function playFromMenu(id: string): Promise<void> {
  if (await playCase(id)) useShell.getState().close();
}

export function HistoryPv({ h }: { h: HistoryMeta }) {
  return (
    <div className="um-pv-in pt hh-pv">
      <span className="um-pv-meta">{`${h.group} · ${h.where}`}</span>
      <div className="hh-title"><h3>{h.name}</h3><Button kind="text" onClick={() => void openFromMenu(h.id, true)}>Open as a chart</Button></div>
      <span className="hp-cap">{`Portal vein pressure over ${h.months} months (0 to ${h.max} mmHg)`}</span>
      <div className="hh-course" aria-hidden="true"><Chart tag="menu-history" glide={false} deps={[h.id]} label={`${h.name}: portal vein pressure over the course`} build={(c) => courseScene(h, c)} /></div>
      <p>{h.story}</p>
      {historyLimits(h.id).length > 0 && <span className="hp-cap hh-lim">{limitLines(historyLimits(h.id))}</span>}
      <ActionRow className="hh-acts">
        <Button kind="secondary" onClick={() => void openFromMenu(h.id, false)}>Open patient</Button>
        <Button kind="primary" icon="play" onClick={() => void playFromMenu(h.id)}>{STORY.play}</Button>
      </ActionRow>
    </div>
  );
}
