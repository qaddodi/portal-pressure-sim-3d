// The talk's patient: a slide that names one (`model`: a preset and its parameter changes, the deck's `preset` and `params`) has it loaded when the slide comes up;
// a slide that names none keeps the patient it is on. A start remembers the patient the person was on and leaving puts that patient back.
import { engine, useEngine } from '../../engine/index.ts';
import { useUi } from '../ui-store.ts';
import { useShell } from '../shell/store.ts';
import { loadPatient } from '../patients/index.ts';
import { beginNavigation } from '../patients/switching.ts';
import { patient, setParams, setPresetId } from '../../engine/store.ts';
import { timeline, patientLabel } from '../timeline/index.ts';
import { snapsOf } from '../../decks/hp/calc.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { MORPH_ONE_MS } from '../../decks/hp/slide-motion.ts';
import { sendParams } from '../../engine/params-send.ts';
import { deepMerge } from '../../engine/hales/portal/scenario.js';
import { presetBase, presetStarted, rebase } from '../action/params.ts';
import { createBank, idbBankStore, modelBank } from './model-bank.ts';
import { engineKey } from '../charts/baked/key.ts';
import type { ToWorker } from '../../engine/hales/host/protocol.d.ts';
import type { SlideModel } from '../../decks/schema.ts';
import type { Stop, Pos } from '../deck/presenter-machine.ts';

export const modelAt = (stops: Stop[], pos: Pos): SlideModel | null => { const s = stops[pos.stop]; return s?.kind === 'slide' ? s.slide.model ?? null : null; };

/** The first slide's patient (the title and the outline stand on it). */
export const firstModel = (stops: Stop[]): SlideModel | null => { for (const s of stops) if (s.kind === 'slide') return s.slide.model ?? null; return null; };

/** The parameters a slide asks for on the patient that is already loaded: the preset's own settings with the slide's changes merged on, not the current ones (Plan 32 gate 3). */
export function slideParams(slide: object, base: unknown = presetBase()): unknown {
  return base && typeof base === 'object' ? deepMerge(structuredClone(base) as Record<string, unknown>, slide as Record<string, unknown>) : slide;
}
let token = 0;
/** The patients made so far (model-bank.ts): the static capture puts a slide's patient back with one restore, made once on the second engine and kept for the next run. */
export const patients = createBank(
  engineKey,
  async (preset, params) => {
    const r = await snapsOf(params ? [{ preset }, { params: params as Record<string, unknown> }] : [{ preset }]);
    const own = r[0]!, end = r[r.length - 1]!;
    return { own: { snap: own.snap, params: own.params }, end: { snap: end.snap, params: end.params } };
  },
  idbBankStore(),
);
/** A slide's patient as a direct state set: the patient's end state restored whole (no morph, no load under a cover, no settle), the page's records told as a new patient's are. */
async function applyBanked(m: SlideModel, mine: number): Promise<boolean> {
  const { e } = await patients.get(m.preset, m.params ?? null);
  if (mine !== token) return false;
  const fresh = useEngine.getState().presetId !== m.preset;
  engine().send({ type: 'restore', snap: e.end.snap as Extract<ToWorker, { type: 'restore' }>['snap'] });
  setParams(e.end.params as Parameters<typeof setParams>[0]);
  if (fresh) {
    presetStarted(m.preset, e.own.params as Parameters<typeof presetStarted>[1]);
    setPresetId(m.preset); useShell.getState().setPatientId(m.preset); timeline.reset(patientLabel(m.preset));
  }
  if (m.params) rebase();
  return true;
}
/** Loads a slide's patient; the newest ask wins (a second tap meanwhile drops the first). A first patient is put in under the start's cover; a later one blends in:
 *  its state is computed on the second engine and the live figure eases from the old patient's colours and values to the new one's (the slide deck's way, decks/hp/link.ts), never a cut and never a dim. */
