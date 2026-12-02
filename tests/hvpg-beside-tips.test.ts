// F-17 (review of 2 Dec 2026, owner ruling): never show an HVPG beside a TIPS. Wherever a patient has a stent in, the HVPG is hidden and the portosystemic gradient across the stent (the PSG: the
// portal vein less the IVC, the PPG's number) is shown instead, against its target, under 12 mmHg. ONE rule (engine/hv-flag.ts: stentedBy of the parameters, hvpgBesideStent of a fingerprint,
// PSG), applied by each surface; this test holds each surface to it, and a ratchet lists the surfaces that still print an HVPG without asking (every new one fails until it asks or is named).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { stentedBy, hvpgBesideStent, PSG, psgAtTarget } from '../src/engine/hv-flag.ts';
import { NOT_SHOWN } from '../src/engine/hales/portal/pressure-cuts.js';
import { tileView } from '../src/ui/cards/tiles-2d.ts';
import { tileRows } from '../src/ui/tests/readouts-model.ts';
import { stateOf } from '../src/ui/histories/state-words.ts';
import { HISTORIES } from '../src/ui/histories/index.generated.ts';
import { dayReadings, numbers, type StoryEntry } from '../src/ui/timeline/story.ts';
import { tipsFacts, readingsAt } from '../src/ui/bigtime/facts.ts';
import type { Fp } from '../src/decks/hp/numbers.ts';

const OPEN = { hvpg: 9.2, ppg: 9.7, pv: 12, ivc: 2.3, whvp: 10, fhvp: 0.8 } as unknown as Fp;
const STENTED = { ...OPEN, tipsFlow: 1.2, tipsDp: 0.4 } as unknown as Fp;

test('the rule: a stent is a TIPS or a DIPS in the parameters, or a stent flow in the fingerprint; the target is a gradient under 12 mmHg', () => {
  assert.equal(stentedBy({ tips: { on: true, d: 8 } }), true);
  assert.equal(stentedBy({ dips: { on: true } }), true);
  assert.equal(stentedBy({ tips: { on: false }, dips: { on: false } }), false);
  assert.equal(stentedBy(null), false);
  assert.equal(hvpgBesideStent(STENTED as never), true);
  assert.equal(hvpgBesideStent(OPEN as never), false);
  assert.equal(hvpgBesideStent({ dipsFlow: 0.9 }), true);
  assert.equal(PSG.target, 12);
  assert.equal(psgAtTarget(11.9), true);
  assert.equal(psgAtTarget(12), false, 'under 12, not 12 or more');
  assert.equal(psgAtTarget(11.96), false, 'a gradient counts as its tile prints it: 11.96 prints 12.0');
});

test('a data card (a talk slide, a stop): beside a stent the HVPG tile is a word and no number, and the PPG tile is the PSG; with no stent both are as before', () => {
  const hv = tileView('hvpg', STENTED as never), pp = tileView('ppg', STENTED as never, { tips: true });
  assert.equal(hv.text, NOT_SHOWN); assert.equal(hv.word, PSG.instead); assert.equal(hv.bar, null); assert.equal(hv.none, true);
  assert.equal(pp.name, PSG.name); assert.equal(pp.short, PSG.short); assert.notEqual(pp.text, NOT_SHOWN, 'the gradient across the stent is a number');
  const hv0 = tileView('hvpg', OPEN as never), pp0 = tileView('ppg', OPEN as never);
  assert.notEqual(hv0.text, NOT_SHOWN); assert.equal(pp0.short === PSG.short, false); assert.notEqual(pp0.name, PSG.name);
});

test('the Tests readouts: beside a stent the HVPG row has no number and says where to look; open, it has its number', () => {
  // a frame of metrics that answers every reading with 1 (the tiles want a full frame; only the HVPG row's value and word are judged)
  const m = new Proxy({ hvpg: 9.2, ppg: 9.7 } as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : 1) }) as never;
  const hvRow = (params: unknown) => tileRows(m, params).flatMap((g) => g.rows).find((r) => r.id === 'hvpg')!;
  assert.equal(hvRow({ tips: { on: true } }).value, NOT_SHOWN);
  assert.equal(hvRow({ tips: { on: true } }).word, PSG.instead);
  assert.notEqual(hvRow({ tips: { on: false } }).value, NOT_SHOWN);
});

