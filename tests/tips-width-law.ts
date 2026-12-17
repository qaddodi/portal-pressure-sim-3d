// The law the two sweep files (tips-width-monotone.test.ts, tips-width-monotone-slow.test.ts) hold the engine to, written once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rises, sweepTips, windows } from './tips-width-sweep.ts';

const RISE_TOLERANCE = 0.001;   // mmHg: far above the settled state's 1e-9, far below anything a card shows (0.1)
/** from, to, step (mm). Budd-Chiari opens in 13 s and takes 130 ms a state, so it is swept coarser. */
const PLAN: Record<string, [number, number, number]> = { 'budd-chiari': [4, 12, 1] };
/** The two stated exceptions (the engine's test/tips-width-monotone.mjs holds the same): the largest rise one step may show, in mmHg. Neither is the buffer's last part, which the engine now eases.
 *  pvt-acute (portal vein clotted): the whole upstream side rises 0.5 to 0.6 mmHg as the stent widens and the gradient follows (+0.007 at most a step).
 *  budd-chiari (hepatic veins shut): the artery's ordinary gain sets the sinusoid pressure (+0.105 at most a 1 mm step). Both wait for a ruling of their own. */
const STEP_TOLERANCE: Record<string, number> = { 'pvt-acute': 0.01, 'budd-chiari': 0.15 };
const DEFAULT_PLAN: [number, number, number] = [3, 12, 0.1];

/** One test per preset: the portal gradient never rises as the stent widens. The failure text names each window, its rise and the widest single step. */
export function gradientNeverRisesWithWidth(ids: string[]): void {
  for (const id of ids) {
    test(`${id}: the portal gradient does not rise as the TIPS widens`, () => {
      const [from, to, step] = PLAN[id] ?? DEFAULT_PLAN;
      const rows = sweepTips(id, from, to, step);
      const ws = windows(rises(rows, STEP_TOLERANCE[id] ?? RISE_TOLERANCE), step);
      const text = ws.map((w) => `${w.from} to ${w.to} mm: +${w.rise.toFixed(3)} mmHg (widest single ${step} mm step +${w.worstStep.toFixed(3)})`).join('; ');
      assert.equal(ws.length, 0, `${id}: the gradient rises with the stent over ${ws.length} window(s): ${text}`);
    });
  }
}
