// The tutorial's facts, read from the app and its model (docs/tutorial.md): every number a page prints comes from the pinned engine here, never typed.
// Reads tutorial/content.json, runs each patient it names (and the extra scenarios it lists) to equilibrium, and writes tutorial/data.json with the numbers,
// the patient list, the talks, the keyboard table and the abbreviations. Pure node; no browser. tests/tutorial.test.ts runs the same `facts()` and fails when
// the committed data.json no longer matches, so a model change is a rebuild (npm run tutorial), never a stale PDF.
import { readFileSync, writeFileSync } from 'node:fs';
import { patientRuns } from '../repin-patients.mjs';
import { createCore } from '../../src/engine/hales/host/worker-core.js';
import { HV_READINGS, hvpgNotMeasurable, NOT_MEASURABLE, PSG, psgSev, psgWord, stentedBy } from '../../src/engine/hv-flag.ts';
import { HVPG_CUTS, PPG_CUTS, hvpgSev, hvpgWord, ppgSev, ppgWord } from '../../src/engine/hales/portal/pressure-cuts.js';
import { tenth } from '../../src/engine/hales/core/gap.js';
import { UI } from '../../src/ui/strings.generated.ts';
import { ABBREVIATIONS } from '../../src/decks/names.ts';
import { AUTHOR, CREDIT } from '../../src/ui/shell/words.ts';
import { HISTORIES } from '../../src/ui/histories/index.generated.ts';
import { barControls } from '../../src/ui/shell/features.ts';

const ROOT = new URL('../../', import.meta.url);
/** The readings a page may name, as the engine's metrics call them. */
export const KEYS = ['pv', 'whvp', 'fhvp', 'hvpg', 'ppg', 'ra', 'ivc', 'map', 'lsm', 'pvVel'];

export const content = () => JSON.parse(readFileSync(new URL('tutorial/content.json', ROOT), 'utf8'));

/** Keep unavailable readings out of every table and illustration. A patent vein beside a stent still calls for the PSG. */
export function tutorialReadings(m, params) {
  const stented = stentedBy(params);
  const hidden = hvpgNotMeasurable(m) || stented;
  const values = KEYS.filter((k) => Number.isFinite(m[k]) && !(hidden && HV_READINGS.includes(k)));
  const numbers = Object.fromEntries(values.map((k) => [k, tenth(m[k])]));
  return {
    ...numbers,
    hvpgWord: hidden ? (stented ? PSG.instead : NOT_MEASURABLE) : hvpgWord(numbers.hvpg),
    hvpgSev: hidden ? null : hvpgSev(numbers.hvpg),
    stented,
    ppgWord: stented ? psgWord(numbers.ppg) : ppgWord(numbers.ppg),
    ppgSev: stented ? psgSev(numbers.ppg) : ppgSev(numbers.ppg),
  };
}

/** @typedef {{ params: Record<'drugs' | 'thrombus' | 'stenosis', Record<string, unknown>> }} Eng */

/** One patient at equilibrium: the preset, then any drugs or vessel changes, settled. */
export async function run(sc) {
  const out = [];
  const core = createCore((m) => out.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: sc.preset, reqId: 1 });
  if (sc.drugs || sc.thrombus || sc.stenosis) {
    const eng = /** @type {Eng} */ (core.engine());
    const p = structuredClone(eng.params);
    for (const d of sc.drugs ?? []) p.drugs[d] = true;
    for (const [e, v] of Object.entries(sc.thrombus ?? {})) p.thrombus[e] = v;
    for (const [e, v] of Object.entries(sc.stenosis ?? {})) p.stenosis[e] = v;
    await core.handle({ type: 'setParams', params: p, settle: true });
    await core.handle({ type: 'settle' });
  }
  await core.handle({ type: 'metrics', reqId: 2 });
  const m = out.filter((x) => x.type === 'metrics').pop().result;
  const readings = tutorialReadings(m, /** @type {Eng} */ (core.engine()).params);
  core.dispose();
  return readings;
}

/** Every scenario the content needs: all menu patients (the Patients chapter prints them all) and the content's own extras. */
export function scenarios(c = content()) {
  const all = Object.fromEntries(UI.presets.map((p) => [p.id, { preset: p.id }]));
  return { ...all, ...c.scenarios };
}

/** The bars the drawings show, from the app's one bar table (src/ui/shell/features.ts): the laptop's top bar and the phone's thumb bar, in the order they stand. */
export function bars() {
  const row = (c, place) => ({ id: c.id, word: c.word, face: c.at[place].face, ...(c.at[place].zone ? { zone: c.at[place].zone } : {}) });
  return { top: barControls('top', 'wide').map((c) => row(c, 'top')), thumb: barControls('thumb', 'phone').map((c) => row(c, 'thumb')) };
}

export async function facts(c = content()) {
  const pinNow = () => JSON.parse(readFileSync(new URL('src/engine/PINNED.json', ROOT), 'utf8')).engine.commit;
  const pin = pinNow(), entries = Object.entries(scenarios(c));
  const readings = await patientRuns(import.meta.url, 'run', entries.map(([, sc]) => sc), 'Tutorial patient');
  if (pinNow() !== pin) throw new Error('Engine changed while preparing the tutorial');
  const numbers = Object.fromEntries(entries.map(([id], i) => [id, readings[i]]));
  return {
    note: 'Written by scripts/tutorial/data.mjs (npm run tutorial). Do not edit.',
    engine: pin,
    author: AUTHOR,
    credit: CREDIT,
    numbers,
    limits: { hvpgRed: HVPG_CUTS.red, ppgAmber: PPG_CUTS.amber, ppgRed: PPG_CUTS.red, psgTarget: PSG.target, patients: UI.presets.length },
    presets: UI.presets.map((p) => ({ id: p.id, group: p.group, label: p.label })),
    decks: { count: UI.decks.length, core: UI.decks.filter((d) => d.level === 'core').length },
    talks: UI.topics.map((t) => ({ label: t.label, talks: t.decks.map((d) => d.short) })),
    histories: HISTORIES.map((h) => ({ id: h.id, name: h.name, group: h.group })),
    lenses: UI.lenses.map((l) => ({ id: l.id, name: l.name, note: l.note })),
    shortcuts: UI.shortcuts.map((s) => ({ group: s.group, keys: s.keys, what: s.what })),
    bar: bars(),
    abbreviations: Object.entries(ABBREVIATIONS).map(([k, v]) => [k, v]),
    disclaimer: UI.guide.disclaimer,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const f = await facts();
  writeFileSync(new URL('tutorial/data.json', ROOT), `${JSON.stringify(f, null, 1)}\n`);
  console.log(`tutorial/data.json: ${Object.keys(f.numbers).length} patients from engine ${f.engine.slice(0, 8)}`);
  process.exit(0);
}
