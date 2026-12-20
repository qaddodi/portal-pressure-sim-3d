// The scope on paper (the printed lecture notes; owner, 14 Dec 2026: "build the missing ones in code ... endoscopy should print, clean, real looking"). The slide's endoscopic view is drawn
// in the frame app (deck/figures/snap-walk.ts), where the slide's own state is the model's: the field is shaded by its own shader on the charts' shared drawer (endo-under.ts), as the
// pane does, and kept as a picture under the same bezel the card lays (frame.ts scopeFrame). It is a round picture of the lumen, no card around it. Written as an SVG the notes lay as a figure.
import { latest } from '../../../engine/index.ts';
import { scopeExam, fieldInput, overlayInput, liveOverlay } from './exam.ts';
import { paletteOf } from '../../charts/palette.ts';
import { paperPalette } from '../../charts/paper-ink.ts';
import { frameSvg } from '../../charts/svg.ts';
import { pictureOf } from '../../charts/gl.ts';
import type { Frame } from '../../charts/scene.ts';
import { pinnedVarix, type VarixPin } from '../slide/pin.ts';
import { FieldMotion, OverlayMotion, type ScopeIn } from './motion.ts';
import { endoUnder } from './endo-under.ts';
import { scopeFrame, type OverlayState } from './frame.ts';
import { readingsOf, type EndoOpt } from './readings.ts';

/** The picture's side on the page, CSS px, and the pixel ratio the field is drawn at (about 300 dpi at 70 mm). */
export const SCOPE_SIDE = 300, SCOPE_DPR = 3;

type Any = any;

/** What the scope's field is drawn from for a frame and a slide's options: the slide's own varix size where it pins one, else the model's. Null while the model has no varix to read. Pure. */
export function scopeInput(f: Any, pin: VarixPin | null, opt: EndoOpt): ScopeIn | null {
  const exam = scopeExam(f, pin);
  return exam ? fieldInput(exam, opt, true) : null;
}

/** Use the same exam for the bleed and balloons as for the varix, even while the picture is being drawn. */
export function scopeOverlay(f: Any, tearGrow: number, pin: VarixPin | null = null): OverlayState {
  const exam = pin ? scopeExam(f, pin) : liveOverlay(f), over = new OverlayMotion();
  if (exam) over.step(0, overlayInput(exam, true));
  return { balloon: over.bal, jet: over.jet, pool: over.pool, rate: exam?.rate, hr: exam?.hr, seconds: 0.3, tearGrow };
}

/** The caption, in a textbook's words: the view and what it shows (the size word, red wale marks, active bleeding and bands; never a measurement, the slide's key line gives those). Pure. */
export function scopeCaption(rd: { present: boolean; grade: string; redOn: boolean; bands: number; redFaint?: boolean }, bleeding = false): string {
  const head = 'Endoscopic view of the distal esophagus';
  if (!rd.present && rd.bands === 0) return `${head}: no varices.`;
  const size = rd.grade === 'None' ? 'varices flattened by banding' : `${rd.grade.toLowerCase()} varices`;
  const red = rd.present ? (rd.redOn ? ', with red wale marks' : rd.redFaint ? ', with faint red wale marks' : ', without red wale marks') : '';
  const bleed = bleeding ? '; active variceal bleeding' : '';
  const bands = rd.bands > 0 ? `; ${rd.bands === 1 ? 'one band is' : `${rd.bands} bands are`} in place` : '';
  return `${head}: ${size}${red}${bleed}${bands}.`;
}

/** How much red the picture is drawn with (the field's `red`, 0 to 1: motion.ts follows the wall stress from 0.55 of the wall's share, full near 0.9, so marks show before the model's
 *  red-wale flag turns on at 0.7). The caption says what is drawn, never the flag: a picture with streaks on it was captioned "without red wale marks" (notes review 17 Dec 2026, Varices Fig. 10). */
export const RED_SEEN = 0.1, RED_FULL = 0.6;
export const redDrawn = (red: number): { redOn: boolean; redFaint: boolean } => ({ redOn: red >= RED_FULL, redFaint: red >= RED_SEEN && red < RED_FULL });

/** The scope as an SVG for the notes, at the state the model is in now (the slide's), or null when the model has no varix or the picture cannot be drawn here. */
export async function scopePaperSvg(opt: EndoOpt, id: string): Promise<string | null> {
  const f = latest.frame as Any, pin = pinnedVarix(), inp = scopeInput(f, pin, opt);
  if (!inp) return null;
  const field = new FieldMotion();
  field.step(inp, 0); field.step(inp, 1000);
  const st = field.state, rd = readingsOf(f, opt, pin);
  if (!rd) return null;
  const pal = paperPalette(paletteOf('light')), px = Math.round(SCOPE_SIDE * SCOPE_DPR);
  const over = scopeOverlay(f, st.g, pin);
  const href = await pictureOf(endoUnder(() => ({ st, size: SCOPE_SIDE })), px, px, 0.92);
  if (!href) return null;
  const frame = scopeFrame({ field: st, over }, SCOPE_SIDE, pal, 'Endoscopic view of the distal esophagus');
  // (the picture is the whole box, round: the bezel over it covers its edge)
  const shown: Frame = { ...frame, caption: scopeCaption({ ...rd, ...redDrawn(st.red) }, over.jet > 0), picture: { href, x: 0, y: 0, w: SCOPE_SIDE, h: SCOPE_SIDE, r: SCOPE_SIDE / 2 } };
  return frameSvg(shown, id);
}
