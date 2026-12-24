// Node helpers for the words card model's checks: a slide's readings from the baked chart file (public/baked), as the page reads them.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { copiedOf, bakedCutOf } from '../src/decks/hp/copied-of.ts';
import { wordsInOf as base, lapseSeen } from './text/words-model.ts';
import { readingOrLeak } from '../src/engine/wedge-leak.ts';

const BAKED = fileURLToPath(new URL('../public/baked/', import.meta.url));
const files = new Map();
export function statesOf(deckId) {
  if (!files.has(deckId)) {
    const name = readdirSync(BAKED).find((f) => f.startsWith('charts-') && f.endsWith(`-${deckId}.json`));
    files.set(deckId, name ? JSON.parse(readFileSync(BAKED + name, 'utf8')).states : null);
  }
  return files.get(deckId);
}
/** read(key, at) for a slide: its own state's reading, or the reading at another slide of the deck. */
// (the baked states are in the order of the cut the build baked, every screen's: hp/copied-of.ts bakedCutOf; a part that cut does not have reads its slide's first part)
const bakedIds = (deck) => (bakedCutOf(deck.id) ?? copiedOf(deck.id) ?? deck).slides.map((s) => s.id);
const bakedAt = (ids, id) => { const i = ids.indexOf(id); return i >= 0 ? i : ids.indexOf(id.replace(/-\d+$/, '')); };
export async function readingsFor(deck, slide) {
  const st = statesOf(deck.id), ids = bakedIds(deck);
  const fpAt = (id) => { const i = bakedAt(ids, id); return i >= 0 ? st?.[i]?.fp ?? null : null; };
  return (key, at) => { const fp = fpAt(at ?? slide.id); const v = readingOrLeak(key, fp); return typeof v === 'number' ? v : null; };
}

/** The slide's words as the model takes them, with its readings and a time-lapse's seen values from the baked states. */
export async function wordsInOf(deck, slide) {
  const st = statesOf(deck.id), copied = (bakedCutOf(deck.id) ?? copiedOf(deck.id) ?? deck).slides, i = bakedAt(copied.map((s) => s.id), slide.id);
  const seen = i >= 0 ? lapseSeen(slide, st?.[i], i > 0 ? st?.[i - 1] : undefined, copied[i]?.tool?.lines) : undefined;
  return base(deck, slide, await readingsFor(deck, slide), seen);
}
