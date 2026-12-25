// Every face the page declares is read in the background once the cover is up (16 Dec 2026, "slide cards arrive late on iPhone").
// A browser fetches a face when text first needs it, so the maths face (STIX Two Math, 400 kB, drawn by a chart's equation and by .pz-eq) and the Latin-extended and Greek ranges were first
// met mid-talk, on the slide that used them, and on a slow link a card waited for them (up to the 8 s give-up, arrival.ts).
// Reading them here, one at a time and behind the first picture, means no slide is the first to ask.
// It touches only the font set (a network read and a decode); nothing is built or drawn.
// Save-Data and a 2g link skip it: those faces are fetched on use and kept, as ever.
// The card layer judges a card by the faces the card uses (cards/card-fonts.ts), so this loading never holds a card that does not need what is arriving.
import { lowData } from './data-saver.ts';

/** The part of a FontFace this uses. */
export interface FaceLike { family: string; status: string; unicodeRange?: string; load(): Promise<unknown> }
/** The part of `document.fonts` this uses (a FontFaceSet iterates its faces). */
export interface FaceSet { forEach(fn: (face: FaceLike) => void): void }

/** Families read first: the one a slide can first meet mid-talk and that costs the most. */
export const FIRST = ['STIX Two Math'] as const;

/** The maths face's whole file (its range starts at U+0, fonts.css): left to the character that needs it, never read ahead. */
export const onUseOnly = (f: FaceLike): boolean => f.family.replace(/["']/g, '') === FIRST[0] && /^\s*u\+0+-/i.test(f.unicodeRange ?? '');

/** The faces not yet asked for, the maths face first, then the rest in the order the sheet declares them. */
export function pendingFaces(set: FaceSet): FaceLike[] {
  const all: FaceLike[] = [];
  set.forEach((f) => { if (f.status === 'unloaded' && !onUseOnly(f)) all.push(f); });
  const rank = (f: FaceLike): number => { const i = (FIRST as readonly string[]).indexOf(f.family.replace(/["']/g, '')); return i < 0 ? FIRST.length : i; };
  return all.map((f, i) => ({ f, i })).sort((a, b) => rank(a.f) - rank(b.f) || a.i - b.i).map((x) => x.f);
}

/** Reads every unloaded face, one after the other; stops when the person turns on Save-Data; a face that fails is left for its first use. Returns the families it asked for, in order. */
export async function fontsAhead(set: FaceSet | undefined = typeof document === 'undefined' ? undefined : document.fonts, saving: () => boolean = lowData): Promise<string[]> {
  if (!set) return [];
  const asked: string[] = [];
  for (const face of pendingFaces(set)) {
    if (saving()) break;
    if (face.status !== 'unloaded') continue;   // (asked for by a slide while an earlier face was loading)
    asked.push(face.family.replace(/["']/g, ''));
    try { await face.load(); } catch { /* left for its first use */ }
  }
  return asked;
}
