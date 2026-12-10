// The Doppler search counts the busy points near each pose in one pass that skips points out of reach
// (busyBoth, dop-probe.copied.js, 10 Dec: the first placement cost 20-30 ms on a phone). It must count
// exactly what the plain per-point busyAt counts, for the probe's box and for the line to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { busyAt, busyCountsAt, PROBE } from '../src/scene/devices/probes/copied/dop-probe.copied.js';

let seed = 11;
const rnd = (): number => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

test('the one-pass busy count equals busyAt on random poses', () => {
  for (let t = 0; t < 2000; t++) {
    const g = [rnd() * 1200, rnd() * 900], busy: number[][] = [];
    const nb = Math.floor(rnd() * 600);
    for (let i = 0; i < nb; i++) {
      const b = [g[0] + (rnd() - 0.5) * 500, g[1] + (rnd() - 0.5) * 500];
      if (rnd() < 0.7) b.push(rnd() < 0.3 ? 0 : rnd() * 12);
      if (b.length === 3 && rnd() < 0.7) b.push(rnd() < 0.5 ? 1 : rnd() * 2);
      busy.push(b);
    }
    const a = rnd() * 6.28, r = rnd() * 30, k = 0.3 + rnd() * 1.2, ang = rnd() * 360, D = PROBE.GAP * k + r + rnd() * 200;
    const o = { g, t: [Math.cos(a), Math.sin(a)], r, w: 1200, h: 900, busy };
    const [both, body] = busyCountsAt(o, k, ang, D);
    assert.equal(both, busyAt(g, ang, D, r, busy, k), `busy count, case ${t}`);
    assert.equal(body, busyAt(g, ang, D, r, busy, k, true), `body count, case ${t}`);
  }
});
