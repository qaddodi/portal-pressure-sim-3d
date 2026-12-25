// Words that change under a cross-fade: the words now, and after them the ones they replaced for as long as those take to fade out. Each keeps its own element (`id` is its key), so a name on its
// way out is the same name, at its own size, and nothing is switched off (owner, 25 Dec, motion review fault 5).
import { useEffect, useRef, useState } from 'react';
import { clock } from '../../clock/frame.ts';
import { D_SMALL, LEAVE_SLACK_MS } from '../motion.ts';

export interface Said<T> { id: number; k: string; v: T }

/** The list with `v` as the words now: the same words said again only take the new value; other words push the old ones down the list. Pure. */
export function say<T>(list: readonly Said<T>[], k: string, v: T): readonly Said<T>[] {
  const now = list[0];
  if (now?.k === k) return now.v === v ? list : [{ ...now, v }, ...list.slice(1)];
  return [{ id: (now?.id ?? 0) + 1, k, v }, ...list];
}

export function useSaid<T>(k: string, v: T): readonly Said<T>[] {
  const list = useRef<readonly Said<T>[]>([]), [, again] = useState(0);
  list.current = say(list.current, k, v);
  const now = list.current[0]!.id;
  useEffect(() => {
    if (list.current.length < 2) return;
    // (every one that is out by then goes; one replaced since has a timer of its own)
    const t = clock.after(() => { list.current = list.current.filter((x) => x.id >= now); again((n) => n + 1); }, D_SMALL + LEAVE_SLACK_MS, 'said');
    return () => clock.cancel(t);
  }, [now]);
  return list.current;
}
