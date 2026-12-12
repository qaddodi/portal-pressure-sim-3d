// "Yours": the patients From readings makes (2D main.js syncYours / openYours / forgetYours). The saved records live on this device (copied/yours-store.copied.js); the engine is
// told the whole list (the worker's `yours` message registers exactly those as presets) before one is loaded.
import { engine } from '../../engine/index.ts';
import { yoursRecord } from '../../engine/hales/portal/yours.js';
import { readYours, saveYours, removeYours } from './copied/yours-store.copied.js';

interface Rec { id: string; label: string }
/** One step of a patient made from readings (engine yours.js: cleanSteps): volume kept or given up, or settings set whole by dotted path. */
export type Step = { k: 'retain'; ml: number } | { k: 'set'; d: Record<string, number | boolean> };
const list = (): Rec[] => readYours() as Rec[];

/** Whether `id` is a patient made from readings that this device still holds. */
export const isYours = (id: string | null | undefined): boolean => !!id && id.startsWith('yours-') && list().some((r) => r.id === id);
/** Its name ("Cirrhosis 60% + Portal vein clot 40%"), or '' when it is not one. */
export const yoursName = (id: string | null | undefined): string => (id && id.startsWith('yours-') ? list().find((r) => r.id === id)?.label ?? '' : '');

/** The recipe of a patient made from readings, for a share link: the lesion family and its settings (never the readings, which stay on the device); null when `id` is not one. */
export function yoursRecipe(id: string | null | undefined): { f: string; p: Record<string, number>; steps?: unknown[] } | null {
  const r = id && id.startsWith('yours-') ? (readYours() as { id: string; f: string; p: Record<string, number>; steps?: unknown[] }[]).find((x) => x.id === id) : null;
  return r ? { f: r.f, p: { ...r.p }, ...(r.steps?.length ? { steps: structuredClone(r.steps) } : {}) } : null;
}
/** The steps a saved patient carries (what happened after its family made it: volume kept, a TIPS put on), in order; none for any other patient. */
export const yoursSteps = (id: string | null | undefined): Step[] => (yoursRecipe(id)?.steps ?? []) as Step[];

let told = '';
/** Tell the engine the saved list (once per list: a reload starts a new worker, which knows none). */
export async function syncYours(records: unknown[] = list()): Promise<void> {
  const sig = JSON.stringify(records);
  if (sig === told) return;
  await engine().request({ type: 'yours', list: records });
  told = sig;
}
/** Save the scenario (family f at settings p, made from `readings`) as a patient of this device and tell the engine. Returns its record, or null when the model cannot make it. */
export async function keepYours(f: string, p: unknown, readings: unknown, steps: unknown = null): Promise<Rec | null> {
  const { list: all, rec } = saveYours(f, p, readings, steps) as { list: unknown[]; rec: Rec | null };
  if (!rec) return null;
  await syncYours(all);
  return rec;
}
/** A shared link's patient made from readings, taken onto this device (its recipe only, no readings). The patient's id; null when the model cannot make it; false when this device already
 *  holds the most saved patients it can (12) and this is not one of them: nothing is saved then, so a link never pushes out a saved patient and its readings (12 Dec 2026 outside review H1).
 *  A patient the device already holds keeps its own record, readings and all. */
export async function adoptShared(y: { f: string; p: Record<string, number>; steps?: unknown[] }): Promise<string | null | false> {
  const want = yoursRecord(y.f, y.p, {}, 0, y.steps ?? null) as { id: string } | null;
  if (!want) return null;
  if (isYours(want.id)) return want.id;
  const { list: all, rec, full } = saveYours(y.f, y.p, {}, y.steps ?? null, true) as { list: unknown[]; rec: Rec | null; full?: boolean };
  if (full) return false;
  if (!rec) return null;
  await syncYours(all);
  return rec.id;
}
export const forgetYours = (id: string): Promise<void> => syncYours(removeYours(id) as unknown[]);
