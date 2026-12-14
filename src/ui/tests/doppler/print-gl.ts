// The Doppler's spectrum as a picture, for the printed notes (owner, 14 Dec 2026: print the instruments as the app draws them, crisp). The app draws the trace with 2D's own shaders on the GPU
// (spectrum-gl.ts); the notes run that same program once into a canvas of their own at the paper's pixel ratio and keep the result as a JPEG, so a spectrum on paper has the app's own grain,
// band and wall filter, not the stripes a vector stand-in can lay. Nowhere to draw (no document, no WebGL2, or the program fails): null, and the model lays the stand-in from shapes as before.
import { spectrumUnder, type SpectrumDraw } from './spectrum-gl.ts';

/** The pixel ratio a printed spectrum is drawn at: a spectral line is one device pixel wide, so three to a CSS pixel is a fine grain at the size the page prints it. */
export const PRINT_DPR = 3;
const QUALITY = 0.9;

let canvas: HTMLCanvasElement | null = null, gl: WebGL2RenderingContext | null = null, failed = false, now: SpectrumDraw | null = null;
const under = spectrumUnder(() => now, () => { failed = true; });

/** Whether a picture can be made here at all (a page with a document and a WebGL2 context). */
export function canPicture(): boolean {
  if (failed || typeof document === 'undefined') return false;
  if (gl && !gl.isContextLost()) return true;
  try {
    canvas = document.createElement('canvas');
    gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false }) as WebGL2RenderingContext | null;
  } catch { gl = null; }
  if (!gl) failed = true;
  return !!gl;
}

/** The frame's whole box w x h (CSS px) as a JPEG data address: black, then the spectrum where the model put it, or null. */
export function spectrumPicture(d: SpectrumDraw, w: number, h: number, dpr = PRINT_DPR): string | null {
  if (!canPicture() || !canvas || !gl) return null;
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  gl.viewport(0, 0, pw, ph);
  gl.disable(gl.SCISSOR_TEST);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  now = d;
  try { under(gl, pw, ph, 1); } finally { now = null; }
  if (failed) return null;
  try { return canvas.toDataURL('image/jpeg', QUALITY); } catch { return null; }
}
