// The talks and their authored slides with the stop each opens at, as JSON on stdout, for scripts/capture-notes-figures.mjs.
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { blocksOf } from '../src/ui/deck/handout.ts';

const CORE = ['circulation', 'hvpg', 'stiffness', 'varices', 'carvedilol', 'variceal-bleed', 'next-bleed', 'tips-candidacy', 'tips-complete', 'ascites', 'encephalopathy', 'recompensation'];
// (the core twelve first, in the owner's order, then the rest)
const ids = [...new Set([...CORE, ...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const out = [];
for (const id of ids) {
  const d = (await loadBuiltin(id))!;
  out.push({ id, slides: blocksOf(d).map((b) => ({ id: b.parts[0]!.id, stop: b.at + 1 })) });
}
process.stdout.write(JSON.stringify(out));
