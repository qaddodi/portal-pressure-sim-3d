import type { Slide } from './schema.ts';

/** The words a deck's caveat uses to say that its state was pushed past the real one (an eight-unit transfusion). */
const EXAGGERATED = 'deliberately exaggerated';

/** A slide the deck itself calls a deliberate exaggeration. The printed notes show no reading, chart or figure from its state: a textbook gives no number that was made too big, and says the
 *  point in words. Judged on the deck's own slide, before the notes' word passes (which drop the caveat). */
export const isExaggerated = (s: Pick<Slide, 'caveat'>): boolean => !!s.caveat?.includes(EXAGGERATED);
