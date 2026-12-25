// Whether the card or lens a view stands in is up to stay. One on its way out says false, and what is in it keeps its last picture, numbers and words until it has gone: the next slide has
// already moved the live model, the one probe and the slide's stores (owner, 25 Dec, motion review faults 1, 4, 5 and 6: docs/decisions.md).
import { createContext, useContext, useRef } from 'react';

export const Standing = createContext(true);
export const useStanding = (): boolean => useContext(Standing);

/** `v`, or what it was when the surface was last up to stay. A surface that comes back takes the value now. */
export function useStood<T>(v: T): T {
  const on = useStanding(), kept = useRef(v);
  if (on) kept.current = v;
  return kept.current;
}
