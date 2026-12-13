// A test that reads the decks' baked chart data (public/baked/charts-*.json: the readings behind a table's cells, a chart's first frame) makes sure it is there first, the way `npm test` does
// (scripts/ensure-baked.mjs, pretest). Without it a test run on its own in a fresh container (the pre-push, `node --test tests/x.test.ts`) read no readings at all and failed as "0 compared cells"
// or passed vacuously. scripts/bake-charts.mjs leaves a deck whose file is current alone, so this costs nothing once baked (about 3 minutes cold, on every core).
// tests/baked-decks.test.ts holds every test that reads baked data to calling it.
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withBakeLock } from './bake-lock.ts';

const script = new URL('../scripts/bake-charts.mjs', import.meta.url).pathname;
/** The lock of this tree's bake (one directory a tree: node --test starts the files that call this side by side). */
const lockDir = join(tmpdir(), `pps-bake-${Buffer.from(script).toString('hex').slice(-24)}.lock`);
const current = (): boolean => spawnSync(process.execPath, [script, '--check'], { stdio: 'ignore' }).status === 0;

/** Bakes the decks whose chart data is missing or for other numbers; returns at once when all are current. Call it at the top of a test file, before the decks' rows are read. */
export function ensureChartsBaked(): void {
  if (current()) return;
  // the pre-push gate (scripts/pre-push.mjs) sets this: it bakes first, within a budget, and names the tests it leaves out; a test that started its own cold bake (8 minutes) beside 36 others is what made the gate look hung
  if (process.env.PPS_BAKE_NO_AUTO) throw new Error('the decks\' chart data is stale and this run does not bake it: `npm run pre-push -- --bake`, or `node scripts/bake-charts.mjs`');
  withBakeLock(lockDir, current, () => {
    const r = spawnSync(process.execPath, [script], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('the decks\' chart data could not be baked (node scripts/bake-charts.mjs), so a test that reads it has nothing to read');
  });
  if (!current()) throw new Error('the decks\' chart data is still stale after the bake that held the lock (node scripts/bake-charts.mjs)');
}
