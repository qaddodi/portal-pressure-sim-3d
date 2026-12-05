// The shunted share wears a neutral series colour, not green (capture 94f3447 S9, Two inflows: "54%" shunted flow read green in the words and red in the header, and green reads as good for blood that bypasses the liver).
// One colour per number (L13): words, tile, header, chart and figure label all read series-tone.ts, so the one table entry is the whole fix. Pressure colours are never changed; this is a series colour. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seriesToken, seriesInk, seriesAttrs } from '../src/ui/text/series-tone.ts';
import { TILE, DERIVED_TILE } from '../src/ui/deck/from2d/table-marks.js';

test('the shunted share is the slate series colour (the right atrium\'s neutral), never the green of the wall and the albumin', () => {
  assert.equal(seriesToken('shunt'), '--tr-ra');
  assert.equal(seriesInk('shunt'), 'var(--tr-ra-ink)');
  assert.deepEqual(seriesAttrs('shunt'), { 'data-series': '', style: { '--vc': 'var(--tr-ra-ink)' } });
  assert.notEqual(seriesToken('shunt'), seriesToken('wall'));
});

// (the rule behind it, for every share: root-cause audit, 5 Dec 2026. A share of something, printed in %, is not a vessel, so it wears the neutral slate; a
// vessel's own colour on a share reads as that vessel. The one share that IS a vessel's flow keeps its vessel: the liver's blood flow, portal plus arterial.)
const VESSEL_FLOW: Record<string, string> = { liver: 'the liver\'s blood flow, portal vein plus hepatic artery, in % of healthy' };
test('every share printed in % that is not a vessel\'s own flow wears the neutral series colour, or none', () => {
  const tiles = { ...TILE, ...DERIVED_TILE } as Record<string, { u?: string }>;
  const shares = Object.keys(tiles).filter((k) => tiles[k]!.u === '%');
  assert.ok(shares.includes('shunt') && shares.length >= 5, shares.join(' '));
  for (const k of shares) {
    const t = seriesToken(k);
    if (k in VESSEL_FLOW || t == null) continue;
    assert.equal(t, '--tr-ra', `${k} is a share, not a vessel: it wears the neutral slate`);
  }
});
