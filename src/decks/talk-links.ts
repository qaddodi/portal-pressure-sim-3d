// {talk:id} in a deck's words: another talk named by its id, printed as the talk's own title from the one menu table (UI.decks), in curly quotes, so a talk that is renamed, merged
// or retired can never leave a slide pointing at a talk that does not exist (review 3 Dec, 04-slides F1 / X5: "the Doppler after TIPS talk", "the TIPS and shunts talk").
//   "the {talk:tips-doppler} talk"   ->   the “Doppler ultrasound of TIPS” talk
// Filled in once when the deck loads (decks/overlay.ts withOverlay, the one pass every built-in deck takes), so everything downstream (the cards, the notes, the handout, the Presenter view,
// the lecture export) reads finished words. An id that is not a talk is an error at load, never a blank. tests/talk-links.test.ts holds every deck to it.
import { UI } from '../ui/strings.generated.ts';

const TOKEN = /\{talk:([\w-]+)\}/g;
const TITLES: ReadonlyMap<string, string> = new Map((UI.decks as readonly { id: string; title: string }[]).map((d) => [d.id, d.title]));

/** A talk's title as the menu prints it, or null for an id that is no talk. */
export const talkTitle = (id: string): string | null => TITLES.get(id) ?? null;

/** A string with its talk tokens filled in. */
export function expandTalkText(s: string): string {
  if (!s.includes('{talk:')) return s;
  return s.replace(TOKEN, (_, id: string) => {
    const t = TITLES.get(id);
    if (!t) throw new Error(`{talk:${id}} names no talk (the menu's talks are UI.decks in src/ui/strings.generated.ts)`);
    return `“${t}”`;
  });
}

const plain = (v: object): boolean => { const p = Object.getPrototypeOf(v); return p === Object.prototype || p === null; };

/** Any plain data (a deck) with every talk token in every string filled in; unchanged parts are shared with the input, so a deck with no token comes back as it is. */
export function expandTalksIn<T>(v: T): T {
  if (typeof v === 'string') return expandTalkText(v) as T;
  if (Array.isArray(v)) {
    let out: unknown[] | null = null;
    v.forEach((x, i) => { const y = expandTalksIn(x); if (y !== x) (out ??= v.slice())[i] = y; });
    return (out ?? v) as T;
  }
  if (v && typeof v === 'object' && plain(v)) {
    let out: Record<string, unknown> | null = null;
    for (const [k, x] of Object.entries(v)) { const y = expandTalksIn(x); if (y !== x) (out ??= { ...(v as Record<string, unknown>) })[k] = y; }
    return (out ?? v) as T;
  }
  return v;
}
