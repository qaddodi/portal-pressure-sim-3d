// What the menu can open in the 3D app: the talks and patients that exist here, with the 2D app's titles, topics and summaries (strings.generated.ts).
// A talk is listed as soon as its deck is registered here (src/decks/*.ts); the batch that ports a deck adds one line.
import { UI } from '../strings.generated.ts';
import { builtinDecks, builtinDeck, lazyDecks } from '../../decks/registry.ts';
import { DECK_ALIAS } from '../deck/deck-of.ts';

export interface DeckMeta { id: string; title: string; short: string | null; summary: string | null; topic: string | null; level: string | null; minutes: number | null; slides: number }
const meta = (id: string): DeckMeta => UI.decks.find((d) => d.id === id) as unknown as DeckMeta;

/** The talks the 3D app can play: id → how many slides it has here. */
export const PLAYABLE: Record<string, number> = Object.fromEntries([...builtinDecks().map((d) => [d.id, d.slides.length] as const), ...lazyDecks().map((d) => [d.id, d.slides] as const)]);
/** A talk that opens here: one built in (an old id the 2D app renamed counts), or one of your own (found by deckOf). */
export const isPlayable = (id: string) => id in PLAYABLE || (Object.hasOwn(DECK_ALIAS, id) && DECK_ALIAS[id] in PLAYABLE);
/** The 2D menu's level words. */
export const LEVELS: Record<string, string> = { foundation: 'Foundation', core: 'Core', advanced: 'Advanced' };
/** The talk's stops as the 2D app counts its slides (outline and quick check included). */
export const slideCount = (id: string): number => { const d = builtinDeck(id); return d ? d.slides.length + 2 : id in PLAYABLE ? PLAYABLE[id]! + 2 : 0; };

/** The 12 core talks, in the order the menu leads with them (Mohammad, 28 Nov 2026: core first, the other 30 unchanged under "More talks"). */
export const CORE_TALKS: readonly string[] = [
  'circulation', 'hvpg', 'stiffness', 'varices', 'carvedilol', 'variceal-bleed',
  'next-bleed', 'tips-candidacy', 'tips-complete', 'ascites', 'encephalopathy', 'recompensation',
];

/** The menu's Present list: the core talks first, then every other talk that plays here under "More talks" in the 2D app's topic order, each talk once. */
export function presentTopics(): { topic: string; label: string; decks: DeckMeta[] }[] {
  const playable: string[] = UI.topics.flatMap((t) => t.decks.filter((d) => isPlayable(d.id)).map((d) => d.id as string));
  const core = CORE_TALKS.filter((id) => playable.includes(id));
  const more = playable.filter((id) => !core.includes(id));
  return [{ topic: 'core', label: 'Core talks', decks: core.map((id) => meta(id)) }, { topic: 'more', label: 'More talks', decks: more.map((id) => meta(id)) }].filter((t) => t.decks.length);
}

/** Patients, grouped as the 2D menu groups them. */
export function patientGroups(): { group: string; patients: { id: string; label: string }[] }[] {
  const out: { group: string; patients: { id: string; label: string }[] }[] = [];
  for (const p of UI.presets) {
    let g = out.find((x) => x.group === p.group);
    if (!g) out.push(g = { group: p.group, patients: [] });
    g.patients.push({ id: p.id, label: p.label });
  }
  return out;
}
export const patientLabel = (id: string) => UI.presets.find((p) => p.id === id)?.label ?? '';
