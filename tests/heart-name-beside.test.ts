// The heart's name steps beside the heart when its veins cross every spot on it (Mohammad's pick 4 Dec, "Step beside the heart"): on every slide of every talk, on the iPhone 18 Pro and Pro Max
// and on a Mac, the heart's name stands off every vessel line wherever clear ground beside the heart exists. Where every spot beside it is taken (another organ, a name, the card, the view's edge) it
// stays on the heart as before: those figures are counted, and the count only goes down (11 on 4 Dec, all on the Pro: treatment 2-3, variceal-bleed 2-3, 5-6, 12-15 and varices 3, where the
// esophagus, the varices and the azygos crowd it).
// And nothing of another organ stands between the name and the heart (capture 94f3447 item 10: RIGHT ATRIUM stood past the esophagus, which runs down beside the heart, on 212 iPhone figures,
// and read as the esophagus's name): solver.ts bridgeTo.
// 5 Dec: 18 (the 22e12b4a6 phone torso frame, capture review S4, draws the figure larger and the heart at the top edge of it: carvedilol 6-10 and pregnancy 2 and 7 on the Pro Max join the Pro's 11, each
// with every spot beside the heart taken or off the view).
// 5 Dec: 0 (his pick on the phone organ-name pictures: an organ's name nobody asked for never stands on a vessel line; where no spot on or beside the heart is clear it hides).
const ON_LINE_MAX = budgets(import.meta.url).ON_LINE_MAX;
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { loadDecks, slideFigure, TARGET_SCREENS } from './helpers-slide-labels.ts';
import { onLine, bridgeTo } from '../src/scene/labels/solver.ts';
import { x3, y3 } from '../src/scene/frame2d.ts';
import { silhouettes, onOtherOrgan } from '../src/scene/labels/organ-screen.ts';
import { budgets } from './budgets.ts';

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
  assert.ok(seen > 500, `${seen}`);   // (589 since 5 Dec: the phone torso frame leaves the heart out of 11 figures that showed it)
  assert.ok(beside > 40, `${beside}`);   // (48 since 5 Dec: fewer figures show the heart beside a clear spot, the torso frame having cropped the rest)
  assert.deepEqual(between, [], `the heart's name stands past another organ: ${between.join('; ')}`);
  assert.ok(on.length <= ON_LINE_MAX, `${on.length} figures with the heart's name on a line (budget ${ON_LINE_MAX}): ${on.join('; ')}`);
});

// Root-cause audit, 5 Dec 2026: the heart's rule is every organ's. Where an organ's vessels cross every spot of its name on it, the name steps just off the organ onto clear ground before it
// gives way (organ-screen.ts organBox gives every organ on screen its box; the solver's beside spots keep off every line and every other organ, as they did for the heart). Across every slide
// on the iPhones and the Mac, the names of an organ that another organ crowds ("another organ between", read from the silhouettes' boxes) fell from 301 figures to 162 with it.
import { organBox } from '../src/scene/labels/organ-screen.ts';
import { NAME_ORGAN } from '../src/scene/labels/organ2d/organ-names.copied.js';
test('every organ on the screen, not the heart alone, has a box its name may step beside', async () => {
  const [id, stops] = [...(await loadDecks())][0]!;
  const v = new Vector3(), seen = new Set<string>();
  for (let i = 0; i < stops.length && seen.size < 4; i++) {
    const f = slideFigure(id, stops, i, 'mac'); if (!f) continue;
    const sil = silhouettes((x, y, z) => { const p = f.project(v.set(x3(x), y3(y), z)); return [p.x, p.y]; });
    for (const name of Object.keys(NAME_ORGAN)) if (sil.bounds.get((NAME_ORGAN as Record<string, string>)[name]!)?.length && organBox(name, sil)) seen.add(name);
  }
  assert.ok(seen.size >= 4 && [...seen].some((n) => n !== 'Right atrium'), `organs with a beside box: ${[...seen].join(', ')}`);
});
