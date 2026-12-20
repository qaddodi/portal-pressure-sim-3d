// Mohammad, 3 Dec: "slide 11 in SITES takes sooo long to load". Root cause: the summary plane (HVPG-PPG, seven patients) places every name with a search that walked EVERY place of the plot, in reading order,
// asking every box about each (placeOnce `away`), and a crowded plot places its names about 150 times a frame (each round, each order, each zone-word candidate): 1.85 million places a build, 340 ms on a laptop,
// seconds on a phone, twice or three times over for the room fit. The search now judges the places nearest first, skips those a box stands on without asking, and stops when none left can beat the best.
// These pin that it does the same (the drawn plane is byte for byte what the plain walk drew, for every plane at four sizes) and that it judges a small part of the plot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { planeFrame } from '../src/ui/charts/plane/frame.ts';
import { PLANES } from '../src/ui/charts/plane/model.ts';
// @ts-ignore copied plain JS
import { SEARCH, crosses } from '../src/ui/charts/plane/layout.generated.js';
import { ctxOf } from './charts-helpers.ts';

const names = ['Healthy', 'Portal vein thrombosis', 'Schistosomiasis', 'Cirrhosis', 'Sinusoidal obstruction syndrome', 'Budd–Chiari syndrome', 'Right heart failure'];
const xy = [[3, 6], [3, 18], [4, 22], [18, 24], [16, 19], [null, 28], [4, 9]];
const pts = names.map((n, i) => ({ f: { hvpg: xy[i]![0], ppg: xy[i]![1] } as never, name: n }));
const SIZES = [['desktop', 380], ['phone-portrait', 358], ['tablet-portrait', 540], ['desktop', 700]] as const;

test('the summary plane is drawn as the plain walk drew it, for every plane at every size', () => {
  const out: string[] = [];
  for (const [dev, w] of SIZES) for (const [k, pl] of Object.entries(PLANES)) {
    const f = planeFrame({ plane: pl, points: pts, room: 300 }, ctxOf('light', w, dev as never)).frame;
    out.push(k + dev + w + createHash('sha1').update(JSON.stringify(f)).digest('hex').slice(0, 10));
  }
  // (made with the plain walk, before the search was changed; re-recorded 3 Dec 2026 when the PPG's 12 left the planes (ruling Q11 A: no line before a stent), the search unchanged; and 4 Dec 2026 when the PPG's line moved from 6 to 5, his pick on Circuit 2, the search unchanged; and 14 Dec 2026 when the stiffness plane's hatch took its key and an axis name that every form of touches a dot slides off it, the search unchanged)
  // (re-recorded 19 Dec 2026 at 506d83d, the deeper danger red and zone names on the second ink; 17 Dec 2026: only the zone rects gained `zone: true`, so paper keeps a zone's tint; every other byte of the frame is as it was)
  assert.equal(createHash('sha1').update(out.join('|')).digest('hex').slice(0, 16), '1060c64114199cec');
});

test('placing the Sites summary judges a small part of the plot (the plain walk judged 1.8 million places)', () => {
  let most = 0;
  for (const [dev, w] of SIZES) {
    SEARCH.judged = 0;
    planeFrame({ plane: PLANES['hvpg-ppg']!, points: pts, room: 300 }, ctxOf('light', w, dev as never));
    assert.ok(SEARCH.judged < 250000, `${dev} ${w}: ${SEARCH.judged} places judged`);
    most = Math.max(most, SEARCH.judged);
  }
  assert.ok(most > 10000, 'the count counts (a crowded size does search)');
});

test('a segment that stays clear of a box by its own box is no step of the sampling', () => {
  assert.equal(crosses(0, 0, 10, 0, [20, -5, 30, 5]), false);
  assert.equal(crosses(0, 0, 40, 0, [20, -5, 30, 5]), true);
  assert.equal(crosses(0, 10, 40, 10, [20, -5, 30, 5]), false);
});
