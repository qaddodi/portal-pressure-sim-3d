// A new deploy reaches an open tab (owner, 22 Nov), and the tab SAYS so, nothing more (owner, 1 Dec: "never reload the app automatically even when a new version appears").
// Two independent signals say a newer build is out: (1) the new worker took over (src/pwa/register.ts), (2) the page's own check: build-info.txt, which the deploy writes with the commit and which the worker never
// serves from a cache, differs from the commit this page was built from. Once one is seen the pill and the sticky note (with a Reload button only he presses) say so. The page never reloads, navigates or fades by itself:
// the new build is taken when he reloads or next opens the app. (tests/no-auto-reload.test.ts)
import { useUpdate } from './update-state.ts';
import { clock } from '../clock/frame.ts';
import { talkOn } from '../state/deck.ts';
import { buildLabel } from '../ui/shell/build-pill.ts';

/** How often the page asks the host which build is out while it is in front. */
export const POLL_MS = 60_000;

/** The commit a deploy wrote into build-info.txt ("commit abc12345"), or ''. */
export const parseBuildCommit = (text: string): string => /^commit[ \t]+(\S+)/m.exec(text)?.[1] ?? '';
/** The newer build's commit when build-info.txt names another build than `mine`; null when it is the same, or either is unknown (a local run has no commit: nothing to compare). */
export const newerBuild = (mine: string, text: string): string | null => { const c = parseBuildCommit(text); return mine && c && c !== mine ? c : null; };

/** The answer to a check he asks for: a newer build is out (its commit), this page is the newest, or it could not be told (offline, or a local run with no commit to compare). */
export type CheckAnswer = { kind: 'newer'; commit: string } | { kind: 'same' } | { kind: 'unknown' };
/** Reads build-info.txt now and compares it with `mine`. Never reloads or navigates: the row's own Update now does that when he presses it. */
export async function checkAnswer(mine: string, fetchInfo: () => Promise<string | null>): Promise<CheckAnswer> {
  if (!mine) return { kind: 'unknown' };
  try {
    const text = await fetchInfo();
    if (text === null) return { kind: 'unknown' };
    const c = parseBuildCommit(text);
    if (!c) return { kind: 'unknown' };
    return c !== mine ? { kind: 'newer', commit: c } : { kind: 'same' };
  } catch { return { kind: 'unknown' }; }
}
/** The page's own build-info.txt, straight from the host (never from a cache). */
export const fetchBuildInfo = async (): Promise<string | null> => { const r = await fetch(new URL('build-info.txt', document.baseURI), { cache: 'no-store' }); return r.ok ? r.text() : null; };
/** The check the Settings build row's button runs: asks now, and when a newer build is out tells the pill and the row (useUpdate), exactly as the page's own watch does. */
export async function checkForUpdateNow(): Promise<CheckAnswer> {
  const a = await checkAnswer(buildLabel(import.meta.env.VITE_BUILD), fetchBuildInfo);
  if (a.kind === 'newer') useUpdate.getState().found(a.commit);
  return a;
}

export interface UpdaterEnv {
  /** the commit this page was built from ('' in a local run: nothing is checked) */
  mine: string;
  /** build-info.txt's text, or null when it could not be read */
  fetchInfo(): Promise<string | null>;
  /** the note (a sticky line with a Reload button he presses) */
  offer(): void;
}

export function createUpdater(env: UpdaterEnv) {
  let pending = false, checking = false;
  const u = {
    get pending() { return pending; },
    /** A newer build is out (`commit` '' when only the worker said so). Tells the pill and the note once. Nothing else happens: the page stays as it is. */
    found(commit: string): void {
      if (pending) return;
      pending = true;
      useUpdate.getState().found(commit);
      env.offer();
    },
    /** Asks the host which build is out; a newer one is `found`. */
    async check(): Promise<void> {
      if (pending || checking || !env.mine) return;
      checking = true;
      try { const c = newerBuild(env.mine, (await env.fetchInfo()) ?? ''); if (c) u.found(c); } catch { /* offline: asked again later */ } finally { checking = false; }
    },
  };
  return u;
}

/** Whether the page asks the host for its build now: only in front, and never during a talk (audit 10 Dec, 1.3.3: the 60 s ask went on through a lecture; the reload note was already
 *  held then, so asking only cost the network and the radio). The next ask after the talk, or the tab coming to the front, finds a newer build. */
export const mayAsk = (hidden: boolean, talk: boolean): boolean => !hidden && !talk;

/** Starts the page's own watch (a built page, once): the build-info check when the tab comes to the front, comes back online and every POLL_MS while in front.
 *  `offer` puts up the sticky note. Returns the updater, for the worker's signal. */
export function startUpdateWatch(offer: () => void): ReturnType<typeof createUpdater> {
  const u = createUpdater({
    mine: buildLabel(import.meta.env.VITE_BUILD),
    fetchInfo: fetchBuildInfo,
    offer,
  });
  const ask = () => { if (mayAsk(document.hidden, talkOn())) void u.check(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
  addEventListener('pageshow', ask); addEventListener('online', ask);
  clock.every(ask, POLL_MS);
  clock.after(ask, 5000);
  return u;
}
