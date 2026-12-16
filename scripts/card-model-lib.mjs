// Node helpers for the words card model's checks: a slide's readings from the baked chart file (public/baked), as the page reads them.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { copiedOf } from '../src/decks/hp/copied-of.ts';
import { wordsInOf as base, lapseSeen } from '../src/ui/cards/words-model.ts';

const BAKED = fileURLToPath(new URL('../public/baked/', import.meta.url));
const files = new Map();
function statesOf(deckId) {
  if (!files.has(deckId)) {
    const name = readdirSync(BAKED).find((f) => f.startsWith('charts-') && f.endsWith(`-${deckId}.json`));
    files.set(deckId, name ? JSON.parse(readFileSync(BAKED + name, 'utf8')).states : null);
  }
  return files.get(deckId);
}
/** read(key, at) for a slide: its own state's reading, or the reading at another slide of the deck. */
export async function readingsFor(deck, slide) {
  const st = statesOf(deck.id), ids = (copiedOf(deck.id)?.slides ?? deck.slides).map((s) => s.id);
  const fpAt = (id) => { const i = ids.indexOf(id); return i >= 0 ? st?.[i]?.fp ?? null : null; };
  return (key, at) => { const fp = fpAt(at ?? slide.id); const v = fp?.[key]; return typeof v === 'number' ? v : null; };
}

/** The slide's words as the model takes them, with its readings and a time-lapse's seen values from the baked states. */
export async function wordsInOf(deck, slide) {
  const st = statesOf(deck.id), copied = copiedOf(deck.id)?.slides ?? deck.slides, i = copied.findIndex((s) => s.id === slide.id);
  const seen = i >= 0 ? lapseSeen(slide, st?.[i], i > 0 ? st?.[i - 1] : undefined, copied[i]?.tool?.lines) : undefined;
  return base(deck, slide, await readingsFor(deck, slide), seen);
}
