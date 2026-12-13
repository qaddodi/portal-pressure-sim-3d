// The names keep off a caliper's ruler (13 Dec 2026, the printed notes' figure of NCPH 1: "Spleen" and "Stomach" stood on the spleen's 17.1 cm ruler). Root cause: the figure cards handed the
// names (solver `leads`, callout-claims.ts) their cards' leaders but not the lines the calipers and brackets draw themselves, so a name could stand across a ruler. Judged on every slide that
// stands a caliper on the body figure, at each of the owner's screens, with the spleen's real poles (organ-axis.ts, as tests/caliper-on-poles.test.ts places them).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Vector3 } from 'three';
import { ORGAN_MESHES, setOrganData, organsReady } from '../src/scene/organs/meshes.ts';
import { poleEnds, scaleAbout, placedPoint } from '../src/scene/organs/organ-axis.ts';
import { planeMap, mapX, mapY } from '../src/scene/organs/placed-map.ts';
import { SPLEEN_CENTER } from '../src/scene/disease/copied/anatomy-b4.ts';
import { x3, y3 } from '../src/scene/frame2d.ts';
import { crosses } from '../src/scene/labels/geometry.ts';
import { loadDecks } from './helpers-slide-labels.ts';
import { copiedSlideOf } from '../src/scene/labels/deck-link.ts';
import { cardsFigure, DEVICES } from './helpers-figure-cards.ts';

const b = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
await organsReady;
const poles = poleEnds(ORGAN_MESHES['spleen']!());
const m = planeMap('spleen'), pivot = new Vector3(mapX(m, x3(SPLEEN_CENTER[0])), mapY(m, y3(SPLEEN_CENTER[1])), 0);
// (a big spleen, as the slides that measure it have: the ruler is long and crosses the organs beside it)
const grp = new Group(); scaleAbout(grp, pivot, 1.4);
const organEnds = (id: string, a: Vector3, c: Vector3): boolean => {
  if (id !== 'spleen') return false;
  placedPoint(grp, poles[0], a); placedPoint(grp, poles[1], c);
  return true;
};
const decks = await loadDecks();

test('no name stands across a caliper\'s ruler, and the ruler is one of the lines the names are given to keep off', () => {
  const bad: string[] = [];
  let rulers = 0, names = 0;
  for (const [deck, stops] of decks) {
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i]!;
      if (s.kind !== 'slide' || !((copiedSlideOf(deck, s.slide) as { calipers?: string[] } | null)?.calipers ?? []).includes('spleen')) continue;
      for (const vp of DEVICES) {
        const f = cardsFigure(deck, stops, i, vp, undefined, { calipers: true, organEnds });
        if (!f) continue;
        const a = new Vector3(), c = new Vector3();
        if (!organEnds('spleen', a, c)) continue;
        const at = (what: string) => `${deck} ${i} (${s.slide.id}) ${vp.name}: ${what}`;
        // the ruler as the cards draw it, the two poles on the screen: the cards' leads must hold it
        const ruler = f.fc.leads.find((l) => Math.hypot(l[2] - l[0], l[3] - l[1]) > 40);
        if (!ruler) { bad.push(at('the spleen\'s ruler is not among the lines the names keep off')); continue; }
        rulers++;
        for (const d of f.ctl.out) {
          if (d.ghost || d.alpha < 0.5) continue;
          names++;
          const box = { x0: d.x + 1, y0: d.y + 1, x1: d.x + d.w - 1, y1: d.y + d.h - 1 };
          if (crosses(ruler[0], ruler[1], ruler[2], ruler[3], box)) bad.push(at(`the ruler runs through the name ${d.id}`));
        }
      }
    }
  }
  assert.ok(rulers > 0, 'some slide stands a spleen ruler');
  assert.deepEqual(bad, [], `${rulers} rulers, ${names} names judged`);
});
