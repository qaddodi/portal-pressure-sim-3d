// What the list of talks (?notes) offers and where "Get notes" goes. Pure, for node tests.
import { UI } from '../../strings.generated.ts';
import { groupTalks } from '../../menu/talk-groups.ts';

export interface ListGroup { topic: string; label: string; talks: { id: string; title: string }[] }

/** Every talk of the app under the menu's own headings, in the menu's order. */
export function listGroups(): ListGroup[] {
  const titles = new Map(UI.decks.map((d) => [d.id as string, d.title as string]));
  const all: string[] = UI.topics.flatMap((t) => t.decks.map((d) => d.id as string));
  return groupTalks(all).map((g) => ({ topic: g.topic, label: g.label, talks: g.ids.map((id) => ({ id, title: titles.get(id)! })) }));
}

/** The notes page's address for `ids` (one talk, or several as one PDF), with or without the 3D figures. */
export const notesHref = (ids: readonly string[], figures: boolean): string => `./?notes=${ids.map(encodeURIComponent).join(',')}&tab${figures ? '' : '&nofig'}`;

/** The button's words for `n` talks picked. */
export const getWords = (n: number): string => (n === 0 ? 'Get notes' : n === 1 ? 'Get notes for 1 talk' : `Get notes for ${n} talks`);
