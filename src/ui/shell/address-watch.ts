// What a changed address means (the pasted-link watcher, share-wire.ts watchSharedAddress). Pure: the page's pieces are handed in, so a test walks it.
// Every change of the address is recorded as it happens, not only a link's: clear the address and paste the same link again, and it is a new link that opens again
// (12 Dec 2026 outside review, L1: the last address stayed on the first link and the second paste counted as nothing new).
export interface WatchHooks<S> {
  hash(): string;
  /** The link in an address, or null when it cannot be read. */
  read(hash: string): S | null;
  hasShare(hash: string): boolean;
  talkOn(): boolean;
  isTalk(s: S): boolean;
  /** The address left a link: what it still had pending is dropped. */
  left(): void;
  unread(): void;
  open(s: S): void;
  openTalk(s: S, hash: string): void;
}
export function addressWatcher<S>(h: WatchHooks<S>): () => void {
  let last = h.hash();
  return () => {
    const hash = h.hash();
    if (hash === last) return;
    last = hash;
    if (!h.hasShare(hash)) { h.left(); return; }
    const s = h.read(hash);
    if (!s) { h.unread(); return; }
    if (h.talkOn()) return;   // (a talk is running: the link waits for the next load, the talk is not thrown away)
    if (h.isTalk(s)) h.openTalk(s, hash); else h.open(s);
  };
}
