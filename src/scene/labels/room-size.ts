// A figure's names at a lecture room's size, or the laptop's where a reading would be lost for it (Mohammad, 23 Dec 2026; docs/approved/type.md): one size for the
// whole figure, never a mix, and once a slide has gone back to the laptop's size it keeps it, so the words never change size as they are placed again.
import { roomK, typeVars, type Vp } from './type.ts';
import type { SolveInput, Solved } from './solver.ts';

/** What one placement gives: the readings that stand, and the readings asked for. `walled`: a larger callout stands beside the names and goes back to the laptop's size with them. */
export interface Sized { readings: number; asked: number; walled?: boolean }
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
  // (the callout has not gone back yet, so this try cannot show the room it will leave: Schistosomiasis lost its portal venule's reading to a larger "Resistance")
  if (small.readings < got.readings || (small.readings === got.readings && !got.walled)) return { got, vp };
  hold.key = at;
  return { got: small, vp: plain };
}

/** The body figure's size: the laptop's while the slide it was asked for stands. `slide` is what the slide names in its words and beside them. */
export class FigureSize {
  slide = '';
  private small = false;
  /** The numbers lost at the room's size that the laptop's would lose too: only more than these are worth another try. */
  private spared = 0;
  /** The slide on show; true when the size goes back to the room's. */
  to(named: ReadonlySet<string>, shown: ReadonlySet<string>, key: string | null | undefined): boolean {
    const now = named.size + shown.size ? `${key ?? ''}|${[...named].join()}|${[...shown].join()}` : '';
    if (now === this.slide) return false;
    const was = this.small;
    this.slide = now; this.small = false; this.spared = 0;
    return was;
  }
  /** Whether the numbers lost now are worth a second try: a slide, on a larger screen. */
  worth(lost: number, vp: Vp): boolean { return lost > this.spared && this.slide !== '' && !this.small && roomK(vp) > 1; }
  plain(on: boolean, lost = 0): void { this.small = on; if (!on) this.spared = lost; }
  of<V extends Vp>(vp: V): V { return this.small ? { ...vp, plain: true } : vp; }
}

/** What a placement leaves out of what the slide asked its names to say: a name with its number, or the change or the earlier reading beside it. */
export function readingsLost(got: { res: Solved; input: SolveInput }, says: ReadonlyMap<string, { vkey: string; say: { was?: string; delta?: string; alert?: string } }>): number {
  const at = new Map(got.res.placed.map((p) => [p.id, p.form]));
  let n = 0;
  for (const it of got.input.items) {
    const m = says.get(it.id), form = at.get(it.id);
    if (!m?.vkey || !it.must) continue;
    if (form === undefined) n++; else if ((it.forms[form]?.bare && (m.say.delta || m.say.alert)) || (m.say.was && !it.forms[form]?.was)) n++;
  }
  return n;
}

/** Write a label at the laptop's size inside a layer set for the room, or take that off again. */
export function writeSize(el: HTMLElement, vp: Vp, plain: boolean): void {
  for (const [k, v] of Object.entries(typeVars({ ...vp, plain }))) if (plain) el.style.setProperty(k, v); else el.style.removeProperty(k);
}
