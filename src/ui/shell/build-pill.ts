// The build pill's pure parts (the tab itself is BuildPill.tsx).

// (the commit label is the offline layer's, src/pwa/build-label.ts: the pill reads it, the service worker's cache name too; docs/layers.md)
import { buildLabel } from '../../pwa/build-label.ts';
export { buildLabel };
export const BADGE_H = 16;
/** The pill's two grounds, the only two it has: orange for the build this page runs, green when a newer one is out (tap to update).
 *  Nothing about the build's checks or the test suite is ever shown on it (Mohammad, 27 Nov: beta testers see it). */
export const PILL_COLORS = { current: '#c9430d', newer: '#0b7a3b' } as const;
export const pillColor = (newer: string | null): string => (newer !== null ? PILL_COLORS.newer : PILL_COLORS.current);
/** The pill's words: always the commit this page RUNS; when a newer build is out (`newer`: its commit, '' when not known; the pill is one line wide, so only the running commit is named) the pill says so first, so a stale tab is never mistaken for the newest. */
export const updateText = (label: string, newer: string | null): string =>
  newer === null ? `PREVIEW${label ? ` · ${label}` : ''}`
    : `NEW BUILD · TAP TO UPDATE${label ? ` · on ${label}` : ''}`;   // (short: one line on a phone; the new commit is in the build note once reloaded)

/** The build in plain words, the words of Settings' first row: "Build 56cb768a". Whether a newer one is out is not in these words: the row's action says "Update now" then (settingsBuildRow). */
export const buildNote = (label: string): string => `Build ${label || 'local'}`;

/**
 * Settings' first row (preview builds): ONE element for the build and the update. `action` is null while this page runs the newest build (the row is only the build, nothing to tap);
 * when a newer one is out (`newer`: its commit, '' when not known) the row is a button whose action says "Update now" (and "Reloading…" once tapped).
 */
export const settingsBuildRow = (label: string, newer: string | null, busy: boolean): { text: string; action: string | null } =>
  ({ text: buildNote(label), action: busy ? 'Reloading…' : newer !== null ? 'Update now' : null });

/** This copy's service worker scope and cache-name prefix (`pps3d@`). */
export const cachePrefix = (href: string) => `pps3d@${new URL('./', href).pathname}@`;
/** The link to what is on the screen, saying too that the menu is open (at Present or Patients), so a reload comes back to it. */
export function withMenu(state: string, tab: 'present' | 'patients' | null): string {
  if (!tab) return state;
  const u = new URL(state);
  u.searchParams.set('home', tab);
  return u.href;
}

/** The address to reload to: this page's own, with `r` set to now, and (when `state` is given: the link to what is on the screen, share-wire.ts shareLinkNow) the talk and slide, or the
 *  patient with its settings, view, selection and camera, in place of whatever the address said when the page was opened (the page's address does not follow the screen, so reloading it
 *  alone went back to where the page had started: Mohammad, 20 Nov, "when I hit the preview pill to refresh we should be in the same slide again"). The page's other query words stay. */
export function reloadUrl(href: string, now: number, state?: string | null): string {
  const u = new URL(href);
  if (state) {
    const s = new URL(state, href);
    for (const k of ['script', 'slide', 'slideId', 'at', 'preset', 'home']) u.searchParams.delete(k);
    for (const k of ['script', 'slide', 'at', 'home']) { const v = s.searchParams.get(k); if (v != null) u.searchParams.set(k, v); }
    u.hash = s.hash;
  }
  u.searchParams.set('r', String(now));
  return u.href;
}

/** The build row's words while and after he asks "is there a newer build?" (the check button): null puts the build's own words back. */
export type CheckPhase = 'idle' | 'checking' | 'same' | 'newer' | 'unknown';
export const checkWords = (phase: CheckPhase): string | null =>
  phase === 'checking' ? 'Checking…' : phase === 'same' ? 'Up to date' : phase === 'newer' ? 'Newer build ready' : phase === 'unknown' ? 'Couldn\u2019t check' : null;
