// The graft's readings just before the last inflow change (a splenic procedure or the shunt), so the Graft tab can say what each one was. Any other change of the
// patient, an undo or a new patient lets it go.
import { onParamsChange, type Params } from '../action/params.ts';
import { latest } from '../../engine/store.ts';
import { readingsOf, type Readings } from '../tests/graft/model.ts';
import { isGraft } from './transplant.ts';

let was: Readings | null = null;
export const wasNow = (): Readings | null => was;

/** Whether a change is one to the graft's inflow and nothing else. */
export function inflowOnly(a: Params, b: Params): boolean {
  const strip = (p: Params) => JSON.stringify({ ...p, splenicRx: 0, dips: 0, thrombus: { ...p.thrombus, A_SPL: 0 } });
  return isGraft(a) && isGraft(b) && strip(a) === strip(b);
}
let on = false;
export function watchInflow(): void {
  if (on) return;
  on = true;
  onParamsChange(({ prev, next }) => { was = prev && next && inflowOnly(prev, next) ? readingsOf(latest.frame?.metrics, prev) : null; }); // (lives for the page)
}
