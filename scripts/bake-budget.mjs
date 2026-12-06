// How long a branch build may spend baking the decks' chart numbers (scripts/bake-charts.mjs --budget, passed by scripts/build.mjs). The deploy job has 10 minutes in all
// (.github/workflows/pages.yml timeout-minutes); an engine re-pin re-bakes every deck, about 7 minutes on 4 threads here and 8.5 on the deploy's runner, and on 6 Dec (99ee7a1b) the deploy ran
// out of time. The bake hands out no deck after this many seconds; the decks it started finish (the longest go first, so the last ones are short), the rest are named in
// public/baked/LEFT and in build-info.txt (`charts_left`), and the next build bakes them from the cache (scripts/preview-live.mjs starts it). main bakes everything: the shipped site never
// leaves a deck to be worked out live. tests/bake-budget.test.ts holds the budget and its tail well inside the job's time.
export const BAKE_BUDGET_S = 180;
/** The longest one deck took to bake on 6 Dec (varices, 133 s on this machine; about 1.25 times that on the deploy's runner): the tail a deck started just before the budget adds. */
export const LONGEST_DECK_S = 166;
