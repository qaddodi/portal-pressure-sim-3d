// How long a branch build may spend baking the decks' chart numbers (scripts/bake-charts.mjs --budget, passed by scripts/build.mjs). The deploy job has 10 minutes in all
// (.github/workflows/pages.yml timeout-minutes); an engine re-pin re-bakes every deck, about 7 minutes on 4 threads here and 8.5 on the deploy's runner, and on 6 Dec (99ee7a1b) the deploy ran
// out of time. The bake hands out no deck after this many seconds; the decks it started finish (the longest go first, so the last ones are short), the rest are named in
// public/baked/LEFT and in build-info.txt (`charts_left`), and the next build bakes them from the cache (scripts/preview-live.mjs starts it). main bakes everything: the shipped site never
// leaves a deck to be worked out live. tests/bake-budget.test.ts holds the budget and its tail well inside the job's time.
export const BAKE_BUDGET_S = 180;
/** The longest one deck took to bake on 6 Dec (varices, 133 s on this machine; about 1.25 times that on the deploy's runner): the tail a deck started just before the budget adds. */
export const LONGEST_DECK_S = 166;

/** What the Pages deploy sets when the chart numbers, and the question patients, are the Bake workflow's (.github/workflows/bake.yml): the build bakes neither, it only clears the files of another engine
 *  and names what is missing. The reason (13 Dec): a deploy that baked them was cancelled by the next push, again and again, before its first deck was whole (a deck takes 40 to 230 s on the runner),
 *  so the preview stood on a build with 40 of 49 decks' chart numbers worked out live in the learner's page, 15 to 25 s a slide. */
export const BAKES_ELSEWHERE = 'PPS_BAKES_ELSEWHERE';
/** Whether the build leaves the chart numbers and the question patients to the Bake workflow: only a branch build that is told so (main ignores the setting: nothing ships from main with a deck left). */
export const bakesElsewhere = ({ onMain, env }) => !onMain && env?.[BAKES_ELSEWHERE] === '1';
/** The arguments the build gives the chart bake: all of it on main, the budget on a local branch build, nothing where the Bake workflow does it. */
export function chartArgsFor({ onMain, elsewhere }) {
  if (elsewhere) return ['--none'];
  return onMain ? [] : ['--budget', String(BAKE_BUDGET_S)];
}
/** The arguments the build gives the question-patient bake: its own, or only the clean-up where the Bake workflow does it. */
export const startsArgsFor = ({ elsewhere }) => (elsewhere ? ['--none'] : []);

/** How long one Bake workflow run hands out decks (.github/workflows/bake.yml `--budget`). That run is never cancelled by a push, so this is not a deadline against the next push but against its own job timeout:
 *  the budget, the longest deck started just before it (LONGEST_DECK_S) and the setup must fit well inside the job's time. What it leaves, it hands to the next run (the workflow starts one). */
export const BAKE_WORKFLOW_BUDGET_S = 1200;
