// The classes of a data card's header row (TilesHead): which parts of it stand. One function, so a test holds every instrument to it.
//   off     the whole row leaves the flow (a card with no readings to show and no title to keep)
//   dt-off  the title leaves the flow and the readings stay (the Doppler's: its monitor takes the height; the Gut to Heart's: "Not measurable" is wider than any number,
//           so with the title the row wrapped for Budd-Chiari alone and the card grew 19 px on the press, Sites 10, capture 127c8584. The title's drop is his own ruling, 24 Nov.)
//   The two-line chart over time (flowtime) and the beat-by-beat record (trace:beats) name what they show in their own legend and big reading, so their title leaves too (Mohammad, 4 Dec 2026:
//           "I thought we agreed no redundant headers and wasted space"; "ALL CARDS get this"); with no readings left the row leaves whole and the card is that much shorter.
const OWN_NAME = new Set(['doppler', 'flowtime', 'trace:beats']);
export function headClass(kind: string | undefined, readings: number): string {
  if (kind === 'profile') return readings ? 'pz-dh dt-off' : 'pz-dh off';
  if (kind && OWN_NAME.has(kind)) return readings ? 'pz-dh dt-off' : 'pz-dh off dt-off';
  return 'pz-dh';
}

/** The kind headClass reads: the tool's kind, the beat-by-beat record told apart from the talk-long trace. */
export const headKind = (tool: { kind?: string; range?: string } | undefined): string | undefined => (tool?.kind === 'trace' && tool.range === 'beats' ? 'trace:beats' : tool?.kind);
