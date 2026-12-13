// Where the case is (ui/case/run.ts writes it; the case bar and the stop card read it). Written when a stop is reached or left and about seven times a second while the days run (the day
// number the bar says), never per frame.
import { create } from 'zustand';
import type { Series } from '../bigtime/record.ts';
import type { View } from '../timeline/story-view.ts';
import type { CasePhase, Stop } from './types.ts';

export interface CaseState {
  phase: CasePhase;
  /** the model patient being played */
  id: string | null;
  stops: Stop[];
  /** the story the stops are of, made from the baked course when the case starts (case/story.ts): the cards' numbers read it, never the live record */
  story: View | null;
  /** the belly's litres along the baked days (case/rate.ts ascDays): what the Ascites card's balance reads */
  asc: Series | null;
  /** the stop the case is at, or last left */
  at: number;
  /** the stop the days are running to (on the way), else null */
  to: number | null;
  /** the day the bar says */
  day: number;
  /** on the way, and paused */
  paused: boolean;
  /** left: the day the patient became the learner's own (the line over the play bar says it); null otherwise */
  leftDay: number | null;
}

export const CASE_OFF: CaseState = { phase: 'off', id: null, stops: [], story: null, asc: null, at: 0, to: null, day: 0, paused: false, leftDay: null };
export const useCase = create<CaseState>(() => ({ ...CASE_OFF }));

/** The case's only writers: every move from one phase to another is one of these (run.ts walks the days and guard.ts asks before a step leaves the case; neither writes the store itself). */
export const caseMoves = {
  /** a case starts at its first stop */
  begin: (id: string, stops: Stop[], story: View | null, asc: Series | null): void => useCase.setState({ ...CASE_OFF, phase: 'stop', id, stops, story, asc, at: 0, day: stops[0]!.day }),
  /** standing at stop `i`, on `day` */
  standAt: (i: number, day: number): void => useCase.setState({ phase: 'stop', at: i, to: null, day, paused: false }),
  /** the case taken back from `left`: the course's own stops, story and ascites again, standing at stop `i` */
  takenBack: (stops: Stop[], story: View | null, asc: Series | null, i: number): void =>
    useCase.setState({ phase: 'stop', stops, story, asc, at: i, to: null, day: stops[i]!.day, paused: false, leftDay: null }),
  /** on the way to stop `i` */
  travelTo: (i: number): void => useCase.setState({ phase: 'travel', to: i, paused: false }),
  /** the day the bar says, while the days run */
  setDay: (day: number): void => useCase.setState({ day }),
  /** paused on the way (the day it stopped at, when the walk knows it) */
  pause: (day?: number): void => useCase.setState(day === undefined ? { paused: true } : { paused: true, day }),
  resume: (): void => useCase.setState({ paused: false }),
  /** the patient is the learner's own from `day` */
  leftAt: (day: number): void => useCase.setState({ phase: 'left', to: null, paused: false, day, leftDay: day }),
  end: (): void => useCase.setState({ ...CASE_OFF }),
};
