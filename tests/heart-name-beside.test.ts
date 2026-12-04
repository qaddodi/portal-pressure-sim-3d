// The heart's name steps beside the heart when its veins cross every spot on it (Mohammad's pick 4 Dec, "Step beside the heart"): on every slide of every talk, on the iPhone 18 Pro and Pro Max
// and on a Mac, the heart's name stands off every vessel line wherever clear ground beside the heart exists. Where every spot beside it is taken (another organ, a name, the card, the view's edge) it
// stays on the heart as before: those figures are counted, and the count only goes down (11 on 4 Dec, all on the Pro: treatment 2-3, variceal-bleed 2-3, 5-6, 12-15 and varices 3, where the
// esophagus, the varices and the azygos crowd it).
// And nothing of another organ stands between the name and the heart (capture 94f3447 item 10: RIGHT ATRIUM stood past the esophagus, which runs down beside the heart, on 212 iPhone figures,
// and read as the esophagus's name): solver.ts bridgeTo.
const ON_LINE_MAX = 11;
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { loadDecks, slideFigure, TARGET_SCREENS } from './helpers-slide-labels.ts';
import { onLine, bridgeTo } from '../src/scene/labels/solver.ts';
import { x3, y3 } from '../src/scene/frame2d.ts';
import { silhouettes, onOtherOrgan } from '../src/scene/labels/organ-screen.ts';

test('the heart\'s name steps off the vessel lines beside the heart, with no other organ between, on every slide, iPhone and Mac', async () => {
  const on: string[] = [], between: string[] = []; let seen = 0, beside = 0;
  const v = new Vector3();
  for (const [id, stops] of await loadDecks()) {
    for (let i = 0; i < stops.length; i++) {
      if (stops[i]!.kind !== 'slide') continue;
      for (const sc of TARGET_SCREENS) {
        const f = slideFigure(id, stops, i, sc);
        if (!f) continue;
        f.settle();
        const d = f.ctl.out.find((x) => x.id === 'organ:heart' && !x.ghost && x.alpha > 0.5);
        if (!d) continue;
        seen++;
        const b = { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h };
        const n = f.lines.filter((l) => onLine(l, b, 0)).length;
        if (n) on.push(`${id}#${i} ${sc}: ${n} lines`);
        const sil = silhouettes((x, y, z) => { const p = f.project(v.set(x3(x), y3(y), z)); return [p.x, p.y]; });
        const hb = sil.bounds.get('heart')?.[0];
        if (!hb || (b.x0 < hb.x1 && b.x1 > hb.x0 && b.y0 < hb.y1 && b.y1 > hb.y0)) continue;
        beside++;
        if (onOtherOrgan('Right atrium', sil, bridgeTo(b, hb))) between.push(`${id}#${i} ${sc}`);
      }
    }
  }
  console.log(`heart's name seen on ${seen} slide figures (${beside} beside the heart); on a line: ${on.length}; another organ between: ${between.length}`);
  assert.ok(seen > 600, `${seen}`);
  assert.ok(beside > 100, `${beside}`);
  assert.deepEqual(between, [], `the heart's name stands past another organ: ${between.join('; ')}`);
  assert.ok(on.length <= ON_LINE_MAX, `${on.length} figures with the heart's name on a line (budget ${ON_LINE_MAX}): ${on.join('; ')}`);
});
