// What the menu can open in the 3D app: the talks and patients that exist here, with the titles, topics and summaries (strings.generated.ts).
// A talk is listed as soon as its deck is registered here (src/decks/*.ts); the batch that ports a deck adds one line.
import { UI } from '../strings.generated.ts';
import { builtinDecks, builtinDeck, lazyDecks, lazySlides } from '../../decks/registry.ts';
import { DECK_ALIAS } from '../deck/deck-of.ts';
import { groupTalks } from './talk-groups.ts';
export { CORE_TALKS, SECTIONS } from './talk-groups.ts';

export interface DeckMeta { id: string; title: string; short: string | null; summary: string | null; topic: string | null; level: string | null; minutes: number | null }
const meta = (id: string): DeckMeta => UI.decks.find((d) => d.id === id) as unknown as DeckMeta;

/** The talks the 3D app can play: id → how many slides it has here. */
export const PLAYABLE: Record<string, number> = Object.fromEntries([...builtinDecks().map((d) => [d.id, d.slides.length] as const), ...lazyDecks().map((d) => [d.id, d.slides] as const)]);
/** A talk that opens here: one built in (an id that was renamed counts), or one of your own (found by deckOf). */
export const isPlayable = (id: string) => id in PLAYABLE || (Object.hasOwn(DECK_ALIAS, id) && DECK_ALIAS[id] in PLAYABLE);
/** The menu's level words. */
export const LEVELS: Record<string, string> = { foundation: 'Foundation', core: 'Core', advanced: 'Advanced' };
/** The talk's stops, counting its slides (outline and quick check included). */
export const slideCount = (id: string): number => { const d = builtinDeck(id); return d ? d.slides.length + 2 : id in PLAYABLE ? (lazySlides(id) ?? PLAYABLE[id]!) + 2 : 0; };

/** The menu's Present list: the core path first, then each heading's talks, each talk that plays here once. */
export function presentTopics(): { topic: string; label: string; decks: DeckMeta[] }[] {
  const playable: string[] = UI.topics.flatMap((t) => t.decks.filter((d) => isPlayable(d.id)).map((d) => d.id as string));
  return groupTalks(playable).map((g) => ({ topic: g.topic, label: g.label, decks: g.ids.map((id) => meta(id)) }));
}

/** Patients, grouped as the menu groups them. */
export function patientGroups(): { group: string; patients: { id: string; label: string }[] }[] {
  const out: { group: string; patients: { id: string; label: string }[] }[] = [];
  for (const p of UI.presets) {
    let g = out.find((x) => x.group === p.group);
    if (!g) out.push(g = { group: p.group, patients: [] });
    g.patients.push({ id: p.id, label: p.label });
  }
  return out;
}
