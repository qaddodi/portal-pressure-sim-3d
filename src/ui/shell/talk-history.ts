// A talk keeps one entry of the browser's history of its own (4 Dec 2026 UI review K-21). In a Safari tab a swipe in from the left edge is the browser's Back; with no entry of the app's it
// left the app for the page before, while the same swipe on a slide means Back one slide. So while a talk is on the address has one more entry (pushState, the same address), and its Back
// (the edge swipe, the browser's button) comes back here as a popstate: the talk goes back one slide and the entry is put back. When the talk ends the entry is taken back off, and the
// address it lands on is cleaned of the talk (talk.ts cleanAddress), so a reload never starts it again. The home-screen app has no edge gesture; nothing there changes.
import { talkOn } from '../../state/deck.ts';
import { useUi } from '../ui-store.ts';
import { talkInHash } from './deep-link.ts';

const KEY = 'ppsTalk';

/** The address of a talk that has ended carries no talk (2D stop: a reload, or a tab the phone discarded and brings back, must not start it again from the link that opened it). */
export function cleanAddress(): void {
  try {
    const u = new URL(location.href);
    // (the talk is named by the address's query, or, in the one link a talk makes, inside its #s= code)
    const inCode = !!talkInHash(u.hash);
    if (!u.searchParams.has('script') && !inCode) return;
    u.searchParams.delete('script'); u.searchParams.delete('slide'); u.searchParams.delete('slideId');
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
}

/** Wires the talk's history entry; returns `sync` (call it whenever a talk starts or ends) and the remover. */
export function talkHistory(env: TalkHistoryEnv, api: TalkHistoryApi): { sync(): void; off(): void } {
  let armed = false;
  const arm = () => { if (armed) return; try { env.history.pushState({ [KEY]: 1 }, '', env.href()); armed = true; } catch { /* no history here */ } };
  const sync = () => {
    if (api.on()) { arm(); return; }
    if (!armed) return;
    // (the talk ended another way: its entry is taken off; the popstate that brings is the one below with nothing armed)
    armed = false;
    try { if ((env.history.state as Record<string, unknown> | null)?.[KEY]) env.history.back(); } catch { /* no history here */ }
  };
  const off = env.listen(() => {
    if (!armed) { if (!api.on()) api.clean(); return; }
    armed = false;
    if (!api.on()) { api.clean(); return; }
    api.back();
    if (api.on()) arm();
  });
  return { sync, off };
}

/** A page inside another page (the audit's frames, an embed). Its history entries are the parent's too: one joint history, so a frame's `history.back()` takes off the newest entry of ANY frame and
 *  that frame's popstate went Back one slide (12 Dec, audit with 5 sizes at once: six capture slides were moved one back by a neighbour frame's talk ending).
 *  A frame has no browser edge swipe to serve. */
export const inFrame = (w: { self: unknown; top: unknown }): boolean => { try { return w.self !== w.top; } catch { return true; } };

/** The talk's one entry, wired to the page (Shell.tsx, once): kept light, so the boot does not load the talk's own code (talk.ts) for it. Returns the remover. */
export function wireTalkHistory(): () => void {
  if (typeof window === 'undefined' || typeof history === 'undefined' || inFrame(window)) return () => {};
  const h = talkHistory(
    { history, listen: (f) => { window.addEventListener('popstate', f); return () => window.removeEventListener('popstate', f); }, href: () => location.href },
    { on: talkOn, back: () => { useUi.getState().move('back'); }, clean: cleanAddress },
  );
  h.sync();
  const unsub = useUi.subscribe((s, p) => { if ((s.deck === null) !== (p.deck === null)) h.sync(); });
  return () => { unsub(); h.off(); };
}
