// A slide that compares with an earlier one prints both readings at the vessel, "25.5 to 22.8" (docs/approved/earlier-reading.md), the earlier one from the
// state its own card counts from (ui/cards/counts-from.ts deltaFpAt), so the figure and the card never compare with two different patients.
import { stationP } from '../../ui/action/read.ts';   // lint-ok scene-imports-ui: the one rule for the pressure a station prints
import { StationExtras, type Extras, type FrameIn, type ReadEnv } from './readings.ts';
import type { ShownFp } from './settled.ts';
import type { EngineFrame } from '../../engine/hales/host/protocol.d.ts';

/** The change in a pressure (mmHg) that brings the earlier reading in, and the one it goes below: a pressure that breathes about its old value never makes it come and go. */
export const EARLIER_ON = 0.25, EARLIER_OFF = 0.15;

let from: ShownFp = null, frame: EngineFrame | null = null;
/** The state the slide on show compares with (ui/deck/figure-link.ts), or null for a slide that compares with none. */
export function setEarlierFp(fp: ShownFp): void {
  if (fp === from) return;
  from = fp ?? null; frame = null;
}
export const earlierFp = (): ShownFp => from;

/** The earlier state in a frame's shape, its bar readings with it, so a station reads it by the same rule as the live one. */
function earlierFrame(): EngineFrame | null {
  const at = from?.at as Partial<Pick<EngineFrame, 'P' | 'Q' | 'D'>> | undefined;
  if (!at?.P || !at.Q) return null;
  return (frame ??= Object.freeze({ P: at.P, Pf: at.P, Q: at.Q, Qf: at.Q, D: at.D ?? at.Q, metrics: { ...from, vitals: { ra: from!.ra } } as object }) as EngineFrame);
}

/** The earlier reading of each station, with the memory that keeps it from flickering at the threshold. */
export class EarlierReads {
  private readonly on = new Set<string>();
  private readonly reader = new StationExtras();

  /** What station `id` read at the slide this one compares with, as the label prints it; "" where it prints the same number, has no number, or the lens prints a change already. */
  read(id: string, P: number | null, now: Extras, env: ReadEnv): string {
    const f = env.presenting && !env.cmp && now.lens !== 'delta' && !now.note && now.number !== '—' ? earlierFrame() : null;
    if (!f) { this.on.delete(id); return ''; }
    const P0 = stationP(f, id, f.Pf);
    const was = this.reader.read(id, P0, { ...env, f: f as FrameIn }), say = now.number == null ? fmt1(P0) : was.number ?? '';
    const here = now.number == null ? (P == null ? '' : fmt1(P)) : now.number;
    if (!Number.isFinite(P0) || was.note || !/\d/.test(say) || !/\d/.test(here)) { this.on.delete(id); return ''; }
    const moved = now.number == null ? Math.abs(P! - P0) : Infinity, shown = say !== here && moved >= (this.on.has(id) ? EARLIER_OFF : EARLIER_ON);
    if (shown) this.on.add(id); else this.on.delete(id);
    return shown ? say : '';
  }
}
const fmt1 = (v: number): string => (Math.round(v * 10) / 10).toFixed(1);
