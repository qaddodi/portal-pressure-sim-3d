// Mohammad, 30 Nov, "glitch at the portal tracts that circle" (a dark brown disc round each portal triad, past the lobule's edge).
// Root cause: the neighbour field cleared the whole tract disc to its dark gap tone as soon as the first strands grew (a ramp on the growth p),
// but the staged tract draws only its area share of that disc (about 6 % at p 0.1), so the disc showed bare. The clear now lies only where the
// tract's collagen has arrived (the plate shader's own front on the same arrival times). Judged on the painters' node twin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { strandTwin } from './helpers/strand-areas.ts';
import { HOME_CORNERS, HOME_TRACT_R, homeK, homeRadius } from '../src/scene/lobule/field.ts';
import { front } from '../src/scene/lobule/growth.ts';
import { PLATE_S } from '../src/scene/lobule/plate.ts';

const T = strandTwin(512);
const hexOut = (x: number, y: number): boolean => { const ax = Math.abs(x), ay = Math.abs(y); return !(ay <= Math.sqrt(3) / 2 && Math.sqrt(3) * ax + ay <= Math.sqrt(3)); };

/** The share of the cleared disc's pixels (outside the hexagon) that is cleared by more than a half and has under a tenth of collagen on it. */
function bare(p: number, followsCollagen: boolean): number {
  const { N, B, sc, tau, alpha, reveal } = T; let cleared = 0, bareN = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, wx = ((x + 0.5) / sc - B) / PLATE_S, wy = ((y + 0.5) / sc - B) / PLATE_S;
    if (!hexOut(wx, wy)) continue;
    const r = Math.min(...HOME_CORNERS.map((c) => Math.hypot(wx - c[0], wy - c[1]))), R = homeRadius(p);
    if (r > R) continue;
    const k = homeK(p) * (followsCollagen ? front(tau[4 * i + 1]!, p) : 1);
    if (k <= 0.5) continue;
    cleared++; if (alpha[1]![i]! * reveal(1, i, p) < 0.1) bareN++;
  }
  return cleared ? bareN / cleared : 0;
}

test('the cleared disc is not bare: at tract growth 0.1 to 0.3 the old whole-disc clear left most of it without collagen, the clear that follows the arrival times leaves a small share', () => {
  assert.ok(HOME_TRACT_R > 0);
  for (const p of [0.1, 0.15, 0.2, 0.3]) {
    const was = bare(p, false), now = bare(p, true);
    console.log(`# p ${p}: bare share of the cleared disc, whole disc ${(was * 100).toFixed(0)} %, following the collagen ${(now * 100).toFixed(0)} %`);
    assert.ok(now < 0.2, `p ${p}: ${now}`);
    if (p <= 0.2) assert.ok(was > now + 0.3, `p ${p}: was ${was}, now ${now}`);
  }
});
