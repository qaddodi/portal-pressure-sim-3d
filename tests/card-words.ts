// The words a slide's card carries, counted in characters: the proxy node has for "does this card fit its room" (tests/no-card-pages.test.ts). Node cannot measure a card (the box is the browser's), so what the
// rule "no card pages" is held by in a test is a CEILING: no slide's card carries more running words than the longest card a headless walk of the app (scripts/paging-probe.mjs, iPhone, iPad and Mac, every slide of every talk)
// found fitting. A slide over it is cut into slides (decks/overlay.ts SPLIT_PAGES) after running the probe; the ceiling only ever comes down (scripts/frozen.mjs).
export interface Words { line?: string | null; caseQ?: string | null; vignette?: string | null; caveat?: string | null; cite?: string | null }
/** The characters of the running words a slide's teaching card holds: the line, the case and its question, the caveat and the citation. */
export const cardChars = (s: Words): number => [s.line, s.caseQ, s.vignette, s.caveat, s.cite].filter((x): x is string => typeof x === 'string' && x.length > 0).join(' ').length;
/** The slides over the ceiling, longest first, as sentences. */
export const overCeiling = (rows: readonly { where: string; chars: number }[], ceiling: number): string[] => rows.filter((r) => r.chars > ceiling).sort((a, b) => b.chars - a.chars).map((r) => `${r.where}: ${r.chars} characters, over ${ceiling}`);
