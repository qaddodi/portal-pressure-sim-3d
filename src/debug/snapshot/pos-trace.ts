// Every write to the talk's slide pointer, named (reviewer 12 Dec, build 4cbb768f: iPad Sites 5 asked stop 4 stood at 3, Tipping 7 asked 6 stood at 4, direct apply had reported success). The
// store's `pos` has few writers (setStops, go, move and the direct apply); this puts a line in the request's log for each write: the page time, the talk, the pointer before and after, the caller
// and the request. The host's own writes carry a tag (`tagged`); a write with no tag while the request holds a slide (`guardPos`) is a stale one (a late effect, a callback of an earlier
// request): it is logged with its stack and undone in the same tick, before the cards or the scene have rendered it.
import { useUi } from '../../ui/ui-store.ts';
import { talkId } from '../../state/deck.ts';
import { clock } from '../../clock/frame.ts';
import type { Req } from './coordinator.ts';

let own = '';
let note: (msg: string) => void = () => {};
let unsub: (() => void) | null = null;
let guard: { stop: number; beat: number; r: Req } | null = null;
let stale = 0;

/** Runs a write of the host's own, so the tracer names it and the guard lets it through. */
export function tagged<T>(tag: string, fn: () => T): T {
  const was = own;
  own = tag;
  try { return fn(); } finally { own = was; }
}

// (the first frames outside this file and the store: who asked)
const callerOf = (): string => {
  const lines = (new Error().stack ?? '').split('\n').slice(1).map((l) => l.trim()).filter((l) => l && !/pos-trace|zustand|vanilla|Set\.forEach|setState|ui-store/.test(l));
  return lines.slice(0, 3).map((l) => l.replace(/^at\s+/, '').replace(/\(?https?:\/\/[^/]+\//, '(').replace(/\?v=\w+/, '').slice(0, 90)).join(' < ') || 'unknown';
};

/** Starts the tracer (once per page); its lines go to `say`, the request's log. */
export function tracePos(say: (msg: string) => void): void {
  note = say;
  if (unsub) return;
  unsub = useUi.subscribe((s, prev) => {
    if (s.pos === prev.pos) return;
    const tag = own, g = guard && guard.r.live() ? guard : null;
    const who = tag || callerOf();
    const move = `${prev.pos.stop}.${prev.pos.beat} -> ${s.pos.stop}.${s.pos.beat}`;
    const line = `pos write ${Math.round(clock.nowReal())} ms real: talk ${talkId() ?? 'none'}, ${move}, by ${who}${g ? `, request ${g.r.revision}` : ''}`;
    if (g && !tag && (s.pos.stop !== g.stop || s.pos.beat !== g.beat)) {
      stale++;
      note(`${line}: STALE, put back to ${g.stop}.${g.beat}`);
      tagged('guard', () => useUi.getState().putPosition({ pos: prev.pos, dir: prev.dir, wallet: prev.wallet, page: prev.page, pageCount: prev.pageCount }));
      return;
    }
    note(line);
  });
}

/** From now until the request ends, the pointer stands at the slide the request holds; an untagged write that moves it is undone and counted. */
export function guardPos(r: Req): void {
  const p = useUi.getState().pos;
  guard = { stop: p.stop, beat: p.beat, r };
}
export const staleWrites = (): number => stale;
