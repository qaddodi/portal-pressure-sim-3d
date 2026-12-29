// The talks under their headings, as the menu lists them. Pure data: a page without the app (deck/notes-list) reads it without loading any deck.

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
  { topic: 'treatment', label: 'Treatment', ids: ['treatment', 'gastric-varices', 'spleen', 'albumin', 'kidney', 'tips-doppler'] },
  { topic: 'special', label: 'Special patients', ids: ['cause-treated', 'tipping', 'masld', 'pregnancy'] },
  {
    topic: 'cases', label: 'Cases and trials',
    ids: ['where-resistance', 'choose-treatment', 'tips-candidacy', 'same-gradient', 'two-lesions', 'ten-years', 'landmark-trials', 'history', 'first-tap', 'bleed-72h'],
  },
];

/** The talks of `playable` under their headings: the core path first, then each heading's, each talk once. */
export function groupTalks(playable: readonly string[]): { topic: string; label: string; ids: string[] }[] {
  const placed = new Set<string>(CORE_TALKS);
  const groups = [{ topic: 'core', label: 'Core talks', ids: CORE_TALKS.filter((id) => playable.includes(id)) }];
  for (const s of SECTIONS) { const ids = s.ids.filter((id) => playable.includes(id) && !placed.has(id)); ids.forEach((id) => placed.add(id)); groups.push({ topic: s.topic, label: s.label, ids }); }
  groups[groups.length - 1]!.ids.push(...playable.filter((id) => !placed.has(id)));
  return groups.filter((g) => g.ids.length);
}
