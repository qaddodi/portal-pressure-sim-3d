/** Preserve catalog order, including the original folder numbers, even for one picked slide. */
export function requestedTalks(order: readonly string[], filter: {
  only?: string;
  decks?: ReadonlySet<string> | null;
  pick?: ReadonlySet<string> | null;
}): string[] {
  const selected = filter.pick?.size
    ? new Set(Array.from(filter.pick, (key) => key.slice(0, key.lastIndexOf(':'))))
    : null;
  return order.filter((id) => (!filter.only || id === filter.only) && (!filter.decks || filter.decks.has(id))
    && (!selected || selected.has(id)));
}
