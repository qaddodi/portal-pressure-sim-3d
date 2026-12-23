// A figure's names at a lecture room's size, or the laptop's where a reading would be lost for it (Mohammad, 23 Dec 2026; docs/approved/type.md): one size for the
// whole figure, never a mix, and once a slide has gone back to the laptop's size it keeps it, so the words never change size as they are placed again.
import { roomK, typeVars, type Vp } from './type.ts';
import type { SolveInput, Solved } from './solver.ts';

/** What one placement gives: the readings that stand, and the readings asked for. */
export interface Sized { readings: number; asked: number }
/** The slide and screen that keep the laptop's size (one a layer). */
export interface PlainHold { key: string | null }

export function* keepReadings<V extends Vp, T extends Sized>(vp: V, key: string, hold: PlainHold, attempt: (vp: V) => Generator<void, T, void>): Generator<void, { got: T; vp: V }, void> {
  if (roomK(vp) === 1) return { got: yield* attempt(vp), vp };
  const at = `${key}|${vp.w}x${vp.h}`, plain: V = { ...vp, plain: true };
  if (hold.key === at) return { got: yield* attempt(plain), vp: plain };
  const got = yield* attempt(vp);
  if (got.readings >= got.asked) return { got, vp };
  yield;
  const small = yield* attempt(plain);
  if (small.readings <= got.readings) return { got, vp };
  hold.key = at;
  return { got: small, vp: plain };
}

/** The body figure's size: the laptop's while the slide it was asked for stands. `slide` is what the slide names, so a tapped word does not try again. */
export class FigureSize {
  slide = '';
  private state: 'room' | 'plain' | 'kept' = 'room';
  /** The slide on show; true when the size goes back to the room's. */
  to(named: ReadonlySet<string>, key: string | null | undefined): boolean {
    const now = named.size ? `${key ?? ''}|${[...named].join()}` : '';
    if (now === this.slide) return false;
    const was = this.state;
    this.slide = now; this.state = 'room';
    return was === 'plain';
  }
  /** Whether a number lost now is worth a second try: a slide, on a larger screen, not tried yet. */
  trying(vp: Vp): boolean { return this.slide !== '' && this.state === 'room' && roomK(vp) > 1; }
  plain(on: boolean): void { this.state = on ? 'plain' : 'kept'; }
  of<V extends Vp>(vp: V): V { return this.state === 'plain' ? { ...vp, plain: true } : vp; }
}

/** What a placement leaves out of what the slide asked its names to say: a name with its number, or the change beside it. */
export function readingsLost(got: { res: Solved; input: SolveInput }, says: ReadonlyMap<string, { vkey: string; say: { delta?: string; alert?: string } }>): number {
  const at = new Map(got.res.placed.map((p) => [p.id, p.form]));
  let n = 0;
  for (const it of got.input.items) {
    const m = says.get(it.id), form = at.get(it.id);
    if (!m?.vkey || !it.must) continue;
    if (form === undefined) n++; else if (it.forms[form]?.bare && (m.say.delta || m.say.alert)) n++;
  }
  return n;
}

/** Write a label at the laptop's size inside a layer set for the room, or take that off again. */
export function writeSize(el: HTMLElement, vp: Vp, plain: boolean): void {
  for (const [k, v] of Object.entries(typeVars({ ...vp, plain }))) if (plain) el.style.setProperty(k, v); else el.style.removeProperty(k);
}
