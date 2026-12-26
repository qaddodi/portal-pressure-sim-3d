// What the Presenter view shows for each stop, from the one notes model the printed notes read. Its own file so the boot entry carries the window's opener
// (presenter-link.ts) without the notes model and the asked questions: the link reads this in when it first publishes (tests/boot-entry.test.ts).
import { CHECK_TITLE, CHECK_LINE } from '../../decks/check.ts';
import { OUTLINE_TITLE, outlineOf } from '../../decks/outline.ts';
import type { Deck } from '../../decks/schema.ts';
import { notesOf, NOTE_WORDS } from './notes-model.ts';
import { ASKED } from '../../decks/say/asked.ts';

export type View = {
  id?: string; kicker: string; title: string; line: string; say?: string; notes: string; ask?: [string, string] | undefined;
  /** what to press beyond one Next, the sources, and the question's label: "Ask the room" when it is asked aloud, "Questions you may get" when it waits for after the talk */
  do?: string; sources?: string; askLabel?: string;
};
/** What the notes window shows for each stop: the outline, each slide, the quick check (the same stops the talk plays). Each slide reads the one notes model the printed notes read
 *  (notes-model.ts), so the two say the same: a slide cut into cards shows its slide's notes on each card. `text` reads a note's braces at its slide. */
export function viewsOf(d: Deck, sayOf: (deck: string, slide: string) => string = () => '', text: (t: string, at: number) => string = (t) => t): View[] {
  const blocks = notesOf(d, sayOf, text), picked = !!ASKED[d.id]?.length;
  const blockAt = d.slides.map((_, i) => blocks.findLast((b) => b.at <= i)!);
  return [
    { kicker: '', title: OUTLINE_TITLE, line: outlineOf(d).join(' · '), notes: '' },
    ...d.slides.map((s, i) => {
      const b = blockAt[i]!;
      return {
        id: s.id, kicker: s.kicker, title: s.title, line: s.line, say: b.say, notes: b.background.join('\n\n'), ask: b.asks[0],
        do: b.do.join(' · '), sources: b.sources.join('; '), askLabel: b.asked || !picked ? NOTE_WORDS.ask : NOTE_WORDS.later,
      };
    }),
    { kicker: '', title: CHECK_TITLE, line: CHECK_LINE, notes: d.checks.map(([q, a]) => `${q}\n${a}`).join('\n\n') },
  ];
}

/** The slide list's names: a part of a cut slide (decks/screen-cuts.ts) under a title the list already has says it goes on from it, the part before it or not. */
export const listTitles = (views: readonly { id?: string; title: string }[]): string[] => {
  const named = new Set<string>();
  return views.map((v, i) => {
    const key = `${v.id?.replace(/-\d+$/, '') ?? i}\n${v.title}`, again = named.has(key) || (i > 0 && views[i - 1]!.title === v.title);
    named.add(key);
    return again ? `${v.title} (continued)` : v.title;
  });
};

/** The slide list's groups (toggleJump): the stops in order, a new group wherever the kicker changes, each item the stop's index. */
export function jumpGroups(views: readonly { kicker: string }[]): { k: string; items: number[] }[] {
  const groups: { k: string; items: number[] }[] = [];
  views.forEach((v, i) => { const k = v.kicker || ''; if (groups.at(-1)?.k !== k) groups.push({ k, items: [] }); groups.at(-1)!.items.push(i); });
  return groups;
}

