// The PPG's reference line is 5 mmHg, read as the HVPG's: above 5 is portal hypertension, 5.0 itself is normal (Mohammad, 4 Dec 2026, Circuit 2 "Pressure falls in proportion
// to flow and resistance", his pick "Line at PPG 5": "6 mmHg is not a Baveno VIII cut-off; >5 is"). It was 6, the model's own line. One source: the engine's PPG_CUTS
// ({ amber: 5, over: true }). This holds every surface that draws or names the line to it: the curve card's dashed line (Circuit 2's own tool and any curve of the PPG), the
// readout tile's scale ticks and words, the HVPG against PPG plane's line and zones, the summary table's legend, and the talks' words and notes, which must not teach a PPG
// line of 6 (or the PPG 12 line the plane no longer draws, ruling Q11). Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PPG_CUTS, HVPG_CUTS, PPG_WORDS, ppgSev } from '../src/engine/hales/portal/pressure-cuts.js';
import { cutsOf, yCutsOf } from '../src/ui/charts/curve/curve-pure.generated.js';
import { PLANES, zoneOf } from '../src/ui/charts/plane/layout.generated.js';
import { CUT } from '../src/ui/deck/kit/table-marks.js';
import { TILES } from '../src/ui/tests/kit/dock-tiles.js';
import { INSTRUMENT_CARDS } from '../src/decks/overlay/instruments.ts';

type Any = any;

test('the engine: the PPG is amber past 5, as the HVPG, and red from 10', () => {
  assert.equal(PPG_CUTS.amber, 5);
  assert.equal(PPG_CUTS.amber, HVPG_CUTS.amber, 'one line for both gradients');
  assert.equal((PPG_CUTS as Any).over, true, '5.0 itself is normal');
  assert.equal(ppgSev(5), 'ok');
  assert.equal(ppgSev(5.04), 'ok', 'prints 5.0: normal');
  assert.equal(ppgSev(5.06), 'caution', 'prints 5.1: past the line');
  assert.equal(ppgSev(9.96), 'danger');
  assert.deepEqual([PPG_WORDS.ok[0], PPG_WORDS.caution[0]], ['Up to 5', 'Over 5']);
});

test('Circuit 2 and every PPG curve draw the dashed line at 5, not 6', () => {
  assert.deepEqual(cutsOf('ppg').map((c: Any) => c.v), [5, 10]);
  const ohm = INSTRUMENT_CARDS['circuit/ohm'] as Any;
  assert.equal(ohm.kind, 'curve');
  const lines = yCutsOf(ohm, 'ppg').map((c: Any) => c.v);
  assert.ok(lines.includes(5) && !lines.includes(6), `Circuit 2's lines: ${lines}`);
  // (every curve that draws the PPG, by the cut-offs it really draws: no card lists its own `cuts` as numbers today, so judging only those lists judged none)
  let drawn = 0;
  for (const [id, t] of Object.entries(INSTRUMENT_CARDS) as [string, Any][]) {
    if (t.kind !== 'curve' || !(t.lines ?? ['ppg']).includes('ppg')) continue;
    const at = yCutsOf(t, 'ppg').map((c: Any) => c.v);
    assert.ok(!at.includes(6), `${id} draws a PPG line at 6: ${at}`);
    drawn++;
  }
  assert.ok(drawn >= 1, 'a curve card draws the PPG');
});

test('the tile, the plane and the table read the same 5', () => {
  const tile = (TILES as Any[]).find((x) => x.id === 'ppg');
  assert.deepEqual(tile.ticks, [5, 10]);
  const pl = PLANES['hvpg-ppg'] as Any;
  assert.deepEqual(pl.cuts.y, [5]);
  assert.deepEqual(pl.y.ticks, [5]);
  assert.equal(zoneOf(pl, { hvpg: 3, ppg: 5 })!.t, 'Both normal', 'PPG 5.0 with a normal HVPG: both normal');
  assert.equal(zoneOf(pl, { hvpg: 3, ppg: 5.1 })!.t, 'PPG raised, HVPG normal');
  assert.equal(zoneOf(pl, { hvpg: 7, ppg: 5 })!.t, 'HVPG raised, PPG normal');
  for (const z of pl.zones) assert.doesNotMatch(String(z.note ?? ''), /PPG [<≥]6/, z.t);
  assert.match(CUT.ppg, /↑ >5, ↑↑ ≥10 mmHg/);
});

/** Every talk's and every clinical file's source text. */
function sources(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) sources(p, out); else if (/\.(ts|js|json)$/.test(n)) out.push(p);
  }
  return out;
}

test('no talk teaches a PPG line of 6, or the PPG 12 line the plane no longer draws', () => {
  const bad: string[] = [];
  for (const f of [...sources('src/decks'), ...sources('src/clinical')]) {
    const s = readFileSync(f, 'utf8');
    for (const re of [/PPG[^.]{0,20}(?:≥ ?6|>= ?6|< ?6) ?mmHg/g, /PPG 6 and 12/g, /ppg\.ge-6-mmhg/g, /The (?:upper )?PPG(?: 12)? line (?:is the target|marks)/g]) {
      for (const m of s.matchAll(re)) bad.push(`${f}: ${m[0]}`);
    }
  }
  assert.deepEqual(bad, []);
});