test('History rows (the menu): with a TIPS in no HVPG is written, the PSG is, with its target; every baked history with a stent today obeys it', () => {
  const now = { day: 1, hvpg: 9.2, ppg: 9.7, pv: 12, ascitesL: 0, shunt: 0, stentCm: 8, clot: null, meds: [] };
  const words = (tipsMm: number | null, ppg = 9.7) => stateOf({ ...now, tipsMm, ppg }, ['tips', 'hvpg', 'ppg']).map((s) => s.text).join(' | ');
  assert.match(words(8), /PSG 9\.7/); assert.doesNotMatch(words(8), /HVPG|PPG/);
  assert.match(words(8, 12.4), /PSG 12\.4 · over 12/);
  assert.match(words(null), /HVPG 9\.2/); assert.match(words(null), /PPG 9\.7/);
  const stented = HISTORIES.filter((h) => h.state.some((s) => /^TIPS /.test(s.text)));
  assert.ok(stented.length >= 3, `${stented.length} histories end with a TIPS in`);
  for (const h of stented) assert.ok(!h.state.some((s) => /HVPG|PPG/.test(s.text)), `${h.id}: ${h.state.map((s) => s.text).join(' | ')}`);
});

test('the timeline cards: beside a stent a moment\'s readings leave out the HVPG and name the portal gradient the PSG', () => {
  const series = { ppg: { x: [0, 10], y: [18, 9] }, hvpg: { x: [0, 10], y: [17, 8] }, asc: { x: [0, 10], y: [3, 1] } } as never;
  const day = dayReadings(series, 10, true), day0 = dayReadings(series, 10, false);
  assert.deepEqual(day.rows.map((r) => r.k), ['ppg', 'asc']); assert.equal(day.rows[0]!.name, PSG.short);
  assert.ok(day0.rows.some((r) => r.k === 'hvpg') && day0.rows[0]!.name === 'PPG');
  const tips: StoryEntry = { i: 1, kind: 'change', label: 'TIPS 8 mm', day: 5, keys: ['tips'], action: false, stented: true } as StoryEntry;
  const moved = numbers(series, [tips], 5, 10, null);
  assert.ok(moved.rows.length >= 1 && moved.rows.every((r) => r.k !== 'hvpg'), 'a TIPS card does not compare an HVPG');
});

test('"What happened" (a TIPS row and the days after it): no HVPG, the PSG with its target', () => {
  const ser = { pv: { x: [0, 20], y: [20, 12] }, ivc: { x: [0, 20], y: [3, 3] }, hvpg: { x: [0, 20], y: [17, 9] } } as never;
  const rows = tipsFacts({ tips: { on: true, d: 8 } }, 5, 20, ser);
  assert.ok(!rows.some(([k, v]) => /HVPG/.test(k + v)), 'no HVPG row');
  assert.ok(rows.some(([k, v]) => k === PSG.name && /target under 12/.test(v)));
  assert.match(readingsAt(15, ser, true), /PSG/); assert.doesNotMatch(readingsAt(15, ser, true), /HVPG|PPG/);
  assert.match(readingsAt(2, ser, false), /HVPG/);
});

