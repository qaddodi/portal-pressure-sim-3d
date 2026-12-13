import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { reconcile, drop, prepare, type Entry, type Wanted } from './stack.ts';

/** The entries of one slot: follow `wanted` before paint (the old card is marked leaving in the same commit the new one mounts in).
 *  `pre`: the card the next slide will bring, kept built and hidden beside the current one (stack.ts `prepare`). */
export function useStack(wanted: Wanted | null, pre: Wanted | null = null): { entries: Entry[]; gone: (key: string) => void } {
  const [entries, setEntries] = useState<Entry[]>([]);
  const key = wanted ? wanted.key : '';
  const id = wanted ? wanted.id : null;
  useLayoutEffect(() => { setEntries((e) => reconcile(e, key && id ? { key, id } : null)); }, [key, id]);
  const preKey = pre ? pre.key : '';
  const preId = pre ? pre.id : null;
  // (after the layout effect above, and after the paint: a card that is wanted now and was built ahead has already been taken in by `reconcile`, so only a card still hidden goes here)
  useEffect(() => { setEntries((e) => prepare(e, preKey && preId ? { key: preKey, id: preId } : null)); }, [preKey, preId]);
  const gone = useCallback((k: string) => setEntries((e) => drop(e, k)), []);
  return { entries, gone };
}
