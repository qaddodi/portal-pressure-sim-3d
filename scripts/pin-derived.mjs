// @ts-check

// The one list of everything the engine pin feeds (13 Dec 2026, recs.md section 1 cause A: "derived files have no single owner and no regeneration step").
//
// Moving the pin (`npm run repin`) changes the numbers the engine gives, and some committed files hold those numbers: the departure records, the csph fingerprint,
// the case cards' typed values, the histories, the tutorial. Each is made by a generator and carries the engine commit it was made from; this table names them all,
// `scripts/repin.mjs` runs them in order, and tests/pin-stamps.test.ts fails when a stamp and the pin disagree or when a generator exists that is in neither list.
//
// A stamp is written by the generator itself, at its end, so a generator run alone (a history course edited, say) stamps what it made too:
//   - most entries stamp into tests/fixtures/pin-stamps.json (id -> engine commit) with `stampDerived(id)`;
//   - two keep the stamp they already had inside their own file (`stamp: { file, key }`): the departures (tests/fixtures/departures-pin.json) and the tutorial (tutorial/data.json).
// Nothing but a generator writes a stamp; never edit the ledger to make the test green.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (/** @type {string} */ f) => fileURLToPath(new URL(f, import.meta.url));
export const ROOT = here('../');
export const LEDGER = 'tests/fixtures/pin-stamps.json';
const LEDGER_NOTE = 'Written by the generators in scripts/pin-derived.mjs (npm run repin): the engine commit each derived file was made from. Do not edit.';

/**
 * Every pin-derived file family, in the order `repin` makes them.
 *   command  the node script (and its arguments) that makes the files; it stamps itself
 *   writes   what it writes (a name or a folder), for the summary and for review
 *   stamp    where the stamp lives when it is not the ledger
 *   seconds  what it costs on a laptop, for the plan `repin` prints
 */
export const DERIVED = [
  { id: 'healthy-rest', label: "the healthy patient's 40 s bedside rest the worker is handed at its start (src/engine/rest-baked.json)", command: ['scripts/gen-rest.mjs'], writes: ['src/engine/rest-baked.json'], seconds: 5 },
  { id: 'actions-fresh', label: "the engine's frame in today's node order (`fresh`)", command: ['scripts/gen-actions-fresh.mjs'], writes: ['tests/fixtures/actions-baseline.json'], seconds: 10 },
  { id: 'engine-fixture', label: 'the csph fingerprint (tests/engine-numbers.test.ts)', command: ['scripts/gen-engine-fixture.mjs'], writes: ['tests/fixtures/csph-fingerprint.json'], seconds: 5 },
  { id: 'menu-snapshots', label: "the patient menu previews' pressures and chips", command: ['scripts/gen-menu-snapshots.mjs'], writes: ['src/ui/menu/snapshots.js'], seconds: 30 },
  { id: 'departures', label: 'where the engine departs from the numbers: the four *-3d.json records', command: ['scripts/gen-engine-departures.mjs'],
    writes: ['tests/fixtures/advanced-numbers-3d.json', 'tests/fixtures/deck-numbers-ag-3d.json', 'tests/fixtures/decks-hp-numbers-3d.json', 'tests/fixtures/rw-numbers-3d.json', 'tests/fixtures/departures-pin.json'],
    stamp: { file: 'tests/fixtures/departures-pin.json', key: 'engine' }, seconds: 600 },
  { id: 'case-numbers', label: "the model patient's numbers a case card types (in the deck source)", command: ['scripts/gen-case-numbers.mjs'], writes: ['src/decks/**'], seconds: 120 },
  { id: 'histories', label: 'the five histories played on this engine', command: ['scripts/gen-histories.mjs'], writes: ['src/ui/histories/baked/*.generated.ts', 'src/ui/histories/index.generated.ts'], seconds: 150 },
  { id: 'tutorial', label: "the tutorial's numbers and both PDFs (PDFs need python3 with weasyprint)", command: ['scripts/tutorial/build.mjs'], writes: ['tutorial/data.json', 'tutorial/build.json', 'public/guides/*.pdf'],
    stamp: { file: 'tutorial/data.json', key: 'engine' }, seconds: 90 },
];

/**
 * Generators that exist and are NOT fed by the pin, each with the reason. A new `scripts/gen-*.mjs` that is in neither this list nor DERIVED fails tests/pin-stamps.test.ts,
 * so whoever writes it has to decide, and say, whether a pin move makes its output stale.
 */
export const NOT_PIN_DERIVED = {
  'gen-cover-art.mjs': 'the loading cover\'s picture, drawn from the placed anatomy; the engine only gives the default vein widths, so a pin move does not call for a redraw',
  'gen-ag-numbers-3d.mjs': 'one of the four departure records: run by gen-engine-departures.mjs',
  'gen-hp-numbers-3d.mjs': 'one of the four departure records: run by gen-engine-departures.mjs',
  'gen-rw-numbers-3d.mjs': 'one of the four departure records: run by gen-engine-departures.mjs',
  'gen-advanced-numbers-3d.mjs': 'one of the four departure records: run by gen-engine-departures.mjs',
  'gen-lumen-mask.mjs': 'the stomach mesh, not the engine',
  'gen-screen-cuts.mjs': 'the per-screen split table: card heights from layout walks and the words model, not engine numbers (node scripts/gen-screen-cuts.mjs --check)',
  'gen-placed-organs.mjs': 'the approved organ placement, not the engine',
  'gen-sewn-courses.mjs': 'organ and vessel geometry, not the engine',
  'gen-shunt-courses.mjs': 'organ and vessel geometry, not the engine',
  'gen-slide-counts.mjs': 'counts the decks, never runs the model',
  'gen-search-slides.mjs': 'the slide titles Search finds, read from the decks, never runs the model',
  'gen-theme.mjs': 'the look table, not the engine',
};

export const pinNow = () => JSON.parse(readFileSync(here('../src/engine/PINNED.json'), 'utf8')).engine.commit;

const readLedger = () => (existsSync(here(`../${LEDGER}`)) ? JSON.parse(readFileSync(here(`../${LEDGER}`), 'utf8')) : {});

/** Called by a generator when it has made its files at the pinned engine. */
export function stampDerived(/** @type {string} */ id) {
  if (!DERIVED.some((d) => d.id === id)) throw new Error(`stampDerived: ${id} is not in scripts/pin-derived.mjs`);
  const { note, ...stamps } = readLedger();
  stamps[id] = pinNow();
  const sorted = Object.fromEntries(Object.entries(stamps).sort(([a], [b]) => (a < b ? -1 : 1)));
  writeFileSync(here(`../${LEDGER}`), `${JSON.stringify({ note: LEDGER_NOTE, ...sorted }, null, 1)}\n`);
}

/** The engine commit an entry's files say they were made from, or null when nothing says. */
export function stampOf(/** @type {(typeof DERIVED)[number]} */ d) {
  if (d.stamp) {
    const f = here(`../${d.stamp.file}`);
    return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8'))[d.stamp.key] ?? null : null;
  }
  return readLedger()[d.id] ?? null;
}

/** The entries whose stamp is not the pin now. */
export const staleEntries = (pin = pinNow()) => DERIVED.filter((d) => stampOf(d) !== pin);
