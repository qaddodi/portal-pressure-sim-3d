// The answer is kept back while the question is up (owner, 2 Dec 2026: predict, then answer). A slide that asks (decks/schema.ts asksFirst) has two beats: its question, then its own
// words, data and state. The figure used to take the slide's own state at the stop, whatever the beat, so the answer (the 6 mm stent, the DIPS, the anticoagulation, the drug) was on the
// figure behind the question. Now, on the question's beat, the figure holds where the answer starts from, and eases to the slide's own state when the answer is shown.
//   'before'   the slide has no patient of its own (no `preset`): the slide before's state, where the talk stood when the question was asked
//   'patient'  the slide opens a patient (`preset`): that patient as it starts, with none of the slide's changes (params, action, days) laid on
//   null       nothing is kept back: the beat is not a question's, or the slide is the talk's first with no patient of its own, or it plays a time-lapse or a procedure from its own
//              earlier state (link.ts opens those on the state before already, `opensBefore`, `lapseStart`)
import { asksFirst, type Slide } from '../schema.ts';
import { startOf } from '../../ui/talk/fresh-bank.ts';

export type Hold = 'before' | 'patient' | null;

/** The fields of a built-in deck's copied slide the rule reads. */
export interface HoldSlide { preset?: string | null; presetDays?: number | null; procedure?: unknown; lapse?: unknown; compare?: unknown }

/** What the figure holds on this beat. `words`: the card the position shows ('case' on a question's beat). `i`: the slide's index in its deck. */
export function holdOf(slide: Pick<Slide, 'caseQ' | 'question' | 'interact'>, copied: HoldSlide | undefined, words: string, i: number): Hold {
  if (words !== 'case' || !asksFirst(slide) || !copied) return null;
  if (copied.lapse || copied.procedure) return null;
  if (copied.preset) return 'patient';
  return i > 0 ? 'before' : null;
}

const ready = new Map<string, unknown>();
const asked = new Set<string>();   // (a patient asked for ahead once: a failure is not asked again at every step)
const startKeyOf = (preset: string, days: number | null | undefined): string => `${preset}|${days ?? ''}`;

/** A patient as it starts, kept (fresh-bank.ts: in memory, in the browser's storage, in the talk's baked file, else made on the second engine): undefined until it is in (`again` runs once when it
 *  arrives), null if it could not be made (the slide's own state stands in). A second visit, or a patient asked for ahead (`prefetchStart`), is in at once. */
export function patientStart(preset: string, days: number | null | undefined, again: () => void): unknown {
  const key = startKeyOf(preset, days);
  if (ready.has(key)) return ready.get(key);
  void startOf(preset, days).then((s) => { ready.set(key, s.snap ?? null); }, () => { ready.set(key, null); }).then(again);
  return undefined;
}

/** What a position's slide asks of the figure on its question's beat, as the patient to have ready: the preset and days of a slide that opens a patient (hold 'patient'), else null. */
export function startNeeded(slide: Pick<Slide, 'caseQ' | 'question' | 'interact'>, copied: HoldSlide | undefined, i: number): { preset: string; days: number | null } | null {
  return holdOf(slide, copied, 'case', i) === 'patient' && copied?.preset ? { preset: copied.preset, days: copied.presetDays ?? null } : null;
}

/** Makes ready the patient a slide's question opens on, ahead of the learner (the next slide, beside warmControls). Nothing is laid on the figure: it only asks the bank. */
export function prefetchStart(slide: Pick<Slide, 'caseQ' | 'question' | 'interact'>, copied: HoldSlide | undefined, i: number): void {
  const need = startNeeded(slide, copied, i);
  if (!need) return;
  const key = startKeyOf(need.preset, need.days);
  if (ready.has(key) || asked.has(key)) return;
  asked.add(key);
  void startOf(need.preset, need.days).then((s) => { ready.set(key, s.snap ?? null); }, () => undefined);
}

const isRec = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** The patients a slide's compare buttons make from nothing: a button that names a preset and no params and no days of its own (decks/controls.ts compareRow, ui/talk/variant-state.ts: its step is
 *  `{ preset }`, which fresh-bank.ts reads from the talk's file). A lens, unit, gate or instrument button moves no model, and a button with params or days is worked out from the slide's own state. */
export function buttonStartsOf(slide: Pick<HoldSlide, 'compare'>): { preset: string; days: null }[] {
  const list = Array.isArray(slide.compare) ? (slide.compare as unknown[]).filter(isRec) : [];
  const plain = (o: Record<string, unknown>): o is Record<string, unknown> & { preset: string } =>
    typeof o.preset === 'string' && !o.lens && !o.unit && !o.gate && !isRec(o.tool) && !isRec(o.params) && !(typeof o.days === 'number' && o.days);
  return list.filter(plain).map((o) => ({ preset: o.preset, days: null }));
}

/** The patients a talk's questions open on, by key: what the build bakes into the talk's file (scripts/bake-starts.mjs). */
export function startsOfDeck(slides: readonly (Pick<Slide, 'caseQ' | 'question' | 'interact'> & HoldSlide)[]): { preset: string; days: number | null }[] {
  const seen = new Map<string, { preset: string; days: number | null }>();
  slides.forEach((s, i) => { const n = startNeeded(s, s, i); if (n) seen.set(startKeyOf(n.preset, n.days), n); });
  return [...seen.values()];
}

/** Every patient a talk makes from nothing and the page can read from the talk's file: its questions' (`startsOfDeck`) and its compare buttons' (`buttonStartsOf`), each once.
 *  A button's patient was left to the second engine on the learner's first visit (12 s for Cirrhosis and 17 s for Budd–Chiari in node: the Ascites "Where the pressure is" slide held its
 *  first press for them, 13 Dec capture 5ee9e342), as a question's was before the file. */
export function patientsOfDeck(slides: readonly (Pick<Slide, 'caseQ' | 'question' | 'interact'> & HoldSlide)[]): { preset: string; days: number | null }[] {
  const seen = new Map<string, { preset: string; days: number | null }>();
  for (const n of [...startsOfDeck(slides), ...slides.flatMap((s) => buttonStartsOf(s))]) seen.set(startKeyOf(n.preset, n.days), n);
  return [...seen.values()];
}
