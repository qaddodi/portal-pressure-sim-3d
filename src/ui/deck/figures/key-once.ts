// A lens's colour key is printed once on a page (design lead, 15 Dec 2026, circuit Figs 1, 3, 6, 9, 11: the same gradient and the same hepatic-artery key under every plate of a page).
// A reader looks up the colours once; the figures after it on the page say "Colors as in Fig. 3" where their key would have stood.
// Done after the sheets are laid and numbered (the numbers are the final ones, a plate that
// waited for room prints after the one that came after it in the order): taking a key away only frees room, so no sheet can come out too full for it. Pure over a document's elements, judged in node
// (tests/notes-key-once.test.ts); handout.ts figKeyHTML marks each single-lens key `data-key` (the lens and the artery it names), and each figure's caption holds an empty `.fk-same` for these words.
//
// A group whose panels are coloured by different lenses has keys that carry their panels' letters (`gp-for`): they stay, their letters are what they say.

const kids = (e: Element): Element[] => Array.from(e.children);
const cls = (e: Element, c: string): boolean => (typeof e.className === 'string' ? e.className : (e.getAttribute('class') ?? '')).split(' ').includes(c);
const walk = (e: Element, f: (k: Element) => void): void => { for (const k of kids(e)) { f(k); walk(k, f); } };
const within = (e: Element, c: string): Element[] => { const out: Element[] = []; walk(e, (k) => { if (cls(k, c)) out.push(k); }); return out; };

/** The words under a figure whose key a figure before it on the page printed: "Colors as in Fig. 3.", "Colors as in Figs. 1 and 3.". */
export const colorsAs = (nos: readonly number[]): string => {
  const n = [...new Set(nos)].sort((a, b) => a - b);
  return n.length === 1 ? `Colors as in Fig. ${n[0]}.` : `Colors as in Figs. ${n.slice(0, -1).join(', ')} and ${n.at(-1)}.`;
};

/** On each sheet of `host` (the page, in print order), each lens key after the first figure that prints it is taken out, and the figure's caption says where the colours are. */
export function keysOnce(host: Element): void {
  for (const sheet of kids(host)) {
    const seen = new Map<string, number>();
    for (const fig of within(sheet, 'fig')) {
      const no = Number(/\d+/.exec(within(fig, 'fk-no')[0]?.textContent ?? '')?.[0] ?? NaN);
      const as: number[] = [], gone: Element[] = [];
      for (const key of within(fig, 'fig-scale')) {
        const id = key.getAttribute('data-key');
        if (!id || !Number.isFinite(no)) continue;
        const was = seen.get(id);
        if (was == null) seen.set(id, no);
        else if (was !== no) { as.push(was); gone.push(key); }
      }
      if (!gone.length) continue;
      const slot = within(fig, 'fk-same')[0];
      // (a figure with nowhere to say it keeps its key: a key taken out with no word of it would leave the colours unread)
      if (!slot) continue;
      for (const g of gone) g.replaceWith();
      slot.textContent = ` ${colorsAs(as)}`;
    }
  }
}
