// Patients: loading one, restarting it, and the name the shell shows. The same message every load sends: one `preset` request; the model's first frames of
// the new patient replace the old at once (a `jump` frame, nothing blends across it); the timeline starts over with the patient's name; Compare ends on a restart (restartPatient).
import type { Params } from '../../shared/params-type.ts';
import { engine, useEngine, onForeignPatient } from '../../engine/index.ts';
import { patient, setParams, setPresetId } from '../../engine/store.ts';
import { sendParams } from '../../engine/params-send.ts';
import { sanitizeParams } from '../../engine/hales/portal/scenario.js';
import { presetStarted } from '../action/params.ts';
import { useShell } from '../shell/store.ts';
import { UI } from '../strings.generated.ts';
import { PATIENT_FAILED } from '../shell/words.ts';
import { timeline, patientLabel } from '../timeline/index.ts';
import { useCompare } from '../compare/store.ts';
import { isYours, syncYours } from '../readings/yours.ts';
import { engineIdOf, madeParams } from './catalog.ts';
import { replayYoursSteps } from './steps.ts';
import { switchBegins, switchLands, switchEnds, keepPart, beginNavigation } from './switching.ts';
import { isHistory } from '../histories/meta.ts';
import { openHistory, historyLetGo, putHistoryBack } from '../histories/open.ts';
import { caseAsk } from '../case/guard.ts';

let loadGen = 0;
/** How a patient is being opened: `switch` (the learner's own: the session it replaces is kept, with an Undo), `restart` (the same, in Restart's words),
 *  `quiet` (a talk's end, a case's start: not the learner's session, nothing kept, nothing said). */
export interface LoadOpts {
  as?: 'switch' | 'restart' | 'quiet';
  /** The ticket of the choice this load belongs to (navigation.ts), when it was taken earlier than this call (a link takes its own when it is opened). Without one, the call takes it now. */
  isCurrent?: () => boolean;
}

/** Load a patient. Patients tapped in quick succession: the engine loads them in order, so only the last one's answer is applied. */
export async function loadPatient(id: string, opt: LoadOpts = {}): Promise<boolean> {
  const as = opt.as ?? 'switch';
  const yours = isYours(id);   // (a patient made from readings on this device: the engine is told the saved list first)
  if (!yours && !UI.presets.some((p) => p.id === id)) return false;
  // (the choice's ticket is taken now, before any wait: a slower earlier choice must not win over a later one, navigation.ts)
  const isCurrent = opt.isCurrent ?? beginNavigation();
  // (another patient ends a case: while one plays it asks first, case/guard.ts)
  const q = caseAsk('patient', patientLabel(id));
  if (q && !(await q)) return false;
  if (!isCurrent()) return false;
  const keeping = as !== 'quiet';
  const keep = keeping && (await keepPart.load()) ? keepPart.get() : null;
  if (!isCurrent()) return false;
  const kept = keep ? await keep.switchKeep.begin() : null;   // (the session this switch would lose, kept before anything changes: keep.ts)
  if (!isCurrent()) { keep?.switchKeep.replaced(); return false; }
  const gen = ++loadGen;
  historyLetGo();
  switchBegins();
  let params: Params;
  try {
    if (yours) await syncYours();
    // (overtaken while the saved list was told: no newer load has begun, so the numbers stop rolling)
    if (!isCurrent()) { if (gen === loadGen) switchEnds(); keep?.switchKeep.replaced(); return false; }
    params = (await engine().request<{ type: 'presetLoaded'; id: string; params: Params }>({ type: 'preset', id: engineIdOf(id) })).params;
  } catch (e) {
    if (gen === loadGen) { switchEnds(); useShell.getState().say(PATIENT_FAILED, 'bad'); keep?.switchKeep.ended(); } else keep?.switchKeep.replaced();
    console.error(e);
    return false;
  }
  if (gen !== loadGen || !isCurrent()) { if (gen === loadGen) switchEnds(); keep?.switchKeep.replaced(); return false; }
  const made = madeParams(id, params);
  params = sanitizeParams(made ?? params);   // (the figure reads this copy: it holds the clamped set the worker holds, audit W4)
  setParams(params); presetStarted(id, params as Parameters<typeof presetStarted>[1]);   // (the patient's own settings: the engine store keeps them, and Treat's change history starts from them)
  if (made) sendParams(params, { replace: true, settle: true });   // (the app's own patient: its preset is in the model, its changes go on now, settled)
  if (yours) replayYoursSteps(id);   // (what happened after its family made it: volume kept, a TIPS put on; once, on the patient just loaded, so opening it again never adds the volume twice)
  setPresetId(id);
  useShell.getState().setPatientId(id);
  timeline.reset(patientLabel(id));
  switchLands();
  keep?.switchKeep.landed(kept, keep.keepWords(as, patientLabel(id)));
  return true;
}

/** Restart: the current patient from its first moment, every change and the clock cleared, Compare ended. */
export async function restartPatient(): Promise<boolean> {
  // (a restart ends a case: while one plays it asks first, case/guard.ts)
  const q = caseAsk('restart');
  if (q && !(await q)) return false;
  useCompare.getState().stop();
  const id = useEngine.getState().presetId || 'healthy';
  // (the note, "Restarted", and its Undo are said where the patient lands: keep.ts)
  return await (isHistory(id) ? openHistory(id, { as: 'restart' }) : loadPatient(id, { as: 'restart' }));
}

/** The worker loaded a patient the page had turned down (a switch the stall gave up on, answered late) while the labels still name the one before: the labelled patient goes back into the worker
 *  with the settings the page holds for it. No question, nothing said or kept (the learner heard the switch failed). True when the worker holds the labelled patient again. */
export async function putPatientBack(): Promise<boolean> {
  const id = useEngine.getState().presetId;
  if (!id) return false;
  if (isHistory(id)) return putHistoryBack(id);
  const settings = patient.params == null ? null : structuredClone(patient.params);
  if (isYours(id)) await syncYours();
  await engine().request({ type: 'preset', id: engineIdOf(id) });
  if (settings != null) sendParams(settings, { replace: true, settle: true });
  return true;
}
onForeignPatient(putPatientBack);
