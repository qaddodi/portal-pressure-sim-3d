// The one presence of a surface that is in the page only while it is shown (menu unification, stage 4: reports/menu-unification.md 3.2 "one motion set").
// Why mount-on-open for the menus, not "always in the page and faded": every menu's entrance is the 2D stylesheet's own keyframes (`.menu` slide-from-edge, `.umenu`
// slide-from-edge, a sheet's mn-sheet-in), which play when the element is put in the page; and their content starts on mount (From readings builds its 2D form when its
// body mounts, the main menu wires its tab swipe and keyboard on it). A menu kept in the page would need those 2D entrances rewritten as transitions and every content
// hook re-keyed on "open". So every menu is mounted on open and kept for its leave through this one hook, with the leave time of its kind and mode (surface/motion.ts).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clock } from '../../clock/frame.ts';

/** Mounted while shown; `leaving` for the length of the exit (`ms`, from surface/motion.ts leaveMs, or a motion.ts token for a part inside a surface). */
export function usePresence(open: boolean, ms: number): { shown: boolean; leaving: boolean } {
  const [shown, setShown] = useState(open);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (open) { setShown(true); setLeaving(false); return; }
    if (!shown) return;
    setLeaving(true);
    const t = clock.after(() => { setShown(false); setLeaving(false); }, ms, 'presence');
    return () => clock.cancel(t);
  }, [open, shown, ms]);
  return { shown: shown || open, leaving: leaving && !open };
}

/** The same for a list of parts (the pinned cards, the card the phone browses): each id that leaves the list is kept, `leaving`, for `ms`, then let go; one that comes back
 *  before then is simply shown again. Kept ids follow the shown ones, in the order they left. */
export function usePresentList<T extends string>(ids: readonly T[], ms: number): { id: T; leaving: boolean }[] {
  const [gone, setGone] = useState<readonly { id: T; until: number }[]>([]);
  const was = useRef<readonly T[]>(ids);
  const key = ids.join('|');
  useLayoutEffect(() => {
    const left = was.current.filter((x) => !ids.includes(x));
    was.current = ids;
    const now = clock.now();
    setGone((g) => [...g.filter((x) => !ids.includes(x.id) && !left.includes(x.id)), ...left.map((id) => ({ id, until: now + ms }))]);
  }, [key]);  // eslint-disable-line react-hooks/exhaustive-deps
  // one wait for the soonest leave; each leave ends at its own time
  const soonest = gone.length ? Math.min(...gone.map((x) => x.until)) : null;
  useEffect(() => {
    if (soonest == null) return;
    const t = clock.after(() => { const now = clock.now(); setGone((g) => g.filter((x) => x.until > now + 1)); }, Math.max(0, soonest - clock.now()), 'presence');
    return () => clock.cancel(t);
  }, [soonest]);
  const out = ids.map((id) => ({ id, leaving: false }));
  for (const g of gone) if (!ids.includes(g.id)) out.push({ id: g.id, leaving: true });
  return out;
}
