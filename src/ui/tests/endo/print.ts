// The scope on paper (the printed lecture notes; owner, 14 Dec 2026: "build the missing ones in code ... endoscopy should print, clean, real looking"). The slide's endoscopic view is drawn
// in the frame app (deck/figures/snap-walk.ts), where the slide's own state is the model's: the field is shaded by the 2D app's own shader on the charts' shared drawer (endo-under.ts), as the
// pane does, and kept as a picture under the same bezel the card lays (frame.ts scopeFrame). It is a round picture of the lumen, no card around it. Written as an SVG the notes lay as a figure.
import { latest } from '../../../engine/index.ts';
import { paletteOf } from '../../charts/palette.ts';
import { paperPalette } from '../../charts/paper-ink.ts';
import { frameSvg } from '../../charts/svg.ts';
import { pictureOf } from '../../charts/gl.ts';
import type { Frame } from '../../charts/scene.ts';
import { metricsOf } from '../frame.ts';
import { pinnedVarix } from '../slide/pin.ts';
import { FieldMotion, scopeRatio, type ScopeIn } from './motion.ts';
import { endoUnder } from './endo-under.ts';
import { scopeFrame } from './frame.ts';
import { readingsOf, type EndoOpt } from './readings.ts';

/** The picture's side on the page, CSS px, and the pixel ratio the field is drawn at (about 300 dpi at 70 mm). */
export const SCOPE_SIDE = 300, SCOPE_DPR = 3;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** What the scope's field is drawn from for a frame and a slide's options: the slide's own varix size where it pins one, else the model's. Null while the model has no varix to read. Pure. */
export function scopeInput(f: Any, pin: { d: number } | null, opt: EndoOpt): ScopeIn | null {
  const vx = metricsOf(f)?.varix;
  if (!f || !vx) return null;
  return { d: pin && Number.isFinite(pin.d) ? pin.d : vx.d, ratio: scopeRatio(vx), air: vx.air, bands: f.bands || 0, snap: true, airOpt: opt.air, redOpt: opt.red };
}

/** The caption, in a textbook's words: the view and what it shows (the size word and whether red wale marks are there; never a measurement, the slide's key line gives those). Pure. */
export function scopeCaption(rd: { present: boolean; grade: string; redOn: boolean; bands: number }): string {
  const head = 'Endoscopic view of the distal esophagus';
  if (!rd.present && rd.bands === 0) return `${head}: no varices.`;
  const size = rd.grade === 'None' ? 'varices flattened by banding' : `${rd.grade.toLowerCase()} varices`;
  const red = rd.present ? (rd.redOn ? ', with red wale marks' : ', without red wale marks') : '';
  const bands = rd.bands > 0 ? `; ${rd.bands === 1 ? 'one band is' : `${rd.bands} bands are`} in place` : '';
  return `${head}: ${size}${red}${bands}.`;
}

/** The scope as an SVG for the notes, at the state the model is in now (the slide's), or null when the model has no varix or the picture cannot be drawn here. */
export async function scopePaperSvg(opt: EndoOpt, id: string): Promise<string | null> {
  const f = latest.frame as Any, pin = pinnedVarix(), inp = scopeInput(f, pin, opt);
  if (!inp) return null;
  const field = new FieldMotion();
  field.step(inp, 0); field.step(inp, 1000);
  const st = field.state, rd = readingsOf(f, opt, pin);
  if (!rd) return null;
  const pal = paperPalette(paletteOf('light')), px = Math.round(SCOPE_SIDE * SCOPE_DPR);
  const href = await pictureOf(endoUnder(() => ({ st, size: SCOPE_SIDE })), px, px, 0.92);
  if (!href) return null;
  const frame = scopeFrame({ field: st, over: { balloon: 0, jet: 0, pool: 0, seconds: 0.3, tearGrow: st.g } }, SCOPE_SIDE, pal, 'Endoscopic view of the distal esophagus');
  // (the picture is the whole box, round: the bezel over it covers its edge)
  const shown: Frame = { ...frame, caption: scopeCaption(rd), picture: { href, x: 0, y: 0, w: SCOPE_SIDE, h: SCOPE_SIDE, r: SCOPE_SIDE / 2 } };
  return frameSvg(shown, id);
}
