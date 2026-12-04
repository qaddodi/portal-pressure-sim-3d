// The shunted share wears a neutral series colour, not green (capture 94f3447 S9, Two inflows: "54%" shunted flow read green in the words and red in the header, and green reads as good for blood that bypasses the liver).
// One colour per number (L13): words, tile, header, chart and figure label all read series-tone.ts, so the one table entry is the whole fix. Pressure colours are never changed; this is a series colour. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seriesToken, seriesInk, seriesAttrs } from '../src/ui/text/series-tone.ts';

test('the shunted share is the slate series colour (the right atrium\'s neutral), never the green of the wall and the albumin', () => {
  assert.equal(seriesToken('shunt'), '--tr-ra');
  assert.equal(seriesInk('shunt'), 'var(--tr-ra-ink)');
  assert.deepEqual(seriesAttrs('shunt'), { 'data-series': '', style: { '--vc': 'var(--tr-ra-ink)' } });
  assert.notEqual(seriesToken('shunt'), seriesToken('wall'));
});
