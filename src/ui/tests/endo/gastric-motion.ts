// How the retroflexed stomach's picture moves between states (gastric-shader.ts draws it): the varix's size follows the model, a new Sarin type grows in as the old one sinks, the red spots,
// the glue's cast and the blood on the wall ease in and out, all on the display clock (dt in ms), so a paused model still finishes an ease. A glued varix keeps the size it had: the cast hardens it,
// it does not empty (the model reads it obliterated, its diameter gone). A varix closed another way (BRTO) has no cast and follows the model's size. Pure: nothing is drawn here.
import { endoGrow } from '../copied/endo-size.copied.js';
import { SIZE_TAU_MS, glide } from '../copied/endo-motion.copied.js';
import { GASTRIC_LAYOUT, SARIN_TYPES, type SarinType } from './gastric-layout.ts';

/** What the model says, for the stomach. */
export interface GastricIn {
  /** the Sarin type (null: no gastric varix) */
  type: SarinType | null;
  /** the fundal varix's diameter, mm */
  d: number;
  /** obliterated: glued, or closed by BRTO (the model reads the varix closed either way) */
  closed: boolean;
  /** glue is in it (clinical/occlusion.ts varixGlued): a hard cast stands on it. A varix closed by BRTO alone has none, and it is not held at the size it had: it collapses as the model's does. */
  glued: boolean;
  red: boolean;
  /** the patient bleeds from the fundal varix */
  bleeding: boolean;
  /** the model is paused or jumped, or Reduce Motion is on: take the new state at once */
  snap: boolean;
}

/** What the picture is drawn from now. */
export interface GastricState {
  grow: number;
  lay: Record<SarinType, number>;
  red: number; glue: number; blood: number;
  tear: { x: number; y: number }; cast: { x: number; y: number; r: number };
}

const zero = (): Record<SarinType, number> => ({ GOV2: 0, IGV1: 0 });

export class GastricMotion {
  private last = 0;
  private peak = 0;
  private first = true;
  readonly state: GastricState = { grow: 0, lay: zero(), red: 0, glue: 0, blood: 0, tear: { x: 0, y: 0 }, cast: { x: 0, y: 0, r: 0 } };

  /** Take the model's state at `wall` ms; true while anything still moves. */
  step(inp: GastricIn, wall: number): boolean {
    const du = this.last ? Math.min(100, wall - this.last) : 0; this.last = wall;
    const s = this.state, open = endoGrow(inp.d) as number;
    // (a glued varix holds the size it had when the glue went in)
    this.peak = inp.glued ? Math.max(this.peak, open) : open;
    const tg = inp.type ? this.peak : s.grow;
    const at = (cur: number, to: number, tau = 120) => (inp.snap || this.first ? to : glide(cur, to, du, tau));
    s.grow = at(s.grow, tg, SIZE_TAU_MS);
    let busy = s.grow !== tg;
    for (const t of SARIN_TYPES) {
      const to = inp.type === t ? 1 : 0;
      s.lay[t] = at(s.lay[t], to, 300);
      busy ||= s.lay[t] !== to;
    }
    const red = +(inp.red && !inp.closed), glue = +(inp.closed && inp.glued), blood = +(inp.bleeding && !!inp.type);
    s.red = at(s.red, red); s.glue = at(s.glue, glue, 300); s.blood = at(s.blood, blood, 600);
    busy ||= s.red !== red || s.glue !== glue || s.blood !== blood;
    // (the tear and the cast are the shown type's: they move only while it shows)
    if (inp.type) { const L = GASTRIC_LAYOUT[inp.type]; s.tear.x = L.tear.x; s.tear.y = L.tear.y; s.cast.x = L.cast.x; s.cast.y = L.cast.y; s.cast.r = L.cast.r; }
    this.first = false;
    if (!busy) this.last = 0;
    return busy;
  }
  /** Forget what was shown (a new patient): the next step lands where the model is. */
  reset(): void { this.last = 0; this.peak = 0; this.first = true; }
}
