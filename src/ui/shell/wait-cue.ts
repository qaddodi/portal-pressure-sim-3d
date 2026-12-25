// One calm cue for every unexpected wait (splash plan A7, 22 Nov): the "Preparing…" look (a small spinner and the words) in a quiet pill, shown when the wait passes `after` ms (300 by default),
// eased in and out, never blanking the figure (it sits over it, the figure stays faintly visible). The three waits that can happen after the first picture all call it, so they read the same: a dive held for its
// parts (scene.ts goTo), the Circuit's first open (view-actions.ts) and a pane whose code has not arrived (LazyBoundary). `tests/wait-cue.test.ts` checks that each held path calls it.
import { clock } from '../../clock/frame.ts';
import { D_SMALL, fadeMs } from '../a11y/motion.ts';
import { bindReaderVars, CUE_VARS } from './foot-note.ts';

export const CUE_AFTER_MS = 300;
/** A figure still being drawn after this long says a second line (owner's pick B, 25 Dec): "This can take a minute". */
export const CUE_LONG_MS = 8000;
export const CUE_LONG_WORDS = 'This can take a minute';
const drawn = (what: string): boolean => what === 'the lobule' || what === 'the sinusoid';
export interface CueOptions { /** where it sits: inside this element (centred in it), or over the whole screen when absent */ host?: HTMLElement | null; /** ms of wait before it shows */ after?: number }

/** The words: what is being drawn or prepared, and how far it has come when what is read in says (0 to 1: the Lobule's weld file on a slow link). */
const percent = (share: number): number => Math.round(Math.min(1, Math.max(0, share)) * 100);
export const cueWords = (what: string, share?: number): string => `${drawn(what) ? 'Drawing' : 'Preparing'} ${what}…${share === undefined ? '' : ` ${percent(share)}%`}`;
/** The end of a wait, which can also be told how far the thing waited for has come. */
export interface Cue { (): void; /** how far what is read in has come (0 to 1), or null to say no more of it (the words go back to the plain line) */ progress?: (share: number | null) => void }

/** A wait has begun: returns `done`, to call when it ends. A wait shorter than `after` shows nothing at all. */
export function waitCue(what: string, o: CueOptions = {}): Cue {
  if (typeof document === 'undefined') return () => undefined;
  let el: HTMLDivElement | null = null, words: HTMLSpanElement | null = null, ended = false, share: number | undefined, unbind: (keep?: boolean) => void = () => {};
  let longer: ReturnType<typeof clock.after> | undefined;
  const timer = clock.after(() => {
    if (ended) return;
    const c = document.createElement('div');
    c.className = o.host ? 'sh-waitcue in-host' : 'sh-waitcue'; c.setAttribute('data-glass', ''); c.setAttribute('role', 'status');
    const spin = document.createElement('i'); spin.setAttribute('aria-hidden', 'true');
    const w = document.createElement('span'); w.textContent = cueWords(what, share);
    words = w; c.append(spin, w);
    if (drawn(what)) {
      const more = document.createElement('span'), line = document.createElement('span');
      more.className = 'sh-waitmore'; line.textContent = CUE_LONG_WORDS; more.append(line); c.append(more);
      longer = clock.after(() => { if (!ended) more.classList.add('on'); }, CUE_LONG_MS - (o.after ?? CUE_AFTER_MS), 'wait-cue-long');
    }
    if (!o.host) unbind = bindReaderVars(c, CUE_VARS);
    (o.host ?? document.body).append(c);
    el = c;
    clock.after(() => { if (!ended) c.classList.add('on'); }, 0, 'wait-cue-on');   // (a task later, so the first paint is the cue at 0 and the fade is seen)
  }, o.after ?? CUE_AFTER_MS, 'wait-cue');
  const done: Cue = () => {
    if (ended) return;
    ended = true; clock.cancel(timer);
    if (longer !== undefined) clock.cancel(longer);
    const c = el;
    if (!c) return;
    c.classList.remove('on'); unbind(true);   // (it fades where it stood: the next slide's cards move the room under it)
    clock.after(() => { c.remove(); }, fadeMs(D_SMALL) + 40, 'wait-cue-off');
  };
  // (the share is kept for a cue that has not shown yet: a short wait shows nothing at all, a longer one shows how far it has come)
  done.progress = (k) => {
    const step = k === null ? undefined : Math.floor(Math.min(1, Math.max(0, k)) * 20) / 20;   // (in fives of a hundred: a status line read aloud is not said at every chunk that arrives)
    if (ended || step === share) return;
    share = step; if (words) words.textContent = cueWords(what, share);
  };
  return done;
}
