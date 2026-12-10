// What the chart's mark groups say about themselves: whether a group is drawn, and how many rows of What to graph are ticked. Pure: the store's state in, a number out.
import { markHidden } from './store.ts';

type MarkState = Parameters<typeof markHidden>[0];
/** a group of marks is drawn while any of it is */
export const groupShown = (g: { keys: readonly string[] }, st: MarkState): boolean => g.keys.some((k) => !markHidden(st, k));
/** "n graphed": the rows the person sees ticked, the measures drawn plus the mark groups drawn (a group is one row however many medicines it holds) */
export function graphedCount(measureIds: readonly string[], on: Record<string, boolean>, groups: readonly { keys: readonly string[] }[], st: MarkState): number {
  return measureIds.filter((id) => on[id]).length + groups.filter((g) => groupShown(g, st)).length;
}

