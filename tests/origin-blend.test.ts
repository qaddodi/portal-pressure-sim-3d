// The blood-origin streams melt into each other across a lobule vessel (Mohammad, 4 Dec 2026, option "I" of the origin-blend mocks, docs/approved/origin-blend.md).
// Root cause pinned here: pickStream chose ONE whole stream per vertex, so two neighbouring vertices of different streams made the GPU blend unrelated colours across the triangle between
// them (the rainbow wedge on the portal venule's disc, the speckle at junctions). Now the colour at a place across is continuous in `across`, a lone stream is itself, a stream that is present
// is never narrower than the floor, and the colours are the legend's (never a hue the key does not carry as an end). Node only.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STREAM_FLOOR, STREAM_SOFT_EDGE, laneColours, pickStream, streamsOf } from '../src/scene/lobule/ink.ts';
import { toOklab, type Rgb } from '../src/scene/lenses/oklab.ts';

const COLS = laneColours('origin');
const at = (w: number[], a: number): Rgb => pickStream({ cols: COLS, w }, a, [0, 0, 0]);
const SHARES: number[][] = [[0.58, 0.06, 0.2, 0.04, 0.12], [0.4, 0, 0.45, 0.05, 0.1], [0.5, 0.1, 0.24, 0.06, 0.1], [0.02, 0.9, 0.02, 0.02, 0.04], [0, 0, 0, 1, 0]];
const delta = (a: Rgb, b: Rgb) => { const x = toOklab(a), y = toOklab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

test('a single stream is its own colour all the way across', () => {
  for (let k = 0; k < 5; k++) { const w = [0, 0, 0, 0, 0]; w[k] = 1; for (let a = -1; a <= 1; a += 0.1) assert.ok(delta(at(w, a), COLS[k]!) < 0.01, `stream ${k} at ${a.toFixed(1)}`); }
});

test('the colour is continuous across the vessel: no step bigger than a smooth ramp', () => {
  for (const w of SHARES) {
    let prev = at(w, -1), worst = 0;
    for (let i = 1; i <= 400; i++) { const c = at(w, -1 + i / 200); worst = Math.max(worst, delta(prev, c)); prev = c; }
    // (a hard pick jumped a whole lane colour, about 0.3 to 0.5 in OKLab, in one step of 0.005 across)
    assert.ok(worst < 0.08, `${w.join(',')}: biggest step ${worst.toFixed(3)}`);
  }
});

test('a stream that is there shows its own colour in the middle of its lane (never shrunk under the floor)', () => {
  const w = [0.58, 0.06, 0.2, 0.04, 0.12];
  // (the floor widens the thin streams and takes it from the widest)
  const sh = w.slice(); const big = 0; for (let i = 1; i < 5; i++) if (sh[i]! < STREAM_FLOOR) { sh[big] = sh[big]! - (STREAM_FLOOR - sh[i]!); sh[i] = STREAM_FLOOR; }
  let before = 0;
  for (let i = 0; i < 5; i++) {
    const mid = (before + sh[i]! / 2) * 2 - 1; before += sh[i]!;
    const here = at(w, mid), own = COLS[i]!;
    assert.ok(delta(here, own) < 0.2, `stream ${i} reads as itself at its lane's middle (Δ ${delta(here, own).toFixed(3)})`);
  }
});

test('the soft edge and floor are the approved ones', () => {
  assert.equal(STREAM_SOFT_EDGE, 0.09);
  assert.equal(STREAM_FLOOR, 0.12);
});

test('First pass melts too: a gut stream beside the arterial and the systemic', () => {
  const st = streamsOf('firstpass', [0.5, 0.1, 0, 0.2, 0.2], { cols: [], w: [] });
  let prev = pickStream(st, -1, [0, 0, 0]), worst = 0;
  for (let i = 1; i <= 400; i++) { const c = pickStream(st, -1 + i / 200, [0, 0, 0]); worst = Math.max(worst, delta(prev, c)); prev = c; }
  assert.ok(worst < 0.08, `biggest step ${worst.toFixed(3)}`);
});
