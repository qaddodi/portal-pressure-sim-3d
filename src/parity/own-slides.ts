// The slides the 3D app holds that the 2D deck does not: put in by a review of the owner's (scripts/source-edits.mjs, VARICES_REVIEW, 24 Nov 2026).
// The 2D inventory has no row for them, so, like the figure's pictures (b4-rows.ts), they keep rows of their own: the batch that carries the deck
// claims them (b13b.ts, b13c.ts) and the score reads the rows beside the inventory's. tests/decks-rw-copy.test.ts holds this list to the patches,
// so a new one is named here or that test fails.
import type { Row } from './claim.ts';

export const OWN_3D_SLIDES: readonly string[] = [
  'varices/gastric', 'varices/redwale', 'varices/primary', 'varices/secondary',
  // (the trichrome teaching slides: Mohammad, 30 Nov 2026, "integrate the trichrome in some slides ... with some teaching points")
  // (PARTO and CARTO, the gastrorenal shunt's other two closures: Mohammad, 2 Dec 2026, "Yes should get everything")
  'gastric-varices/parto', 'gastric-varices/carto',
  // (the gradients talk's opening slide and its stepped PPG measurement, moved into the HVPG talk when that talk was folded in: Mohammad, 2 Dec 2026, merge 10; src/decks/retired.ts)
  'hvpg/where', 'hvpg/how-ppg',
  'lobule/stain', 'lobule/schisto-stain', 'lobule/cirr-stain', 'lobule/sos-stain', 'ncph/psvd-stain',
];
/** The batch that carries a deck's slides: A to G is B13a, H to P B13b, R to W B13c. */
const batchOf = (id: string): string => (/^[a-g]/i.test(id) ? 'B13a' : /^[h-p]/i.test(id) ? 'B13b' : 'B13c');
export const OWN_SLIDE_ROWS: readonly Row[] = OWN_3D_SLIDES.map((id) => (
  { id: `slide:${id}`, area: 'slide', batch: batchOf(id), label: `${id.split('/')[1]} (a slide the 3D talk adds)` }
));
