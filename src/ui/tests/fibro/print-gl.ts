// The FibroScan's elastogram as a picture, for the printed notes (owner, 14 Dec 2026: print the instruments as the app draws them). The app draws the map with 2D's own shader
// (copied/fibro-gl.copied.js elastogramUnder); the notes run that program once into the charts' shared context (charts/gl.ts pictureOf, no context of their own) and keep the JPEG.
// The panel asks for its picture while the notes are rendered (elastogramPrint: none yet, so it is written down), the notes make every picture asked for (makeElastograms), then render again.
import { elastogramInputs } from './copied/fibro-model.copied.js';
import { elastogramUnder } from './copied/fibro-gl.copied.js';
import { pictureOf } from '../../charts/gl.ts';
import { clock } from '../../../clock/frame.ts';

/** The pixel ratio a printed map is drawn at (the map is smooth: it is worked out at a fraction of this and stretched, as in the app). */
const PRINT_DPR = 3;
const READY_MS = 6000;

export interface MapArgs { c: number; t: number; lo?: number[]; hi?: number[] }
interface Ask { args: MapArgs; w: number; h: number }
const { F: FIELDS, NB, t0: T0 } = elastogramInputs();
const made = new Map<string, string>(), asked = new Map<string, Ask>();
let ready: (() => void) | null = null, failed = false;
const under = elastogramUnder(FIELDS) as ReturnType<typeof elastogramUnder> & { onReady?: () => void };
under.onReady = () => ready?.();

/** The picture for `key` if it is made; otherwise undefined, and the notes are told to make it. */
export function elastogramPrint(key: string, ask: Ask): string | undefined {
  const href = made.get(key);
  if (!href && !failed) asked.set(key, ask);
  return href;
}

async function draw(ask: Ask): Promise<string | null> {
  under.set({ NB, t0: T0, N: 300, c: ask.args.c, t: ask.args.t, rad: 0, lo: ask.args.lo, hi: ask.args.hi });
  const w = Math.round(ask.w * PRINT_DPR), h = Math.round(ask.h * PRINT_DPR);
  let href = await pictureOf(under, w, h);
  if (under.drew()) return href;
  // (the program compiles beside the page: wait for it, then draw again)
  await new Promise<void>((done) => { const to = clock.after(done, READY_MS, 'fibro-print'); ready = () => { clock.cancel(to); done(); }; });
  ready = null;
  href = await pictureOf(under, w, h);
  return under.drew() ? href : null;
}

/** Makes every picture the notes asked for. */
export async function makeElastograms(): Promise<void> {
  for (const [key, ask] of [...asked]) {
    asked.delete(key);
    if (made.has(key) || failed) continue;
    let href: string | null = null;
    try { href = await draw(ask); } catch { href = null; }
    if (href) made.set(key, href); else failed = true;
  }
}
