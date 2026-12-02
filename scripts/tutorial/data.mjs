// The tutorial's facts, read from the app and its model (docs/tutorial.md): every number a page prints comes from the pinned engine here, never typed.
// Reads tutorial/content.json, runs each patient it names (and the extra scenarios it lists) to equilibrium, and writes tutorial/data.json with the numbers,
// the patient list, the talks, the keyboard table and the abbreviations. Pure node; no browser. tests/tutorial.test.ts runs the same `facts()` and fails when
// the committed data.json no longer matches, so a model change is a rebuild (npm run tutorial), never a stale PDF.
import { readFileSync, writeFileSync } from 'node:fs';
import { createCore } from '../../src/engine/hales/host/worker-core.js';
import { UI } from '../../src/ui/strings.generated.ts';
import { ABBREVIATIONS } from '../../src/decks/names.ts';
import { AUTHOR, CREDIT } from '../../src/ui/shell/words.ts';
import { HISTORIES } from '../../src/ui/histories/index.generated.ts';

const ROOT = new URL('../../', import.meta.url);
/** The readings a page may name, as the engine's metrics call them. */
export const KEYS = ['pv', 'whvp', 'fhvp', 'hvpg', 'ppg', 'ra', 'ivc', 'map', 'lsm', 'pvVel'];

export const content = () => JSON.parse(readFileSync(new URL('tutorial/content.json', ROOT), 'utf8'));

/** One patient at equilibrium: the preset, then any drugs or vessel changes, settled. */
async function run(sc) {
  const out = [];
  const core = createCore((m) => out.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: sc.preset, reqId: 1 });
  if (sc.drugs || sc.thrombus || sc.stenosis) {
    const eng = core.engine();
    const p = structuredClone(eng.params);
    for (const d of sc.drugs ?? []) p.drugs[d] = true;
    for (const [e, v] of Object.entries(sc.thrombus ?? {})) p.thrombus[e] = v;
    for (const [e, v] of Object.entries(sc.stenosis ?? {})) p.stenosis[e] = v;
    await core.handle({ type: 'setParams', params: p, settle: true });
    await core.handle({ type: 'settle' });
  }
  await core.handle({ type: 'metrics', reqId: 2 });
  core.dispose();
  const m = out.filter((x) => x.type === 'metrics').pop().result;
  return Object.fromEntries(KEYS.filter((k) => Number.isFinite(+m[k])).map((k) => [k, Math.round(+m[k] * 10) / 10]));
}

/** Every scenario the content needs: all menu patients (the Patients chapter prints them all) and the content's own extras. */
export function scenarios(c = content()) {
  const all = Object.fromEntries(UI.presets.map((p) => [p.id, { preset: p.id }]));
  return { ...all, ...c.scenarios };
}

export async function facts(c = content()) {
  const numbers = {};
  for (const [id, sc] of Object.entries(scenarios(c))) numbers[id] = await run(sc);
  const pin = JSON.parse(readFileSync(new URL('src/engine/PINNED.json', ROOT), 'utf8')).engine.commit;
  return {
    note: 'Written by scripts/tutorial/data.mjs (npm run tutorial). Do not edit.',
    engine: pin,
    author: AUTHOR,
    credit: CREDIT,
    numbers,
    presets: UI.presets.map((p) => ({ id: p.id, group: p.group, label: p.label })),
    decks: { count: UI.decks.length, core: UI.decks.filter((d) => d.level === 'core').length },
    talks: UI.topics.map((t) => ({ label: t.label, talks: t.decks.map((d) => d.short) })),
    histories: HISTORIES.map((h) => ({ id: h.id, name: h.name, group: h.group })),
    lenses: UI.lenses.map((l) => ({ id: l.id, name: l.name, note: l.note })),
    // (C opens Cards, which is shelved and off by default since 1 Dec 2026: the printed guide leaves it out, as the app's Guide does while Cards is off)
    shortcuts: UI.shortcuts.filter((s) => s.keys !== 'C').map((s) => ({ group: s.group, keys: s.keys, what: s.what })),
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
