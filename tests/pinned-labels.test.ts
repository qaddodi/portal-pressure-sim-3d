// A still of a pinned slide state prints the slide's own number (14 Dec 2026, critic round 3: Circulation 1 printed the portal vein 9.4 on the figure and 9.5 in the readout beside it,
// 9.0 on slides 4 and 5 of the same state). Root cause: the snapshot host puts the slide's saved state back, but the frame it draws holds the beat it was saved at, a tenth or more off the
// settled number the words, tiles and notes readouts print, and `atRest` (scene/labels/settled.ts) refused to read the settled state. The host now says the model stands on the state it
// put back (`setPinnedProbe`), and the labels read the slide's numbers there; anywhere else the rule is as before.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { NODES } from '../src/engine/hales/portal/topology.js';
import { settledFrame, setPinnedProbe, atRest, REST_P } from '../src/scene/labels/settled.ts';
import { stationP } from '../src/ui/action/read.ts';

afterEach(() => setPinnedProbe(null));
const n = NODES.length;
const fp = { pv: 9.5178771, at: { P: Array.from({ length: n }, () => 8), Q: Array.from({ length: n }, () => 1) } };
// a live frame a beat away from the settled state: every node 0.6 off, the bar's portal reading 9.0
const live = () => ({ P: Array.from({ length: n }, () => 8.6), Pf: Array.from({ length: n }, () => 8.6), Q: Array.from({ length: n }, () => 1), Qf: Array.from({ length: n }, () => 1), metrics: { pv: 9.0 } });

test('a model off the slide state and not pinned reads the live frame', () => {
  const f = live();
  assert.equal(atRest(f, fp), false);
  assert.equal(stationP(settledFrame(f, fp) as never, 'CONF', f.Pf), 9.0);
});

test('the pinned state reads the slide number, as the readout beside the figure prints it', () => {
  const f = live();
  setPinnedProbe(() => true);
  assert.equal(stationP(settledFrame(f, fp) as never, 'CONF', f.Pf), 9.5178771);
  assert.equal(Math.round(stationP(settledFrame(f, fp) as never, 'CONF', f.Pf) * 10) / 10, 9.5);
  assert.ok(Math.abs(settledFrame(f, fp)!.Pf![0]! - 8) < REST_P);
});

test('the same frame is read again once the pin is lost', () => {
  const f = live();
  let pinned = true;
  setPinnedProbe(() => pinned);
  assert.equal(stationP(settledFrame(f, fp) as never, 'CONF', f.Pf), 9.5178771);
  pinned = false;
  assert.equal(stationP(settledFrame(f, fp) as never, 'CONF', f.Pf), 9.0);
});

// A time-lapse still at its day 0 (14 Dec 2026, Two lesions "Add a portal vein clot": day 0 printed "Portal vein 25.7", the days-done number, over a figure whose pressure was 33.0).
// Root cause: the host pins the model on the days' start, and a pinned model reads the shown state's numbers; the shown state was the slide's own end. decks/hp/link.ts now shows the days' start
// (`startFpOf`) while the day 0 rest is up, so the same pinned frame prints each rest's own number.
test('a pinned day 0 prints the days\' start number and the days done print the slide\'s own', () => {
  const at = (p: number) => ({ P: Array.from({ length: n }, () => p), Q: Array.from({ length: n }, () => 1) });
  const start = { pv: 33.04, at: at(9) }, end = { pv: 25.69, at: at(7) };
  const f = { ...live(), P: at(9).P, Pf: at(9).P };
  setPinnedProbe(() => true);
  assert.equal(stationP(settledFrame(f, start) as never, 'CONF', f.Pf), 33.04);
  assert.equal(stationP(settledFrame(f, end) as never, 'CONF', f.Pf), 25.69);
});
