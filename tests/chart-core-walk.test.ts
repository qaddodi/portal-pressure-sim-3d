// Nightly (WS6, 2 Dec 2026; tests/chart-core-walk.ts): the Chart at each preset keeps every lane, word and tick inside its card, for every patient and every rule a talk can set on the readings, at
// the phone, iPad and Mac sizes. A new lane, preset or patient that spills fails here before a tester sees it. 
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS } from '../src/ui/bigtime/presets.ts';
import { ALL_TALKS } from './core-walk.ts';
import { CHART_SIZES, HIDDEN_RULES, chartIn, chartProblems, patients } from './chart-core-walk.ts';

/** A finding as the list keeps it: the card size and the word, without the patient, the preset or how far it is out. */
const kindOf = (size: string, why: string): string => `${size}: ${why.replace(/[\d.]+ px/g, 'N px')}`;
// Found by this walk on its first night (WS6, 2 Dec 2026), not caused by it, and not fixed here (the Chart's lanes are WS3a's): on a phone the lane titles of the splenic and SMV traces run past the card,
// and on an iPad at "All" the event labels at the stay's end run past it. The list only shrinks: a finding fixed comes off it (the second test fails until it does).
const KNOWN = [
  'phone: "SV " is N px outside the card', 'phone: "SMV " is N px outside the card',
  ...['Clinically significant portal hypertension', 'Esophageal varix ruptured', 'Diuretics at the starting dose', 'Paracentesis 4.1 L + albumin', 'Portal vein stasis', 'Splenomegaly',
    'Hyperdynamic circulation', 'TIPS 8 mm', 'Doppler shows a narrowed TIPS', 'Confusion after the TIPS', 'Antiviral treatment started', 'Abstinent from alcohol', 'Diuretics stopped', 'Recompensated',
    'Gastric varix ruptured', 'Band (EVL)', 'Pregnant', 'Collateral recruited: Retroperitoneal collaterals', 'Ascites forming', 'Tricuspid repair and heart failure treatment'].map((w) => `ipad: "${w}" is N px outside the card`),
];

async function walk(): Promise<Map<string, string>> {
  const ps = await patients(), found = new Map<string, string>();
  assert.ok(ps.length >= 10 && ALL_TALKS.length >= 12, 'the walk has its patients and talks');
  // (every preset with nothing withheld; each rule that withholds a reading at the whole stay, where every lane and label is on: the walk stays about ten seconds)
  const ALL = PRESETS[PRESETS.length - 1]!;
  for (const p of ps) for (const pre of PRESETS) for (const [rule, hidden] of Object.entries(HIDDEN_RULES)) for (const size of Object.keys(CHART_SIZES)) {
    if (hidden && pre !== ALL) continue;
    for (const why of chartProblems(chartIn(p, pre, hidden), size)) { const k = kindOf(size, why); if (!found.has(k)) found.set(k, `${p.id} ${pre.word} (${rule}) ${size}: ${why}`); }
  }
  return found;
}

test('every patient, every preset, every readout rule, three sizes: nothing new of the Chart is outside its card, and what is known only shrinks', async () => {
  const found = await walk();
  assert.deepEqual([...found].filter(([k]) => !KNOWN.includes(k)).map(([, v]) => v), [], 'something of the Chart is outside its card');
  assert.deepEqual(KNOWN.filter((k) => !found.has(k)), [], 'fixed: take these off KNOWN');
});
