// No slide rests on a line (clinical review M8, 3 Dec 2026): every recorded slide state stands at least MARGIN from every line its readings are coloured by, as the engine's
// presets do (hales-engine test/steady-readings.mjs). A state a tenth from a line changes its verdict with the breath or a rounding: the masld talk's alcohol slide read
// HVPG 11.8, two tenths under the bleed line, and SOS 10.2 on the CSPH line. The states are the recorded ones (tests/fixtures, re-recorded by `npm run gen:departures` on every
// pin move), so this reads every talk's slides in about a second.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hpNumbers, withDepartures } from './engine-departures.ts';
import { HVPG_CUTS, PPG_CUTS, PSG_TARGET } from '../src/engine/hales/portal/pressure-cuts.js';
import { loadSource } from '../src/decks/source.ts';

const MARGIN = 0.3;
type Fp = Record<string, number | null | undefined>;

/** The lines a state's readings are coloured by: the HVPG's (unless a stent is in or the vein is blocked), and the PPG's, or across a stent its target. */
function nearLines(fp: Fp, shows: (k: 'hvpg' | 'ppg') => boolean = () => true): string[] {
  const out: string[] = [];
  const stent = fp.stentFlow != null || fp.tipsFlow != null || fp.dipsFlow != null;
  const near = (name: string, v: number | null | undefined, line: number) => {
    if (typeof v === 'number' && Number.isFinite(v) && Math.abs(v - line) < MARGIN - 1e-9) out.push(`${name} ${v} is within ${MARGIN} of ${line}`);
  };
  if (!stent && fp.hvBlocked !== 1 && shows('hvpg')) for (const c of [HVPG_CUTS.amber, HVPG_CUTS.red, HVPG_CUTS.bleed]) near('HVPG', fp.hvpg, c);
  // (the PPG's red line at 10 too, 4 Dec. The PVT anticoagulation slides sat at 10.2; 5 Dec, his pick A: their patient is a weaker beta-blocker responder, set where he is
  // introduced and told on screen (tests/patient-traits-named.test.ts), so they end at 11.0, never moved by a hidden setting.)
  if (shows('ppg')) for (const c of stent ? [PSG_TARGET] : [PPG_CUTS.amber, PPG_CUTS.red]) near(stent ? 'PSG' : 'PPG', fp.ppg, c);
  return out;
}

test('the rule: a reading a tenth from its line is caught, one clear of it is not, and a stent swaps the PPG\'s line for the target', () => {
  assert.equal(nearLines({ hvpg: 11.8, ppg: 13 }).length, 1);
  assert.equal(nearLines({ hvpg: 11.1, ppg: 13 }).length, 0);
  assert.equal(nearLines({ hvpg: 4.7, ppg: 7 }).length, 0, 'three tenths away is clear');
  assert.equal(nearLines({ hvpg: 8, ppg: 11.9, tipsFlow: 1 }).length, 1, 'across a stent: the target');
  assert.equal(nearLines({ hvpg: 11.9, ppg: 9, stentFlow: 1 }).length, 0, 'beside a stent the HVPG is not read');
});

/** Whether a slide shows a reading anywhere: its tiles, key, words, instrument, or a table of the talk that has the slide as a row. (A slide that shows neither gradient, the
 *  hyperdynamic talk's overtransfusion on the heart's numbers, is not judged on them: nothing there is coloured by their lines.) */
async function showsOf(deck: string): Promise<(id: string, k: 'hvpg' | 'ppg') => boolean> {
  let slides: Record<string, unknown>[] = [];
  try { slides = ((await loadSource(deck)) as { slides: Record<string, unknown>[] }).slides; } catch { return () => true; }
  const has = (o: unknown, k: string) => new RegExp(`"${k}"|\\{${k}[}@]`).test(JSON.stringify(o));
  return (id, k) => {
    const s = slides.find((x) => x.id === id);
    if (!s) return true;
    if (has(s, k)) return true;
    return slides.some((t) => Array.isArray(t.of) && (t.of as { id?: string }[]).some((r) => r.id === id) && has(t.cols, k));
  };
}

test('every recorded slide state of every talk stands clear of every line it is coloured by', async () => {
  const bad: string[] = [];
  let n = 0;
  const scan = async (deck: string, rows: unknown) => {
    const shows = await showsOf(deck);
    for (const r of Array.isArray(rows) ? rows as { id: string; fp?: Fp }[] : []) {
      if (!r?.fp) continue;
      n++;
      for (const why of nearLines(r.fp, (k) => shows(r.id, k))) bad.push(`${deck}/${r.id}: ${why}`);
    }
  };
  for (const [deck, rows] of Object.entries(hpNumbers())) await scan(deck, rows);
  for (const [deck, rows] of Object.entries(withDepartures<unknown>('deck-numbers-ag.json', 'deck-numbers-ag-3d.json'))) await scan(deck, rows);
  assert.ok(n > 100, `${n} states read`);
  assert.deepEqual(bad, [], bad.join('\n'));
});
