// The app's code has arrived and begun to run: the first import of main.tsx, so it is the first thing that runs of it. index.html's cover reads `ppsBootStarted`: before it, a wait is a wait for BYTES
// (so "nothing new arrived for 8 s" is a fair thing to say); after it, what the cover waits on is the app itself (its engine, fonts, scene and first frame, seconds of CPU on a phone with no file
// arriving), and "Still loading… a slow connection" would be untrue (the iPhone on good Wi-Fi, 22 Nov).
// (in a page only: node's tests read the frame's helpers below)
if (typeof window !== 'undefined') {
  Object.assign(window, { ppsBootStarted: true });
  // The class starts the cover's no-script hint's 25 s clock (index.html #boot-late): it speaks of a device slow at drawing, so it counts from here, never from the first byte (4 Dec review E-04).
  document.documentElement.classList.add('pps-started');
}

/** The query without the `r=<time>` a Reload adds to get past the browser's kept copy of the page (ui/shell/build-pill.ts reloadUrl). */
export function withoutReloadMark(search: string): string {
  const kept = search.slice(1).split('&').filter((p) => p && !/^r=\d+$/.test(p));
  return kept.length ? `?${kept.join('&')}` : '';
}
// (dropped on arrival, so an address copied from the bar does not carry it)
if (typeof window !== 'undefined' && typeof history !== 'undefined' && withoutReloadMark(location.search) !== location.search) {
  history.replaceState(history.state, '', `${location.pathname}${withoutReloadMark(location.search)}${location.hash}`);
}

// The Lecture notes' figure frame (ui/deck/figures/run.ts, owner 13 Dec 2026): the app inside a small frame on the reader's own page, at a paper box's size, that draws each slide's figure
// for Print notes. It is told apart by the frame's name, set by the page that holds it, so no address flag is needed. Being the first thing that runs of the app, this seals the frame's
// storage: a frame shares the reader's local and session storage, and the app writes there (the session it would put back, where a talk was left, the look, the Tests card), so the frame's
// own walk through a talk would overwrite the reader's. Its writes are dropped (its reads still work); the reader's page is never touched. Here and not in a file of its own: the boot entry
// holds a file budget (tests/boot-entry.test.ts).
export const NOTES_FRAME = 'pps-notes-figures';
type Win = Pick<Window, 'name' | 'parent'>;
/** True in the notes' figure frame: a frame of the same app, named by the page that holds it. */
export function isNotesFrame(w: Win | undefined = typeof window === 'undefined' ? undefined : window): boolean {
  try { return !!w && w.parent !== w && w.name === NOTES_FRAME; } catch { return false; }
}
/** The frame's storage writes dropped (its own window's Storage only: the page around it keeps its own). */
export function sealStorage(w: { Storage?: { prototype: Storage } }): void {
  const proto = w.Storage?.prototype;
  if (!proto) return;
  proto.setItem = function setItem(): void { /* (the notes' frame keeps nothing) */ };
  proto.removeItem = function removeItem(): void { /* (the notes' frame keeps nothing) */ };
  proto.clear = function clear(): void { /* (the notes' frame keeps nothing) */ };
}
if (typeof document !== 'undefined' && isNotesFrame()) {
  sealStorage({ Storage: typeof Storage === 'undefined' ? undefined : Storage });
  // (the stylesheets hide everything but the figure and its names in the frame: global.css, html.pps-notes-frame. A kind of page, marked before the first picture and never
  // changed while it is up, so nothing there comes or goes)
  document.documentElement.classList.add('pps-notes-frame');
}
