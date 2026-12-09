// The copied 2D deck a played deck came from, by id. Its own file so a card or a label that only READS it does not pull the whole deck builder (hp/deck.ts, 49 files) into the boot entry
// (tests/boot-entry.test.ts); toDeck, in hp/deck.ts, is the one that fills it.
import type { CopiedDeck } from './types.ts';

const COPIED = new Map<string, CopiedDeck>();
/** The copied deck a played deck came from (its slides' model steps are what the states are computed from). */
export const copiedOf = (id: string): CopiedDeck | undefined => COPIED.get(id);
export const setCopied = (c: CopiedDeck): void => { COPIED.set(c.id, c); };