export async function applyModel(m: SlideModel, blend = false): Promise<boolean> {
  const mine = ++token;
  if (!modelBank.on) modelBank.bypassed++;
  else {
    modelBank.requests++;
    try { return await applyBanked(m, mine); } catch (e) {
      if (mine !== token) return false;
      // (the bank could not make it: the patient is put in the way a person's tap does, below; the reason is kept for the README)
      modelBank.failed.push(`${m.preset}: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    }
  }
  if (useEngine.getState().presetId !== m.preset) {
    if (blend) {
      try {
        // (the patient is made once: from the bank when this page or a visit before made it, ready ahead when the slide before asked, prefetchModel)
        const { e } = await patients.get(m.preset, m.params ?? null);
        if (mine !== token) return false;
        engine().send({ type: 'morph', snap: e.end.snap, ms: MORPH_ONE_MS });
        // (the page keeps and changes these parameters: its copy is its own, the bank's stays as made)
        setParams(structuredClone(e.end.params) as Parameters<typeof setParams>[0]);
        presetStarted(m.preset, structuredClone(e.own.params) as Parameters<typeof presetStarted>[1]);
        if (m.params) rebase();   // (the new patient's own settings are the base; the slide's changes are the talk's, not his)
        setPresetId(m.preset); useShell.getState().setPatientId(m.preset); timeline.reset(patientLabel(m.preset));   // (what loadPatient does for a new patient, less the cut)
        return true;
      } catch { if (mine !== token) return false; /* the second engine is down: the patient is put in whole, below */ }
    }
    const ok = (await loadPatient(m.preset, { as: 'quiet' })) && mine === token;
    if (ok && m.params) { sendParams(m.params, { settle: true }); rebase(); }   // (the new patient's own settings are the base; the slide's changes are the talk's, not his)
    return ok;
  }
  if (!m.params) return true;
  sendParams(slideParams(m.params), { settle: true, replace: true });   // (the slide's patient is the preset's own settings plus the slide's: never the leftover of a slider on the last one)
  rebase();
  return true;
}

/**
 * The patient to put in at this position: the slide's own, else (only when nothing has been put in yet) the first slide's, and only for a talk that opens on its title or its first slide,
 * where the outline stands on it. A talk that opens deeper (a link, the capture) on a slide with no patient of its own is on the patient the chain of states gives it (decks/hp/link.ts
 * eases the figure to it): putting the first slide's in, which lands later than that ease, left the live model on the opening patient while the slide's own state was another's
 * (HVPG talk slide 11, 12 Dec: words at the live 11.2, the ladder at the slide's 3.2).
 */
export function modelFor(stops: Stop[], pos: Pos, seen: SlideModel | null): SlideModel | null {
  const own = modelAt(stops, pos);
  if (own || seen !== null) return own;
  const first = stops.findIndex((s) => s.kind === 'slide');
  return pos.stop <= first ? firstModel(stops) : null;
}

/** Asks the bank for the patient the next slide's model will blend to, ahead of the learner (a model whose preset is the one already on the figure loads no patient). Nothing is shown. */
export function prefetchModel(stops: Stop[], pos: Pos): void {
  const next = stops[pos.stop + 1], m = next?.kind === 'slide' ? next.slide.model : undefined;
  if (!m || m.preset === (modelAt(stops, pos)?.preset ?? useEngine.getState().presetId)) return;
  void patients.get(m.preset, m.params ?? null).catch(() => undefined);
}

export function linkModel(): () => void {
  let seen: SlideModel | null = null;
  const sync = () => {
    const { stops, pos } = useUi.getState();
    if (!stops.length) return;
    prefetchModel(stops, pos);
    // (the outline stands on the first slide's patient, it is in under the start's cover, never dipped in)
    const m = modelFor(stops, pos, seen);
    if (m && m !== seen) {
      const blend = seen !== null;   // (the first slide's patient is in before the talk is seen)
      seen = m; void applyModel(m, blend);
    }
  };
  sync();
  // (a talk with no states of its own, one of his, has its patient kept over an aside; the others are put back by their slide's state, decks/hp/link.ts)
  let kept: Saved | null = null;
  return useUi.subscribe((s, p) => {
    if (s.aside && !p.aside) kept = p.deck && !copiedOf(p.deck.id) ? captureSaved() : null;
    if (p.aside && !s.aside && s.deck && kept) {
      const was = kept, back = s.pos;
      kept = null; seen = null; token++;
      void restoreSaved(was, () => useUi.getState().pos === back).then(sync);
      return;
    }
    if (s.pos !== p.pos || s.stops !== p.stops) sync();
  });
}

export interface Saved { preset: string | null; params: unknown }
/** The patient on the figure now, kept when a talk starts. */
export const captureSaved = (): Saved => ({ preset: useEngine.getState().presetId, params: patient.params ? structuredClone(patient.params) : null });
/** Puts the patient back (the preset and its parameters), unless `still` says something newer has the figure (a talk, or a patient chosen meanwhile). */
export async function restoreSaved(s: Saved, still: () => boolean = () => true): Promise<void> {
  if (!s.preset) return;
  const newest = beginNavigation(), isCurrent = () => still() && newest();
  if (!(await loadPatient(s.preset, { as: 'quiet', isCurrent })) || !isCurrent()) return;
  if (s.params) sendParams(s.params, { settle: true, replace: true });   // (the base stays the loaded preset's own settings: what he had changed before the talk is still his, listed in Treat)
  useShell.getState().setPatientId(s.preset);
}