// The ratchet: every file that writes "HVPG" as a label for a patient's reading must ask the rule (or the blocked-vein rule it sits beside), or be named here as still to do. A new file that
// prints an HVPG without asking fails; a file that starts asking comes off the list (the test says so).
const PENDING: Record<string, string> = {
  'src/decks/rw/copied/ten-years.ts': 'the ten-years talk\'s cath tool tick after a TIPS (d365) names the HVPG',
  'src/ui/bigtime/measures.ts': 'the Over time chart still draws the HVPG line after a TIPS',
  'src/ui/bigtime/frame.ts': 'the Over time chart\'s caption and zone name the HVPG',
  'src/ui/timeline/strip.ts': 'the timeline strip\'s HVPG reading',
  'src/ui/compare/model.ts': 'the Compare table\'s HVPG row',
  'src/ui/a11y/caption.ts': 'the screen-reader caption of the figure',
  'src/ui/tests/trace/model.ts': 'the Tests pressure trace (the HVPG lane)',
  'src/ui/tests/profile/model.ts': 'the Tests profile\'s HVPG bracket (the Doppler-style chart already drops it: charts/profile)',
  'src/ui/tests/slide/beat-frame.ts': 'the beat-by-beat pressure card of the HVPG talk',
  'src/ui/tests/ir/run.ts': 'the catheter measurement\'s own words',
  'src/ui/shell/context-menu/model.ts': 'the context menu names the HVPG test',
  'src/ui/shell/context-menu/ContextMenu.tsx': 'the context menu opens the HVPG test',
  'src/ui/talk/HvpgTool.tsx': 'the HVPG talk\'s catheter tool (a teaching instrument, drawn for a patient with no stent)',
  'src/ui/widgets/instruments.tsx': 'the HVPG talk\'s catheter instrument',
  'src/ui/charts/small/frame.ts': 'the small multiples chart',
  'src/ui/charts/small/model.ts': 'the small multiples chart',
  'src/ui/charts/trace/frame.ts': 'the pressure trace chart',
  'src/ui/charts/trace/model.ts': 'the pressure trace chart',
  'src/ui/charts/legible.ts': 'chart words',
  'src/ui/charts/profile/wedge.ts': 'the wedge-and-free specimen (a teaching figure, no patient)',
  'src/ui/charts/flowtime/model.ts': 'the flow over time chart',
  'src/ui/charts/trial/TrialCard.tsx': 'a trial card\'s own entry criterion (a trial\'s words)',
  'src/ui/charts/trial/frame.ts': 'a trial card\'s own entry criterion (a trial\'s words)',
  'src/ui/histories/courses.ts': 'a history\'s Look closer label for the HVPG pane (a button, not a reading)',
  'src/ui/deck/from2d/table-marks.js': 'the 2D table-marks copy (names the column)',
  'src/ui/text/words2d.copied.ts': 'the 2D words copy',
  'src/ui/tests/copied/dock-tiles.copied.js': 'the 2D tile table (the Tests row hides the HVPG in readouts-model)',
  'src/ui/tests/copied/idle-keys.copied.js': 'the 2D copy',
  'src/ui/tests/copied/table-marks.copied.js': 'the 2D table-marks copy',
  'src/ui/tests/profile/copied/anatomy.copied.js': 'the 2D anatomy copy',
  'src/ui/tests/slide/copied/hvpg-card.copied.js': 'the 2D HVPG card copy',
  'src/ui/tests/ir/copied/reading-scripts.copied.js': 'the 2D reading scripts copy',
};
const ASKS = /stentedBy|hvpgBesideStent|hvpgNotMeasurable|readingNotMeasurable|hvpgBlockedBy|NOT_MEASURABLE|PSG/;
const LABEL = /HVPG \$\{|'HVPG'|"HVPG"|`HVPG|name: 'HVPG'|label: 'HVPG'/;
function files(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (!['baked', 'debug'].includes(e.name)) files(p, out); } else if (/\.(ts|tsx|js)$/.test(e.name) && !/\.generated\./.test(e.name)) out.push(p);
  }
  return out;
}
test('the ratchet: every file that labels a reading "HVPG" asks the stent rule or is named as still to do; none of the named has since started asking', () => {
  const prints = [...files('src/ui'), ...files('src/decks')].filter((f) => !/decks\/.*\.copied\.ts$/.test(f) && LABEL.test(readFileSync(f, 'utf8')));
  const unaware = prints.filter((f) => !ASKS.test(readFileSync(f, 'utf8')));
  assert.deepEqual(unaware.filter((f) => !(f in PENDING)), [], 'a file prints an HVPG without asking whether a stent is in: ask hv-flag.ts (stentedBy / hvpgBesideStent), or name it in PENDING with why');
  assert.deepEqual(Object.keys(PENDING).filter((f) => !unaware.includes(f)), [], 'a file named in PENDING now asks the rule (or no longer prints an HVPG): take it off the list');
});
