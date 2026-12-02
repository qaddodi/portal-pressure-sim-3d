// The session a patient switch or Restart would lose, kept and put back (review F-25; the rule is keep-core.ts, this is its wiring to the app's stores).
// A kept session is the whole of what the learner has made: the model's state now (clock, blood, bands: the worker's own snapshot), the settings, the change list Treat and Undo read,
// History (the timeline's entries, with their moments), and the days the chart draws. Putting it back is a switch of the figure as opening a patient is: one `restore`, a jump frame.
import { engine, onFrame, patient, useEngine } from '../../engine/index.ts';
import { setParams } from '../../engine/store.ts';
import { sanitizeParams } from '../../engine/hales/portal/scenario.js';
import { changeAhead, keepChanges, putChanges, type KeptChanges } from '../action/params.ts';
import { useShell } from '../shell/store.ts';
import { timeline, patientLabel, setUndoBeyond, republishUndo } from '../timeline/index.ts';
import type { Snap } from '../timeline/model.ts';
import { feed, type DayPoint } from '../tests/feed.ts';
import { useCase } from '../case/store.ts';
import { talkOn } from '../../state/deck.ts';
import { switchBegins, switchLands } from './switching.ts';
import { SwitchKeep } from './keep-core.ts';
import { KEEP_WORDS } from './keep-words.ts';

export interface KeptSession {
  presetId: string | null; patientId: string; label: string;
  snap: Snap;
  timeline: ReturnType<typeof timeline.save>;
  changes: KeptChanges;
  days: DayPoint[];
}

/** Something of the learner's is in it: a change, a jump or an event in History, a change in Treat's list, or the patient's days gone by. */
export const worthKeeping = (k: Pick<KeptSession, 'snap' | 'changes'> & { count: number }): boolean => k.count > 0 || k.snap.day > 0 || k.changes.past.length > 0;

/** A case is a read-only replay, played again in one tap (case/guard.ts), and a talk keeps the patient it found (talk.ts saved): neither is the learner's own session. */
const ownSession = (): boolean => !talkOn() && useCase.getState().phase === 'off';

/** The learner's own session as it stands (null in a talk or a case, or before a patient is in). */
export async function captureSession(): Promise<KeptSession | null> {
  if (!ownSession() || !patient.params) return null;
  timeline.flush();
  const reply = await engine().request({ type: 'snapshot' });
  const snap = 'snap' in reply ? (reply.snap as Snap | undefined) : undefined;
  if (!snap) return null;
  const state = useEngine.getState();
  return {
    presetId: state.presetId ?? null, patientId: useShell.getState().patientId, label: patientLabel(),
    snap, timeline: timeline.save(), changes: keepChanges(), days: structuredClone(feed.days),
  };
}

/** Put a kept session back: the model's moment, the settings, the change list, History and the days. */
export function putSession(k: KeptSession): void {
  changeAhead();
  switchBegins();
  const off = onFrame((f) => { if (f.jump) { off(); switchLands(); } });
  feed.seedDays(k.days);   // (laid in when the restored state's frame arrives: the chart draws the days as they were)
  engine().send({ type: 'restore', snap: k.snap });
  setParams(sanitizeParams(k.snap.params));
  putChanges(k.changes);
  useEngine.setState({ presetId: k.presetId });
  useShell.setState({ patientId: k.patientId });
  timeline.load(k.timeline as Parameters<typeof timeline.load>[0]);
}

export const switchKeep = new SwitchKeep<KeptSession>({
  capture: captureSession,
  worth: (k) => worthKeeping({ snap: k.snap, changes: k.changes, count: k.timeline.entries.filter((e) => e.kind !== 'start').length }),
  put: putSession,
  say: (text, action) => useShell.getState().say(text, 'info', action),
  usable: ownSession,
  changed: republishUndo,
}, KEEP_WORDS.undo, (k) => KEEP_WORDS.back(k.label || 'your last patient'));

/** The words for a switch to `id` (a patient) or a Restart. */
export const keepWords = (as: 'switch' | 'restart' | 'quiet', to: string) => (as === 'restart'
  ? { kept: KEEP_WORDS.restarted(to), plain: KEEP_WORDS.restartedPlain(to) }
  : { kept: KEEP_WORDS.switched(to), plain: null });
// The Undo key and the play bar's Undo reach it when History has nothing older to undo (timeline/index.ts): Undo walks back through everything that happened, the switch last.
setUndoBeyond({ can: () => switchKeep.has(), run: () => { void switchKeep.undo(); } });
