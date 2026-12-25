// The server gate split over several runners: every shard works out the same plan from the same commit and takes its own share. Pure functions (tests/ci-gate.test.ts).
import { createHash } from 'node:crypto';

/** Wall seconds assumed on shard 1 for what only it runs: the typecheck, the lint and the speed guard. */
export const FIRST_SHARD_SECONDS = 300;
/** Test files a runner runs beside each other. A fixed number, so shards on unlike machines still split the list alike. */
const LANES = 4;

/** Test files every server run has, whatever changed: the printed notes' charts and their names are reached only from far off, so a change to their words or layout never picked them. */
export const alwaysOnServer = (t) => /^notes-(chart|names)/.test(t);

/** The long printed notes layout (every talk, minutes on its own): a server run has it when the change touches the words or the page maker. */
export const serverFor = (t, changed) => t === 'notes-journal-letter.test.ts' && changed.some((f) => /^(src\/decks\/|src\/ui\/deck\/|tests\/notes-|tests\/fixtures\/notes-golden\/)/.test(f));

/** A file that takes longer than this on a runner holds the whole run up by itself, so a server run has it only when the change touches it. */
export const GIANT_SECONDS = 420;

/** What a test reaches when it waits for the baked charts. A runner holds the chain results too: run live they time out, and the Bake workflow starts the gate again. */
export const chartRoots = (shard) => ['tests/baked-decks.ts', ...(shard ? ['tests/chain-results.ts'] : [])];

/** `2/4` -> { index: 2, count: 4 }, shards counted from 1; null for anything else. */
export function parseShard(text) {
  const m = /^(\d+)\/(\d+)$/.exec(text ?? '');
  const index = Number(m?.[1]), count = Number(m?.[2]);
  return index >= 1 && index <= count ? { index, count } : null;
}

/** A stamp of the whole planned list, so the merge can tell that the shards planned the same run. */
export const planId = (files) => createHash('sha1').update([...files].sort().join('\n')).digest('hex').slice(0, 12);

/** The files shard `index` runs of the whole planned list: the longest first, each to the shard with the least to do.
 *  A serial-lane file runs alone, so it costs its whole time; any other costs one lane's share. */
export function shardFiles(files, { index, count }, { seconds, lane = new Set() }) {
  const cost = (f) => (lane.has(f) ? seconds(f) : seconds(f) / LANES);
  const load = Array.from({ length: count }, (_, i) => /** @type {number} */ (i === 0 ? FIRST_SHARD_SECONDS : 0));
  const mine = [];
  for (const f of [...files].sort((a, b) => cost(b) - cost(a) || (a < b ? -1 : 1))) {
    const k = load.indexOf(Math.min(...load));
    load[k] += cost(f);
    if (k === index - 1) mine.push(f);
  }
  return mine;
}
