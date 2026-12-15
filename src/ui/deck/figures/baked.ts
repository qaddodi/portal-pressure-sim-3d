// Print notes' figures, drawn once for every reader and shipped with the app (owner, 15 Dec 2026: "since those figures don't change at all why not render them and save them and reuse and
// only change them if we actually change the slide views then reuse those to build the pdf live"; "build them in a size that we can use even if they're big").
// Drawing a talk's figures on the reader's device meant a second whole app in a frame walking every slide's 3D scene: tens of seconds of stalls and, on an iPhone, a page the system let go.
// The figures depend only on what the slide shows, so they are drawn once, by scripts/gen-notes-figures.mjs (the same walk, in headless Chromium, at twice the Mac's pixels, as WebP), and kept
// in public/notes-figures/: `index.json` names each talk's figures by their key, `f/<key>.svg` is the figure with its picture's address left as PIC, `f/<key>.webp` the picture.
// A figure's key (`figureKey`) is a hash of everything that makes its picture and nothing else: the figure asked for, the drawn slide's view (scene, beats, camera, lens, names, catheter,
// time-lapse, tool, controls), the patient the talk stands on up to that slide, the engine's commit (the readings on the figure are its numbers) and FIGURE_EPOCH. A slide's words are not in it.
// So a figure whose view changed misses, and only that figure is drawn live (notes-page.ts); tests/notes-figures-baked.test.ts lists every figure whose saved picture is out of date.
import pinned from '../../../engine/PINNED.json' with { type: 'json' };
import type { Deck, Slide } from '../../../decks/schema.ts';
import { copiedOf } from '../../../decks/hp/copied-of.ts';
import type { FigureAsk } from './blocks.ts';

/** Raised by hand when the way a figure is drawn changes for every figure (the scene's look, the names' style, the picture's framing or size): every key moves and every figure is drawn again. */
export const FIGURE_EPOCH = 1;
/** The folder the figures are kept in, under the app's own address. */
export const BAKED_DIR = 'notes-figures/';
/** The picture's address in a kept figure's SVG, put back when it is read. */
export const PIC = '@@PIC@@';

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
  const ask = { block: a.block, of: a.of, slide: a.slide, lens: a.lens, at: a.at, label: a.label, button: a.button ?? null };
  return hash64(stable([FIGURE_EPOCH, engine, ask, slide ? pick(slide, VIEW_FIELDS) : null, chain]));
}

/** The kept figures' index: each talk's figures and instruments' pictures, by block (or instrument key), their keys. */
export interface BakedIndex { epoch: number; engine: string; talks: Record<string, { figures: Record<string, string>; extras?: Record<string, string> }> }

/** A kept figure's SVG with its picture's address put back (the picture inlined as a data address: a picture inside an SVG drawn as an image may not load a file of its own). */
export const withPicture = (svg: string, picture: string): string => svg.split(PIC).join(picture);

/** The kept figures of talk `d` whose keys still match: block (or instrument key) to SVG, read from `base` (the app's own address). Never throws: a figure that cannot be read is left out,
 *  and the caller draws it. `get` is fetch (a stand-in in the tests). */
export async function readBaked(
  d: Pick<Deck, 'id' | 'slides'>, asks: readonly FigureAsk[], base: string, get: (url: string) => Promise<Response> = (u) => fetch(u),
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  try {
    const r = await get(new URL(`${BAKED_DIR}index.json`, base).href);
    if (!r.ok) return out;
    const index = await r.json() as BakedIndex;
    const talk = index.talks?.[d.id];
    if (!talk) return out;
    const want: [string, string][] = [];
    for (const a of asks) { const k = figureKey(d, a); if (talk.figures[a.block] === k) want.push([a.block, k]); }
    // (an instrument's picture is kept with the figures it was drawn beside: it is used only when every figure of the talk still matches)
    if (want.length === asks.length) for (const [ik, k] of Object.entries(talk.extras ?? {})) want.push([ik, k]);
    await Promise.all(want.map(async ([block, k]) => {
      try {
        const [svg, pic] = await Promise.all([get(new URL(`${BAKED_DIR}f/${k}.svg`, base).href), get(new URL(`${BAKED_DIR}f/${k}.webp`, base).href)]);
        if (!svg.ok || !pic.ok) return;
        const text = await svg.text(), bytes = new Uint8Array(await pic.arrayBuffer());
        out.set(block, withPicture(text, `data:image/webp;base64,${base64Of(bytes)}`));
      } catch { /* (drawn live instead) */ }
    }));
  } catch { /* (no kept figures: every figure is drawn live) */ }
  return out;
}

/** Base 64 of bytes, in chunks (one call with a whole picture would overflow the argument list). */
function base64Of(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
