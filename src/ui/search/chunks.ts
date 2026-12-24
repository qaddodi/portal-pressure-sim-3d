// Search's two big lists, each a chunk of its own, read once when Search opens or a phone asks: every slide's title, and every slide's words (scripts/search-index.mjs).
import type { SlideIndex } from './rank.ts';

/** [talk, slide, kicker, title] */
export type SlideRow = readonly [string, string, string, string];
let slides: readonly SlideRow[] | null = null, index: SlideIndex | null = null;
export const slidesNow = (): readonly SlideRow[] | null => slides;
export const indexNow = (): SlideIndex | null => index;
export const loadSlides = (): Promise<readonly SlideRow[]> => import('./slides.generated.ts').then((m) => (slides = m.SLIDES));
/** Until it is in, slides are found by their titles. */
export const loadIndex = (): Promise<SlideIndex> => import('virtual:search-index').then((m) => (index = m.default));
