// The copied deck a played deck came from, by id. Its own file so a card or a label that only READS it does not pull the whole deck builder (hp/deck.ts, 49 files) into the boot entry
// (tests/boot-entry.test.ts); toDeck, in hp/deck.ts, is the one that fills it.
import type { CopiedDeck, CopiedSlide } from './types.ts';
import type { Slide } from '../schema.ts';

const COPIED = new Map<string, CopiedDeck>();
/** The copied deck a played deck came from (its slides' model steps are what the states are computed from). */
export const copiedOf = (id: string): CopiedDeck | undefined => COPIED.get(id);
export const setCopied = (c: CopiedDeck): void => { COPIED.set(c.id, c); };
/** The copied slide a played slide came from (a copied talk keeps its words in `copiedOf`). */
export const copiedSlideOf = (deckId: string | undefined, slide: Slide): CopiedSlide | undefined => (deckId ? copiedOf(deckId)?.slides.find((x) => x.id === slide.id) : undefined);

// The deck as the build baked it (decks/overlay.ts withOverlay: the cuts every screen shares, SPLIT_PAGES). A screen that cuts a slide once more (a short phone: short-phone.ts) plays another
// deck, and reads the baked file of this one: its states (hp/baked-states.ts) and its charts (ui/charts/baked/store.ts trustBaked), a part this deck does not have reading the slide it was cut from.
// One file for every screen, so no screen's cut needs a file of its own (review 16 Dec, lane 23: the splits are decided per screen).
const BAKED_CUT = new Map<string, CopiedDeck>();
/** The deck at the cuts the build baked (undefined: not loaded, or the same deck the screen plays). */
export const bakedCutOf = (id: string): CopiedDeck | undefined => BAKED_CUT.get(id);
export const setBakedCut = (c: CopiedDeck): void => { BAKED_CUT.set(c.id, c); };
