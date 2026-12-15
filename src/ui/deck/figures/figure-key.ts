// The key of one of Print notes' figures: a hash of everything that makes its picture and nothing else (plan /mnt/project-files/plans/notes-pdf-instant/round2.md; owner, 15 Dec 2026:
// "only change them if we actually change the slide views"): the figure asked for, the drawn slide's view (scene, beats, camera, lens, names, catheter, time-lapse, tool, controls),
// the patient the talk stands on up to that slide, the engine's commit (the readings on the figure are its numbers) and FIGURE_EPOCH. A slide's words are not in it, so a figure is kept
// (figures/keep.ts) until its view changes, not until the next build.
import pinned from '../../../engine/PINNED.json' with { type: 'json' };
import type { Deck, Slide } from '../../../decks/schema.ts';
import { copiedOf } from '../../../decks/hp/copied-of.ts';
import type { FigureAsk } from './blocks.ts';

/** Raised by hand when the way a figure is drawn changes for every figure (the scene's look, the names' style, the picture's framing or size): every key moves and every figure is drawn again. */
export const FIGURE_EPOCH = 1;

/** The fields of a slide that make its picture (never its words). */
const VIEW_FIELDS = ['shot', 'scene', 'beats', 'model', 'cath', 'lapse', 'tool', 'controls', 'split', 'sex', 'site', 'visual', 'table', 'ladder'] as const;
/** The fields of the 2D deck's slides that set the patient a slide stands on (blocks.ts patientStates). */
const PATIENT_FIELDS = ['preset', 'presetDays', 'params', 'action', 'days', 'relax', 'ramp', 'sameAs', 'procedure'] as const;

const pick = (o: unknown, keys: readonly string[]): Record<string, unknown> => {
  const r: Record<string, unknown> = {}, x = (o ?? {}) as Record<string, unknown>;
  for (const k of keys) if (x[k] !== undefined) r[k] = x[k];
  return r;
};
/** Object keys sorted, so a key does not move when a deck's fields are written in another order. */
const stable = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x as Record<string, unknown>).sort().map((k) => [k, (x as Record<string, unknown>)[k]])) : x));

/** A 64-bit FNV-1a hash of a text, as 16 hex digits. Pure, the same in node and every browser. */
export function hash64(s: string): string {
  let h1 = 0x811c9dc5, h2 = 0xcbf29ce4;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c >>> 4) ^ (h1 & 0xff), 0x01000193) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

/** The key of figure `a` of talk `d`: what makes its picture, hashed (see the head of this file). `engine` is the engine commit (the pin's, by default). Pure. */
export function figureKey(d: Pick<Deck, 'id' | 'slides'>, a: FigureAsk, engine: string = pinned.engine.commit): string {
  const i = d.slides.findIndex((s) => s.id === a.slide);
  const slide = (i >= 0 ? d.slides[i] : null) as Slide | null;
  const cs = copiedOf(d.id);
  // (the patient: every slide's patient fields up to the drawn one, and the deck's own models, which a slide that names none keeps)
  const chain = d.slides.slice(0, i + 1).map((s, k) => [pick(cs?.slides[k], PATIENT_FIELDS), s.model ?? null]);
  // (`wide` only where it is so: every other figure keeps the key it had, and so the picture this device kept)
  const ask = { block: a.block, of: a.of, slide: a.slide, lens: a.lens, at: a.at, label: a.label, button: a.button ?? null, ...(a.wide ? { wide: true } : {}) };
  return hash64(stable([FIGURE_EPOCH, engine, ask, slide ? pick(slide, VIEW_FIELDS) : null, chain]));
}
