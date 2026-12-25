// Back and the edge swipe go through the same stack as Esc (16 Dec, INT-01): while anything is over the page one more entry is held, and its Back closes
// the thing on top (surface/layers.ts, keys/esc-now.ts).
// A talk keeps one entry of the browser's history of its own (4 Dec 2026 UI review K-21). In a Safari tab a swipe in from the left edge is the browser's Back; with no entry of the app's it
// left the app for the page before, while the same swipe on a slide means Back one slide. So while a talk is on the address has one more entry (pushState, the same address), and its Back
// (the edge swipe, the browser's button) comes back here as a popstate: the talk goes back one slide and the entry is put back. When the talk ends the entry is taken back off, and the
// address it lands on is cleaned of the talk (talk.ts cleanAddress), so a reload never starts it again. The home-screen app has no edge gesture; nothing there changes.
import { talkInHash } from './deep-link.ts';

const KEY = 'ppsTalk';

/** The address of a talk that has ended carries no talk (a stop: a reload, or a tab the phone discarded and brings back, must not start it again from the link that opened it). */
export function cleanAddress(): void {
  try {
    const u = new URL(location.href);
    // (the talk is named by the address's query, or, in the one link a talk makes, inside its #s= code)
    const inCode = !!talkInHash(u.hash);
    if (!u.searchParams.has('script') && !inCode) return;
    u.searchParams.delete('script'); u.searchParams.delete('slide'); u.searchParams.delete('slideId'); u.searchParams.delete('at');
    if (/^#s=/.test(u.hash)) u.hash = '';   // (the settings a talk's link carried go with it: a reload must not open them as free play)
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  } catch { /* no history here */ }
}

export interface TalkHistoryEnv {
  /** the browser's history and its popstate (a test hands its own) */
  history: Pick<History, 'pushState' | 'back' | 'state'>;
  listen(f: () => void): () => void;
  href(): string;
}
export interface TalkHistoryApi {
  /** a talk is on */
  on(): boolean;
  /** Back one slide (the swipe's own move) */
  back(): void;
  /** the address carries no talk (talk.ts cleanAddress) */
  clean(): void;
  /**
   * something is up over the page: a layer (a menu, a slider's − and +), a dialog, a sheet, the Tests or Treat card (keys/esc-now.ts isOver,
   * surface/layers.ts). Its Back closes it (16 Dec, INT-01).
   */
  over?(): boolean;
  /** closes the one thing on top, as its Esc would */
  closeOver?(): void;
}

// The entries this wiring has put on the browser's history, bottom first: the talk's ('talk') and the one that holds Back for whatever is over the page ('over'). An entry that is no longer wanted
// but has another above it cannot be taken off from the middle; it stays as 'dead', is taken off when it reaches the top, and a Back that lands on it still means what the person meant.
type Kind = 'talk' | 'over' | 'dead';

/** Wires the history entries; returns `sync` (call it whenever a talk starts or ends, or something opens or closes over the page) and the remover. */
export function talkHistory(env: TalkHistoryEnv, api: TalkHistoryApi): { sync(): void; off(): void } {
  const entries: Kind[] = [];
  let skip = 0, later = false;   // the popstates of the Backs this wiring asked for itself, and a sync that waited for them
  const push = (k: Kind) => { try { env.history.pushState({ [KEY]: k }, '', env.href()); entries.push(k); } catch { /* no history here */ } };
  const wanted = (k: Kind) => (k === 'talk' ? api.on() : k === 'over' ? !!api.over?.() : false);
  const sync = () => {
    // (a Back asked for has not come back yet: an entry pushed now would be cut by it)
    if (skip) { later = true; return; }
    for (let i = 0; i < entries.length - 1; i++) if (!wanted(entries[i]!)) entries[i] = 'dead';
    while (entries.length && !wanted(entries[entries.length - 1]!)) {
      // (the entry on top is not wanted: taken off with the browser's own Back; the popstate it brings is the one below, skipped)
      entries.pop(); skip++;
      try { env.history.back(); } catch { skip--; }
      if (skip) { later = true; return; }
    }
    if (api.on() && !entries.includes('talk')) push('talk');
    if (api.over?.() && !entries.includes('over')) push('over');
  };
  const off = env.listen(() => {
    if (skip) {
      skip--;
      if (!api.on()) api.clean();
      if (!skip && later) { later = false; sync(); }
      return;
    }
    const k = entries.pop();
    if (!k) { if (!api.on()) api.clean(); return; }
    if (api.over?.()) api.closeOver?.();   // (what is over the page closes first, whichever entry the Back took off)
    else if (api.on() && (k === 'talk' || entries.includes('talk'))) api.back();
    else if (!api.on()) api.clean();
    sync();
  });
  return { sync, off };
}

/** A page inside another page (the audit's frames, an embed). Its history entries are the parent's too: one joint history, so a frame's `history.back()` takes off the newest entry of ANY frame and
 *  that frame's popstate went Back one slide (12 Dec, audit with 5 sizes at once: six capture slides were moved one back by a neighbour frame's talk ending).
 *  A frame has no browser edge swipe to serve. */
export const inFrame = (w: { self: unknown; top: unknown }): boolean => { try { return w.self !== w.top; } catch { return true; } };
