// Reload onto the newest build keeping what is on the screen (the build pill's own address: the talk and slide, or the patient with settings, view and camera).
import { reloadUrl, cachePrefix } from '../ui/shell/build-pill.ts';
import { talkOn } from '../state/deck.ts';
import { clock } from '../clock/frame.ts';

export async function reloadKeepingState(): Promise<void> {
  let state: string | null = null;
  try {
    // (a link not yet shown keeps its own words: the screen would answer for it with the patient before it, and `?home=` or `?script=` would be lost)
    const [{ linkWaiting }, { useShell }, { withMenu }] = await Promise.all([import('../ui/shell/deep-link.ts'), import('../ui/shell/store.ts'), import('../ui/shell/build-pill.ts')]);
    if (!linkWaiting(location.search, location.hash, talkOn())) {
      const { sheet, menuTab } = useShell.getState();
      state = withMenu((await import('../ui/shell/share-wire.ts')).shareLinkNow(), sheet !== 'menu' ? null : menuTab === 'present' ? 'present' : 'patients');
    }
  } catch { /* (the app is not up: the page's own address) */ }
  location.replace(reloadUrl(location.href, Date.now(), state));
}

/** Drops this copy's service worker and caches (this scope's only: other apps on the origin keep theirs). */
export async function dropThisCopy(): Promise<void> {
  const scope = new URL('./', location.href), pre = cachePrefix(location.href), jobs: Promise<unknown>[] = [];
  if (navigator.serviceWorker?.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.filter((r) => r.scope === scope.href).map((r) => r.unregister()))));
  if ('caches' in window) jobs.push(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(pre)).map((k) => caches.delete(k)))));
  await Promise.all(jobs);
}

/** What loading the newest build is made of; a test hands in its own. */
export interface NewestDeps { drop(): Promise<void>; reload(): Promise<void>; after(fn: () => void, ms: number): unknown; cancel(h: unknown): void }
const realDeps: NewestDeps = { drop: dropThisCopy, reload: reloadKeepingState, after: (fn, ms) => clock.after(fn, ms), cancel: (h) => { clock.cancel(h as Parameters<typeof clock.cancel>[0]); } };

/**
 * Load the newest build, which an installed home-screen app has no other way to do: drop this copy, then reload onto the address of what is on the screen. The one path the build pill and
 * Settings › Diagnostics › Update now both take. A copy that is slow to drop is not waited on for more than 3 s. The page is reloaded ONCE: whichever comes first, the cleanup or the 3 s, goes
 * (the cleanup finishing after the deadline used to reload a second time, 12 Dec 2026 outside review M5), and the returned promise settles then, never left waiting on a cleanup that does not end.
 */
export function loadNewestBuild(d: NewestDeps = realDeps): Promise<void> {
  return new Promise<void>((done) => {
    let went = false;
    const go = (): void => { if (went) return; went = true; d.cancel(t); void d.reload().then(done, done); };
    const t = d.after(go, 3000);
    d.drop().catch(() => undefined).then(go);
  });
}
