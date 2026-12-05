// UI review 4 Dec, B-06: at the last resort (relax 2) a name the slide asks for may stand on a leader that crosses vessels, and the solver never said so: a sweep could not count it. It is reported
// now (Solved.crossed, LabelController.crossed), and this counts it over every slide of every talk on the phone and the Mac. HUMANIZED-DESIGN section 6: leaders never cross. A ratchet: only down.
const CROSSED_MAX = budgets(import.meta.url).CROSSED_MAX;
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDecks, slideFigure, SCREENS, type ScreenName } from './helpers-slide-labels.ts';
import { budgets } from './budgets.ts';

test(`a name's leader crosses a vessel on no more than ${CROSSED_MAX} slide figures (the last resort, counted)`, async () => {
  const hit: string[] = []; let seen = 0;
  for (const [id, stops] of await loadDecks()) {
    for (let i = 0; i < stops.length; i++) {
      if (stops[i]!.kind !== 'slide') continue;
      for (const sc of Object.keys(SCREENS) as ScreenName[]) {
        const f = slideFigure(id, stops, i, sc);
        if (!f) continue;
        f.settle(); seen++;
        if (f.ctl.crossed.length) hit.push(`${id}#${i} ${sc}: ${f.ctl.crossed.join('+')}`);
      }
    }
  }
  console.log(`CROSSED ${hit.length} of ${seen}: ${hit.join('; ')}`);
  assert.ok(seen > 500, `${seen} slide figures`);
  assert.ok(hit.length <= CROSSED_MAX, `${hit.length} (budget ${CROSSED_MAX}): ${hit.join('; ')}`);
});
