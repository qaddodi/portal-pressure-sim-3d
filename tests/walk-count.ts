// A test that walks every deck, slide or beat and asserts something about each must also assert HOW MANY it walked, or a renamed export, an empty list or a loader that returns nothing leaves it green having judged nothing
// (16 Dec review TEST-01 rule 2: 58 of 374 walking files had no count; tests/walks-have-count.test.ts keeps the ones still without in a list that only shrinks). A source-text heuristic: the file loads decks (loadBuiltin, coreBeats,
// ALL_TALKS, UI.decks, SOURCE_IDS, bakedById, loadSource, stopsOf, builtinDecks), loops over something, and holds no `assert.ok(<something> > N)`-style count.
const DECKS = /\b(loadBuiltin|coreBeats|ALL_TALKS|UI\.decks|SOURCE_IDS|bakedById|loadSource|MENU_IDS|stopsOf|builtinDecks|deckOrder)\b/;
const LOOP = /\bfor\s*\(|\.forEach\(|\.map\(|\.flatMap\(|\.every\(|\.some\(|\.filter\(/;
/** `assert.ok(n > 20 …)`, `assert.ok(x.length > 3 …)`, `> MIN`, `assert.equal(count, 43 …)`: a number or a named constant the count is held against. */
const COUNT = /assert\.(ok|equal|strictEqual|notEqual)\([^;\n]*?(\b\w[\w.\]\[()]*\s*(>|>=)\s*(\d+|[A-Z][A-Z_]{2,})\b|\.length\s*,\s*\d+|(looked|walked|seen|judged|count|slides|beats|lives)\s*,\s*\d+)|\.length\s*>\s*\d|>\s*\d+,\s*[`'"]/;
/** Whether the source walks decks and never says how many it walked. */
export const walksWithoutCount = (text: string): boolean => DECKS.test(text) && LOOP.test(text) && !COUNT.test(text);
