// Prints, as JSON, every field of a learner's slide that more than one part of it would print on a screen of <w> x <h>: a screen's cuts are decided once a process, so each screen is its own.
// `node tests/learner-cuts.ts 1280 1000` (tests/notes-learner.test.ts)
const [innerWidth, innerHeight] = process.argv.slice(2).map(Number);
Object.assign(globalThis, { window: { innerWidth, innerHeight, matchMedia: () => ({ matches: false, addEventListener() {} }) } });
const { LEARNER } = await import('../src/decks/say/learner.ts');
const { loadBuiltin, deckOrder } = await import('../src/decks/registry.ts');
const { blocksOf } = await import('../src/ui/deck/notes-model.ts');
const { textbookDeck } = await import('../src/decks/say/textbook.ts');
const FIELDS = ['line', 'notes', 'caveat', 'vignette', 'caseQ', 'question', 'ask'] as const;
const twice: string[] = [];
let cut = 0;
for (const id of deckOrder()) {
  for (const { parts } of blocksOf(textbookDeck((await loadBuiltin(id))!))) {
    const words = LEARNER[`${id}/${parts[0]!.id}`];
    if (parts.length < 2 || !words) continue;
    cut++;
    const later = parts.slice(1).filter((p) => !(`${id}/${p.id}` in LEARNER));
    for (const f of FIELDS) if (words[f] && later.some((p) => p[f])) twice.push(`${id}/${parts[0]!.id}.${f}`);
  }
}
process.stdout.write(`\n${JSON.stringify({ cut, twice })}\n`);
process.exit(0);
export {};
