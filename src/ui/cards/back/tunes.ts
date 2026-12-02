// The settings a card's back holds (docs/approved/card-edit.md): the cards that have a back, the choice each keeps, and the choice it starts from. A slide card keeps its own for as long as the
// slide is up (talk/slide-tune.ts); nothing is kept between slides or visits. Pure: types and words, so node reads it with no React.
import type { DopTune } from '../../tests/doppler/DopplerPane.tsx';

/** The cards that have a back, and the words the back's settings are named by. */
export const BACKS = { doppler: 'Doppler ultrasound', fibroscan: 'FibroScan', endoscopy: 'Endoscopy', lumen: 'Vessel cross-section' } as const;
export type BackId = keyof typeof BACKS;

/** The settings a card's back keeps, one set per card. */
export interface Tunes {
  doppler?: DopTune; fibroscan?: { organ: 'liver' | 'spleen' }; endoscopy?: { view: 'scope' | 'wall' }; lumen?: { vessel: string };
}
export const DEFAULT_TUNE: Required<Tunes> = {
  doppler: { mode: 'spectrum', invert: false, sweep: 3 }, fibroscan: { organ: 'liver' }, endoscopy: { view: 'scope' }, lumen: { vessel: 'PV_TRUNK' },
};
