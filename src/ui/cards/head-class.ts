// The classes of a data card's header row (TilesHead): which parts of it stand. One function, so a test holds every instrument to it.
//   off     the whole row leaves the flow (a card with no readings to show and no title to keep)
//   dt-off  the title leaves the flow and the readings stay (the Doppler's: its monitor takes the height; the Gut to Heart's: "Not measurable" is wider than any number,
//           so with the title the row wrapped for Budd-Chiari alone and the card grew 19 px on the press, Sites 10, capture 127c8584. The title's drop is his own ruling, 24 Nov.)
export function headClass(kind: string | undefined, readings: number): string {
  if (kind === 'profile') return readings ? 'pz-dh dt-off' : 'pz-dh off';
  if (kind === 'doppler') return readings ? 'pz-dh dt-off' : 'pz-dh off dt-off';
  return 'pz-dh';
}
