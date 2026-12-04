// The heart's name steps beside the heart when its veins cross every spot on it (Mohammad's pick 4 Dec, "Step beside the heart"): on every slide of every talk, on a phone and on a Mac,
// the heart's name stands off every vessel line wherever clear ground beside the heart exists. Where every spot beside it is taken (another organ, a name, the card, the view's edge) it stays on
// the heart as before: those figures are counted, and the count only goes down (5 on 4 Dec: variceal-bleed 12 to 15 and varices 3, phone, where the esophagus, the varices and the azygos crowd it).
const ON_LINE_MAX = 5;
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDecks, slideFigure, SCREENS, type ScreenName } from './helpers-slide-labels.ts';
import { onLine } from '../src/scene/labels/solver.ts';

test('the heart\'s name steps off the vessel lines beside the heart on every slide, phone and Mac', async () => {
  const on: string[] = []; let seen = 0;
  for (const [id, stops] of await loadDecks()) {
    for (let i = 0; i < stops.length; i++) {
      if (stops[i]!.kind !== 'slide') continue;
      for (const sc of Object.keys(SCREENS) as ScreenName[]) {
        const f = slideFigure(id, stops, i, sc);
        if (!f) continue;
        f.settle();
        const d = f.ctl.out.find((x) => x.id === 'organ:heart' && !x.ghost && x.alpha > 0.5);
        if (!d) continue;
        seen++;
        const b = { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h };
        const n = f.lines.filter((l) => onLine(l, b, 0)).length;
        if (n) on.push(`${id}#${i} ${sc}: ${n} lines`);
      }
    }
  }
  console.log(`heart's name seen on ${seen} slide figures; on a line: ${on.length}`);
  assert.ok(seen > 200, `${seen}`);
  assert.ok(on.length <= ON_LINE_MAX, `${on.length} figures with the heart's name on a line (budget ${ON_LINE_MAX}): ${on.join('; ')}`);
});
