// A tab left open across a deploy asks for hashed files the new site no longer serves, so a part it opens (the menus, a pane) cannot come (17 Dec 2026: "Preparing the menu…" for ever).
// The newest build has them: a person is waiting on the part, so the page goes there once, keeping what is on the screen (boot/reload.ts), never while a talk plays.
import { reloadKeepingState } from './reload.ts';
import { talkOn } from '../state/deck.ts';
import { buildLabel } from '../ui/shell/build-pill.ts';

/** The tab's own record (gone when the tab closes) of the build it last went away from. */
export const GONE_KEY = 'pps:chunk-gone-from';
export interface GoneEnv { online: boolean; talk: boolean; build: string; store: Pick<Storage, 'getItem' | 'setItem'> | null; reload(): void }

/** Go to the newest build, once per build this tab runs: a second failure on the same build (the host really lacks the file) says so in words instead of reloading in a loop. True when it went. */
export function reloadForGoneChunk(env: GoneEnv): boolean {
  if (!env.online || env.talk || !env.store) return false;
  try { if (env.store.getItem(GONE_KEY) === env.build) return false; env.store.setItem(GONE_KEY, env.build); } catch { return false; }
  env.reload();
  return true;
}

const realStore = (): GoneEnv['store'] => { try { return typeof sessionStorage === 'undefined' ? null : sessionStorage; } catch { return null; } };
/** A part a person is waiting on could not be read because its file is gone: reload onto the newest build, once. */
export const reloadOnGoneChunk = (): boolean => reloadForGoneChunk({
  online: typeof navigator === 'undefined' || navigator.onLine !== false, talk: talkOn(), build: buildLabel(import.meta.env.VITE_BUILD as string | undefined), store: realStore(),
  reload: () => { void reloadKeepingState(); },
});
