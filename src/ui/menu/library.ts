// What the menu can open in the 3D app: the talks and patients that exist here, with the original titles, topics and summaries (strings.generated.ts).
// A talk is listed as soon as its deck is registered here (src/decks/*.ts); the batch that ports a deck adds one line.
import { UI } from '../strings.generated.ts';
import { builtinDecks, builtinDeck, lazyDecks } from '../../decks/registry.ts';
import { DECK_ALIAS } from '../deck/deck-of.ts';

export interface DeckMeta { id: string; title: string; short: string | null; summary: string | null; topic: string | null; level: string | null; minutes: number | null }
const meta = (id: string): DeckMeta => UI.decks.find((d) => d.id === id) as unknown as DeckMeta;

/** The talks the 3D app can play: id → how many slides it has here. */
export const PLAYABLE: Record<string, number> = Object.fromEntries([...builtinDecks().map((d) => [d.id, d.slides.length] as const), ...lazyDecks().map((d) => [d.id, d.slides] as const)]);
/** A talk that opens here: one built in (an old id the original renamed counts), or one of your own (found by deckOf). */
export const isPlayable = (id: string) => id in PLAYABLE || (Object.hasOwn(DECK_ALIAS, id) && DECK_ALIAS[id] in PLAYABLE);
/** The original menu's level words. */
export const LEVELS: Record<string, string> = { foundation: 'Foundation', core: 'Core', advanced: 'Advanced' };
/** The talk's stops as the original counts its slides (outline and quick check included). */
export const slideCount = (id: string): number => { const d = builtinDeck(id); return d ? d.slides.length + 2 : id in PLAYABLE ? PLAYABLE[id]! + 2 : 0; };

/** The 12 core talks, in teaching order (Mohammad, 2 Dec 2026, menu option A: Sites second; Who should get a TIPS moved to Cases and trials). */
export const CORE_TALKS: readonly string[] = [
  'circulation', 'sites', 'hvpg', 'stiffness', 'varices', 'carvedilol',
  'variceal-bleed', 'next-bleed', 'ascites', 'encephalopathy', 'tips-complete', 'recompensation',
];

/** Every other talk under its heading, in this order (docs/approved/talks-menu.md). A talk that plays here but is in no heading lands in the last one, so none is ever lost. */
export const SECTIONS: readonly { topic: string; label: string; ids: readonly string[] }[] = [
  { topic: 'works', label: 'How it works', ids: ['two-inflows', 'circuit', 'hyperdynamic', 'lobule', 'day'] },
  { topic: 'measuring', label: 'Measuring', ids: ['doppler', 'endoscopy'] },
  { topic: 'vascular', label: 'Vascular liver disease', ids: ['prehepatic', 'meso-rex', 'ncph', 'budd-chiari', 'outflow'] },
  { topic: 'treatment', label: 'Treatment', ids: ['treatment', 'gastric-varices', 'albumin', 'kidney', 'tips-doppler'] },
  { topic: 'special', label: 'Special patients', ids: ['cause-treated', 'tipping', 'masld', 'pregnancy'] },
  {
    topic: 'cases', label: 'Cases and trials',
    ids: ['where-resistance', 'choose-treatment', 'tips-candidacy', 'same-gradient', 'two-lesions', 'ten-years', 'landmark-trials', 'history', 'first-tap', 'bleed-72h'],
  },
];

/** The menu's Present list: the core path first, then each heading's talks, each talk that plays here once. */
export function presentTopics(): { topic: string; label: string; decks: DeckMeta[] }[] {
  const playable: string[] = UI.topics.flatMap((t) => t.decks.filter((d) => isPlayable(d.id)).map((d) => d.id as string));
  const placed = new Set<string>(CORE_TALKS);
  const groups = [{ topic: 'core', label: 'Core talks', ids: CORE_TALKS.filter((id) => playable.includes(id)) }];
  for (const s of SECTIONS) { const ids = s.ids.filter((id) => playable.includes(id) && !placed.has(id)); ids.forEach((id) => placed.add(id)); groups.push({ topic: s.topic, label: s.label, ids }); }
  groups[groups.length - 1]!.ids.push(...playable.filter((id) => !placed.has(id)));
  return groups.filter((g) => g.ids.length).map((g) => ({ topic: g.topic, label: g.label, decks: g.ids.map((id) => meta(id)) }));
}

/** Patients, grouped as the original menu groups them. */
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
