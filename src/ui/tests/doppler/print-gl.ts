// The Doppler's spectrum as a picture, for the printed notes (owner, 14 Dec 2026: print the instruments as the app draws them, crisp). The app draws the trace with 2D's own shaders on the GPU
// (spectrum-gl.ts); the notes run that same program once into the charts' shared context (charts/gl.ts pictureOf, no context of their own) at the paper's pixel ratio and keep the result as a
// JPEG, so a spectrum on paper has the app's own grain, band and wall filter, not the stripes a vector stand-in can lay. The picture is made before the notes are written (the drawing is
// asynchronous, the page is not), kept by the recording it is of; a recording with none (no WebGL2, or the program fails) is laid from shapes as before.
import { spectrumUnder, type SpectrumDraw } from './spectrum-gl.ts';
import { pictureOf } from '../../charts/gl.ts';

/** The pixel ratio a printed spectrum is drawn at: a spectral line is one device pixel wide, so three to a CSS pixel is a fine grain at the size the page prints it. */
export const PRINT_DPR = 3;
/** The share of the display's noise floor a printed spectrum keeps. */
const NOISE_ON_PAPER = 0.15;

let now: SpectrumDraw | null = null, failed = false;
const under = spectrumUnder(() => now, () => { failed = true; });
const made = new WeakMap<object, string>();

/** The picture made for a recording's note, or undefined. */
export const spectrumOf = (note: object): string | undefined => made.get(note);

/** Draws `d` (the model's numbers for the frame, w x h CSS px) and keeps the JPEG for `note`. True when there is one. */
export async function makeSpectrum(note: object, d: SpectrumDraw, w: number, h: number): Promise<boolean> {
  if (made.has(note)) return true;
  if (failed) return false;
  // (on paper the noise floor is held down to a trace of itself: the snow over the spectrum is the display's, and a printed ultrasound has a clean black ground behind the band)
  now = { ...d, noiseA: d.noiseA * NOISE_ON_PAPER };
  let href: string | null = null;
  try { href = await pictureOf(under, Math.round(w * PRINT_DPR), Math.round(h * PRINT_DPR)); } finally { now = null; }
  if (!href || failed) return false;
  made.set(note, href);
  return true;
}
